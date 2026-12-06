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
  if (prev.plan?.consented && prev.records?.length) {
    throw Error('A frozen plan already has recorded outcomes. Reset the study before changing baseline or target lift.');
  }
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

export function resetReachStudy(storage = globalThis.localStorage) {
  storage?.removeItem(STUDY_KEY);
  return {plan: null, records: []};
}

export function addReachStudyOutcome({
  arm,
  reach7d,
  topic = '',
  holdout = false,
  mediaId = '',
  windowHours = 168,
  metricType = 'non-follower-7d',
  observational = false,
}, storage = globalThis.localStorage) {
  if (!['cutline', 'usual'].includes(arm)) throw Error('Choose either Cutline or Usual workflow arm.');
  const reach = Number(reach7d);
  if (!Number.isFinite(reach) || reach < 0 || !Number.isInteger(reach)) throw Error('Enter a whole nonnegative 7-day reach count.');
  const hours = Number(windowHours);
  if (!Number.isFinite(hours) || hours <= 0) throw Error('Measurement age (hours) must be positive.');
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
    windowHours: hours,
    metricType: metricType === 'total-reach' ? 'total-reach' : 'non-follower-7d',
    observational: Boolean(observational),
    topic: String(topic || '').trim().slice(0, 80),
    holdout: Boolean(holdout),
    recordedAt: new Date().toISOString(),
  };
  const next = {plan: state.plan, records: [...state.records, entry]};
  storage?.setItem(STUDY_KEY, JSON.stringify(next));
  return next;
}

/**
 * Audits empirical 7-day non-follower reach outcomes with strict pre-registration,
 * >=168h age gating, holdout separation, >=12 prospective post gates, and Wilson bounds.
 */
export function evaluateReachStudy(plan, records = []) {
  if (!plan?.consented) {
    return {status: 'unplanned', message: 'Freeze a consented baseline & lift target before logging 7-day outcomes.'};
  }
  const isCalibrated = r => (r.windowHours ?? 168) >= 168 && (r.metricType ?? 'non-follower-7d') === 'non-follower-7d' && !r.observational;
  const calibrated = records.filter(isCalibrated);
  const exploratory = records.filter(r => !isCalibrated(r));
  const threshold = plan.baseline7dReach * (1 + plan.targetLiftPct / 100);
  const cutlinePosts = calibrated.filter(r => r.arm === 'cutline');
  const usualPosts = calibrated.filter(r => r.arm === 'usual');
  const holdoutCutline = cutlinePosts.filter(r => r.holdout);
  const holdoutUsual = usualPosts.filter(r => r.holdout);
  const hitsCutline = cutlinePosts.filter(r => r.reach7d >= threshold).length;
  const ci = wilsonInterval(hitsCutline, cutlinePosts.length);

  if (calibrated.length < 12 || cutlinePosts.length < 6 || usualPosts.length < 4) {
    const status = exploratory.length > 0 ? 'exploratory' : 'insufficient';
    return {
      status,
      totalPosts: calibrated.length,
      exploratoryPosts: exploratory.length,
      cutlinePosts: cutlinePosts.length,
      usualPosts: usualPosts.length,
      ci,
      message: exploratory.length > 0
        ? `Exploratory only (${calibrated.length}/12 calibrated 7d non-follower posts · ${exploratory.length} observational/total-reach post(s) excluded from calibration).`
        : `Insufficient evidence (${calibrated.length}/12 calibrated 7d non-follower posts · ${cutlinePosts.length}/6 Cutline · ${usualPosts.length}/4 Usual).`,
    };
  }

  const mean = arr => arr.reduce((s, r) => s + r.reach7d, 0) / Math.max(1, arr.length);
  const cutMean = mean(cutlinePosts);
  const usualMean = mean(usualPosts);
  const empiricalLiftPct = usualMean > 0 ? ((cutMean - usualMean) / usualMean) * 100 : 0;
  const hasHoldout = holdoutCutline.length >= 2 && holdoutUsual.length >= 1;
  const holdoutLiftPct = hasHoldout && mean(holdoutUsual) > 0
    ? ((mean(holdoutCutline) - mean(holdoutUsual)) / mean(holdoutUsual)) * 100
    : null;
  const holdoutPasses = !hasHoldout || holdoutLiftPct >= plan.targetLiftPct * 0.5;

  return {
    status: empiricalLiftPct >= plan.targetLiftPct && (ci.low ?? 0) >= 0.4 && holdoutPasses ? 'calibrated-positive' : 'mixed',
    totalPosts: calibrated.length,
    exploratoryPosts: exploratory.length,
    cutlinePosts: cutlinePosts.length,
    usualPosts: usualPosts.length,
    cutMean: Math.round(cutMean),
    usualMean: Math.round(usualMean),
    empiricalLiftPct: Number(empiricalLiftPct.toFixed(1)),
    holdoutLiftPct: holdoutLiftPct !== null ? Number(holdoutLiftPct.toFixed(1)) : null,
    ci,
    message: `Calibrated 7d non-follower reach: Cutline avg ${Math.round(cutMean)} vs Usual avg ${Math.round(usualMean)} (${empiricalLiftPct >= 0 ? '+' : ''}${empiricalLiftPct.toFixed(1)}%${holdoutLiftPct !== null ? ` · holdout ${holdoutLiftPct >= 0 ? '+' : ''}${holdoutLiftPct.toFixed(1)}%` : ''} · ${hitsCutline}/${cutlinePosts.length} beat +${plan.targetLiftPct}%, 95% CI ${Math.round((ci.low ?? 0) * 100)}%–${Math.round((ci.high ?? 0) * 100)}%).`,
  };
}
