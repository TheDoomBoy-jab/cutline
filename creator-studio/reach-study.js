import {wilsonInterval} from './viewer-tests-core.js';

const PRESETS_KEY = 'cutline-creator-presets-v1';
const STUDY_KEY = 'cutline-reach-study-v1';

export function loadCreatorPresets(storage = globalThis.localStorage) {
  if (!storage) return [];
  try {
    const parsed = JSON.parse(storage.getItem(PRESETS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCreatorPreset(preset, storage = globalThis.localStorage) {
  const name = String(preset?.name || '').trim().slice(0, 60);
  if (!name) throw Error('Give this preset a name first.');
  const clean = {
    id: preset.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
    name,
    speed: String(preset.speed || '1'),
    captionColor: preset.captionColor || '#ffffff',
    burn: preset.burn !== false,
    cameraStyle: preset.cameraStyle || 'speaker-9x16',
    evidenceNote: String(preset.evidenceNote || '').trim().slice(0, 140),
    savedAt: new Date().toISOString(),
  };
  const next = [...loadCreatorPresets(storage).filter(p => p.name !== clean.name), clean].slice(-12);
  storage?.setItem(PRESETS_KEY, JSON.stringify(next));
  return clean;
}

export function deleteCreatorPreset(id, storage = globalThis.localStorage) {
  const next = loadCreatorPresets(storage).filter(p => p.id !== id);
  storage?.setItem(PRESETS_KEY, JSON.stringify(next));
  return next;
}

export function loadReachStudy(storage = globalThis.localStorage) {
  if (!storage) return {plan: null, records: []};
  try {
    const data = JSON.parse(storage.getItem(STUDY_KEY) || '{}');
    return {
      plan: data?.plan || null,
      records: Array.isArray(data?.records) ? data.records : [],
    };
  } catch {
    return {plan: null, records: []};
  }
}

export function freezeReachStudyPlan({baseline7dReach, targetLiftPct = 25, holdoutNote = '', consented = false}, storage = globalThis.localStorage) {
  if (!consented) throw Error('Explicit creator consent is required before starting a reach study.');
  const baseline = Number(baseline7dReach);
  const lift = Number(targetLiftPct);
  if (!Number.isFinite(baseline) || baseline <= 0) throw Error('Enter a valid positive 7-day non-follower baseline reach.');
  if (!Number.isFinite(lift) || lift < 5 || lift > 200) throw Error('Target lift must be between 5% and 200%.');
  const prev = loadReachStudy(storage);
  const plan = {
    baseline7dReach: Math.round(baseline),
    targetLiftPct: Number(lift),
    holdoutNote: String(holdoutNote || '').trim().slice(0, 140),
    consented: true,
    frozenAt: new Date().toISOString(),
  };
  storage?.setItem(STUDY_KEY, JSON.stringify({plan, records: prev.records}));
  return plan;
}

export function addReachStudyOutcome({arm, reach7d, topic = '', holdout = false, mediaId = ''}, storage = globalThis.localStorage) {
  if (!['cutline', 'usual'].includes(arm)) throw Error('Choose either Cutline or Usual workflow arm.');
  const reach = Number(reach7d);
  if (!Number.isFinite(reach) || reach < 0 || !Number.isInteger(reach)) throw Error('Enter a whole nonnegative 7-day reach count.');
  const state = loadReachStudy(storage);
  if (!state.plan?.consented) throw Error('Freeze your consented evaluation plan first.');
  const cleanMediaId = String(mediaId || '').trim().slice(0, 64);
  if (cleanMediaId && state.records.some(r => r.mediaId === cleanMediaId)) {
    return state;
  }
  const entry = {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    ...(cleanMediaId ? {mediaId: cleanMediaId} : {}),
    arm,
    reach7d: reach,
    topic: String(topic || '').trim().slice(0, 80),
    holdout: Boolean(holdout),
    recordedAt: new Date().toISOString(),
  };
  const next = {plan: state.plan, records: [...state.records, entry]};
  storage?.setItem(STUDY_KEY, JSON.stringify(next));
  return next;
}

/**
 * Audits empirical 7-day reach outcomes with strict minimum sample gates (>= 12 real posts)
 * and Wilson uncertainty bounds so Cutline never ships uncalibrated reach claims.
 */
export function evaluateReachStudy(plan, records = []) {
  if (!plan?.consented) {
    return {status: 'unplanned', message: 'Freeze a consented baseline & lift target before logging 7-day outcomes.'};
  }
  const threshold = plan.baseline7dReach * (1 + plan.targetLiftPct / 100);
  const cutlinePosts = records.filter(r => r.arm === 'cutline');
  const usualPosts = records.filter(r => r.arm === 'usual');
  const hitsCutline = cutlinePosts.filter(r => r.reach7d >= threshold).length;
  const ci = wilsonInterval(hitsCutline, cutlinePosts.length);

  if (records.length < 12 || cutlinePosts.length < 6 || usualPosts.length < 4) {
    return {
      status: 'insufficient',
      totalPosts: records.length,
      cutlinePosts: cutlinePosts.length,
      usualPosts: usualPosts.length,
      ci,
      message: `Insufficient evidence (${records.length}/12 total posts · ${cutlinePosts.length}/6 Cutline · ${usualPosts.length}/4 Usual). Collect representative outcomes over real posting periods before claiming lift.`,
    };
  }

  const mean = arr => arr.reduce((s, r) => s + r.reach7d, 0) / Math.max(1, arr.length);
  const cutMean = mean(cutlinePosts);
  const usualMean = mean(usualPosts);
  const empiricalLiftPct = usualMean > 0 ? ((cutMean - usualMean) / usualMean) * 100 : 0;

  return {
    status: empiricalLiftPct >= plan.targetLiftPct && (ci.low ?? 0) >= 0.4 ? 'calibrated-positive' : 'mixed',
    totalPosts: records.length,
    cutlinePosts: cutlinePosts.length,
    usualPosts: usualPosts.length,
    cutMean: Math.round(cutMean),
    usualMean: Math.round(usualMean),
    empiricalLiftPct: Number(empiricalLiftPct.toFixed(1)),
    ci,
    message: `Empirical 7d reach: Cutline avg ${Math.round(cutMean)} vs Usual avg ${Math.round(usualMean)} (${empiricalLiftPct >= 0 ? '+' : ''}${empiricalLiftPct.toFixed(1)}% · ${hitsCutline}/${cutlinePosts.length} beat +${plan.targetLiftPct}% target, 95% CI ${Math.round((ci.low ?? 0) * 100)}%–${Math.round((ci.high ?? 0) * 100)}%).`,
  };
}
