// Story structure, measured. Reads the signals Cutline already has for a clip
// (audio loudness, frame changes, scene cuts, caption words) and asks: where do
// this clip's real moments land, how close is that to a story pattern's beats,
// and what one change would close the biggest gap? Everything here is a local
// heuristic over measurements, never a claim about what is in the picture.

const round2 = value => Math.round(value * 100) / 100;
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

/** Seconds into a Reel by which most viewers decide whether to keep watching. */
export const HOOK_DEADLINE_SECONDS = 1.5;

/** Which kind of moment a beat asks for, read from its words. */
export function beatKind(label = '') {
  const text = String(label).toLowerCase();
  if (/next episode|connect the payoff/.test(text)) return 'close';
  if (/outcome|result|after state|payoff|restate|lesson|reveal the/.test(text)) return 'outcome';
  if (/question|constraint|before state|bottleneck|setback|state the/.test(text)) return 'setup';
  if (/evidence|attempt|demonstrate|change|mechanism|strategy|show the first/.test(text)) return 'change';
  return 'any';
}

/** Maps a pattern id to the arc names Pattern Atlas's assistant accepts. */
export const ARC_FOR_PATTERN = {
  'mystery-reveal': 'mystery-to-reveal',
  'before-after': 'before-after',
  'constraint-sprint': 'challenge-result',
};

function cutTimes(frames) {
  return (frames?.cuts || []).map(c => Number(c?.at ?? c)).filter(Number.isFinite).sort((a, b) => a - b);
}

/**
 * A combined 0–1 "something is happening" curve sampled every `step` seconds:
 * loudness (relative to the clip's own loudest moment) and visual change.
 */
export function energyCurve({duration, audio, frames}, step = 0.25) {
  if (!Number.isFinite(duration) || duration <= 0) return [];
  const levels = Array.isArray(audio?.levels) ? audio.levels : [];
  const motion = Array.isArray(frames?.motion) ? frames.motion : [];
  const maxRms = Math.max(0, ...levels.map(l => l.rms).filter(Number.isFinite));
  const maxMotion = Math.max(0, ...motion.map(m => m.difference).filter(Number.isFinite));
  const cuts = cutTimes(frames);
  const out = [];
  for (let at = 0; at < duration; at += step) {
    const lo = at - 0.5, hi = at + 0.5;
    const near = levels.filter(l => l.at >= lo && l.at < hi);
    const loud = maxRms > 0 && near.length ? near.reduce((s, l) => s + l.rms, 0) / near.length / maxRms : 0;
    const nearMotion = motion.filter(m => m.at >= lo && m.at < hi);
    const moving = maxMotion > 0 && nearMotion.length ? Math.max(...nearMotion.map(m => m.difference)) / maxMotion : 0;
    const cutBonus = cuts.some(t => Math.abs(t - at) <= 0.4) ? 0.15 : 0;
    const hasAudio = maxRms > 0, hasMotion = maxMotion > 0;
    const base = hasAudio && hasMotion ? loud * 0.6 + moving * 0.4 : hasAudio ? loud : moving;
    out.push({at: round2(at), value: clamp(base + cutBonus), loud: round2(loud), moving: round2(moving)});
  }
  return out;
}

/**
 * The clip's measured moments. `strongest` is the most active second of the
 * clip, which in most Reels is the outcome or payoff; `firstActive` is the first
 * time anything happens (sound, a new shot or movement).
 */
export function measureStory({duration, audio = null, frames = null, cues = []} = {}) {
  if (!Number.isFinite(duration) || duration <= 0 || (!audio && !frames)) return null;
  const curve = energyCurve({duration, audio, frames});
  if (!curve.length) return null;
  const top = Math.max(...curve.map(p => p.value));
  if (!(top > 0)) return null;
  // The strongest moment is the busiest one-second window, not a single spike.
  let strongest = curve[0], best = -1;
  for (const point of curve) {
    const win = curve.filter(p => Math.abs(p.at - point.at) <= 0.5);
    const mean = win.reduce((s, p) => s + p.value, 0) / win.length;
    if (mean > best + 1e-9) { best = mean; strongest = point; }
  }
  const silent = Array.isArray(audio?.silent) ? audio.silent : [];
  const openingQuiet = silent.find(g => g.start < 0.1)?.end ?? 0;
  // When the clip first gets going: first sound, first new shot or first real movement.
  const starts = [];
  if (audio?.levels?.length) starts.push(openingQuiet);
  const firstCut = cutTimes(frames)[0];
  if (Number.isFinite(firstCut)) starts.push(firstCut);
  const firstMove = curve.find(p => p.moving >= 0.5);
  if (firstMove) starts.push(firstMove.at);
  const firstActive = starts.length ? Math.min(...starts) : 0;
  const questions = (cues || []).filter(c => Number.isFinite(c?.start) && /\?|\b(why|how|what if|guess)\b/i.test(c.text || ''))
    .map(c => ({at: round2(c.start), text: String(c.text).slice(0, 60)}));
  // After the last busy stretch, how long does the clip keep going?
  // A new shot counts as something happening, even a still one (a quiet reveal):
  // give it 1.5 s on screen before calling the rest a trailing ending.
  const busy = curve.filter(p => p.value >= top * 0.45);
  const lastCut = cutTimes(frames).filter(t => t < duration).at(-1);
  const lastBusy = Math.min(duration, Math.max(busy.length ? busy.at(-1).at : strongest.at, Number.isFinite(lastCut) ? lastCut + 1.5 : 0));
  return {
    duration: round2(duration),
    curve,
    strongestAt: strongest.at,
    firstActiveAt: round2(firstActive),
    openingQuiet: round2(Math.min(openingQuiet, duration)),
    lastBusyAt: lastBusy,
    tailSeconds: round2(Math.max(0, duration - lastBusy - 0.5)),
    cuts: cutTimes(frames),
    silent: silent.map(g => ({start: round2(g.start), end: round2(g.end)})),
    questions,
    hasAudio: Boolean(audio?.levels?.length),
  };
}

function energyNear(moments, at, window) {
  const near = moments.curve.filter(p => Math.abs(p.at - at) <= window);
  if (!near.length) return {value: 0, at};
  const best = near.reduce((a, b) => (b.value > a.value ? b : a));
  return best;
}

function isQuietAt(moments, at) {
  return moments.silent.some(g => at >= g.start && at <= g.end);
}

/**
 * How well one pattern fits the clip as it stands. Each beat gets 0–1 for how
 * clearly the clip has the kind of moment that beat asks for, near where the
 * beat sits. `fit` is the mean, as a percentage.
 */
export function scorePattern(pattern, moments) {
  if (!pattern?.beats?.length || !moments) return null;
  const {duration} = moments;
  const window = Math.max(0.8, duration * 0.12);
  const peak = Math.max(...moments.curve.map(p => p.value)) || 1;
  const beats = pattern.beats.map(beat => {
    const kind = beatKind(beat.label);
    const target = clamp(Number(beat.at) || 0, 0, 1) * duration;
    let score = 0, foundAt = null, evidence = '';
    if (kind === 'outcome') {
      // The outcome should be one of the clip's biggest moments.
      const near = energyNear(moments, target, window);
      score = clamp((near.value / peak - 0.35) / 0.5);
      const distance = Math.abs(moments.strongestAt - target);
      if (distance <= window) score = Math.max(score, 1 - distance / (window * 2));
      foundAt = score >= 0.5 ? near.at : null;
      evidence = foundAt === null ? 'no big moment here' : 'one of the busiest moments';
    } else if (kind === 'change') {
      const cut = moments.cuts.map(t => ({t, d: Math.abs(t - target)})).sort((a, b) => a.d - b.d)[0];
      if (cut && cut.d <= window) { score = 1 - cut.d / (window * 1.5); foundAt = round2(cut.t); evidence = 'a scene change'; }
      const near = energyNear(moments, target, window);
      if (near.moving >= 0.5 && near.value / peak > score) { score = clamp(near.value / peak); foundAt = near.at; evidence = 'clear movement'; }
    } else if (kind === 'setup') {
      const question = moments.questions.find(q => Math.abs(q.at - target) <= window * 1.5);
      if (question) { score = 1; foundAt = question.at; evidence = `you ask "${question.text}"`; }
      else if (moments.hasAudio && !isQuietAt(moments, target + 0.2)) { score = 0.65; foundAt = round2(target); evidence = 'you are talking or sound is playing'; }
      else { const near = energyNear(moments, target, window); score = clamp(near.value / peak); foundAt = score >= 0.5 ? near.at : null; evidence = foundAt === null ? 'nothing happening' : 'something on screen'; }
    } else if (kind === 'close') {
      const near = energyNear(moments, target, window);
      score = isQuietAt(moments, Math.min(duration - 0.1, target)) ? 0.2 : clamp(0.4 + near.value / peak * 0.6);
      foundAt = score >= 0.5 ? near.at : null;
      evidence = foundAt === null ? 'the clip goes quiet' : 'the clip is still going';
    } else {
      const near = energyNear(moments, target, window);
      score = clamp(near.value / peak);
      foundAt = score >= 0.5 ? near.at : null;
    }
    return {label: beat.label, kind, at: Number(beat.at) || 0, targetSeconds: round2(target),
      foundAt: foundAt === null ? null : round2(foundAt), score: round2(clamp(score)), evidence};
  });
  // The opening beat matters most: a Reel lives or dies in its first seconds.
  const weights = beats.map((b, i) => (i === 0 ? 2 : 1));
  const fit = beats.reduce((s, b, i) => s + b.score * weights[i], 0) / weights.reduce((a, b) => a + b, 0);
  return {id: pattern.id, name: pattern.name, fit: Math.round(fit * 100), beats};
}

/**
 * Ranks patterns by fit. `history` (from summarizeShapeHistory) breaks near-ties
 * toward shapes that held viewers on the creator's own account; it is shown as
 * its own line and never changes the fit number.
 */
export function rankPatterns(patterns, moments, history = {}) {
  if (!Array.isArray(patterns) || !moments) return [];
  return patterns.map(p => scorePattern(p, moments)).filter(Boolean)
    .map(r => ({...r, account: history[r.id] || null, rankScore: r.fit + (history[r.id]?.boost || 0)}))
    .sort((a, b) => b.rankScore - a.rankScore || b.fit - a.fit);
}

/** Which scene (between two detected cuts) holds a moment. */
export function sceneAround(moments, at) {
  const points = [0, ...moments.cuts.filter(t => t > 0.3 && t < moments.duration - 0.3), moments.duration];
  for (let i = 1; i < points.length; i++) if (at < points[i]) return {start: round2(points[i - 1]), end: round2(points[i])};
  return {start: round2(points.at(-2) ?? 0), end: moments.duration};
}

function overlaps(range, ranges) {
  return ranges.find(r => range.start < r.end && range.end > r.start) || null;
}

/**
 * Plain-words problems with the clip for the chosen pattern, each with a fix
 * when Cutline can make one: `cut` adds a trim to Review your cuts, `reorder`
 * builds a payoff-first copy to compare. `protectedRanges` (spoken lines and
 * story moments) are never cut.
 */
export function findStoryGaps(scored, moments, protectedRanges = []) {
  if (!scored || !moments) return [];
  const gaps = [];
  const {duration} = moments;
  const first = scored.beats[0];
  const opensOnOutcome = first?.kind === 'outcome';
  // 1. The outcome is late, and this shape wants it first.
  if (opensOnOutcome && moments.strongestAt > Math.max(HOOK_DEADLINE_SECONDS, duration * 0.25)) {
    const scene = sceneAround(moments, moments.strongestAt);
    const canReorder = scene.start > 0.3 && scene.end - scene.start >= 0.6;
    gaps.push({
      id: 'outcome-late', severity: 'high',
      title: `Your biggest moment is at ${moments.strongestAt.toFixed(1)}s`,
      detail: `${scored.name} opens on the outcome, so viewers see it before they decide to scroll.`,
      fix: canReorder ? {type: 'reorder', label: 'Move it to the start', scene,
        summary: `Play ${scene.start.toFixed(1)}–${scene.end.toFixed(1)}s first, then the rest in order.`} : null,
    });
  }
  // 2. The clip takes too long to get going.
  if (moments.firstActiveAt > HOOK_DEADLINE_SECONDS) {
    const end = round2(Math.max(0, moments.firstActiveAt - 0.15));
    const cut = {start: 0, end};
    const blocked = overlaps(cut, protectedRanges);
    const sensible = end >= 0.3 && end <= duration * 0.4;
    gaps.push({
      id: 'late-hook', severity: 'high',
      title: `Nothing happens until ${moments.firstActiveAt.toFixed(1)}s`,
      detail: `Most viewers decide by about ${HOOK_DEADLINE_SECONDS}s whether to keep watching, and there is no sound, new shot or movement before then.`,
      fix: sensible && !blocked ? {type: 'cut', label: `Trim the first ${end.toFixed(1)}s`, cuts: [{...cut, reason: 'Story: slow start before the hook'}]} : null,
      note: blocked ? `Not trimmed: you say "${String(blocked.text || '').slice(0, 30)}" there.` : '',
    });
  } else if (moments.openingQuiet >= 0.5) {
    const cut = {start: 0, end: round2(moments.openingQuiet - 0.1)};
    const blocked = overlaps(cut, protectedRanges);
    gaps.push({
      id: 'quiet-start', severity: 'medium',
      title: `The first ${moments.openingQuiet.toFixed(1)}s are silent`,
      detail: 'Sound in the first second helps stop the scroll.',
      fix: blocked ? null : {type: 'cut', label: 'Trim the silent start', cuts: [{...cut, reason: 'Story: silent start'}]},
    });
  }
  // 3. A slow middle: the longest quiet gap between 20% and 80%.
  const middle = moments.silent.filter(g => g.start >= duration * 0.2 && g.end <= duration * 0.85 && g.end - g.start >= 0.8)
    .sort((a, b) => (b.end - b.start) - (a.end - a.start))[0];
  if (middle) {
    const cut = {start: round2(middle.start + 0.12), end: round2(middle.end - 0.12)};
    const blocked = overlaps(cut, protectedRanges);
    gaps.push({
      id: 'slow-middle', severity: 'medium',
      title: `A ${(middle.end - middle.start).toFixed(1)}s pause in the middle`,
      detail: `Nothing is said from ${middle.start.toFixed(1)}s to ${middle.end.toFixed(1)}s, and the story stalls there.`,
      fix: blocked ? null : {type: 'cut', label: 'Trim the pause', cuts: [{...cut, reason: 'Story: pause in the middle'}]},
      note: blocked ? 'Not trimmed: that pause is one of your story moments.' : '',
    });
  }
  // 4. Nothing happens after the payoff.
  const last = scored.beats.at(-1);
  if (moments.tailSeconds >= 1 && moments.lastBusyAt < duration * 0.8 && ['outcome', 'close', 'any'].includes(last?.kind)) {
    const cut = {start: round2(moments.lastBusyAt + 0.5), end: duration};
    const blocked = overlaps(cut, protectedRanges);
    gaps.push({
      id: 'flat-ending', severity: 'medium',
      title: `Nothing new happens after ${moments.lastBusyAt.toFixed(1)}s`,
      detail: `The last ${moments.tailSeconds.toFixed(1)}s trail off. ${scored.name} ends on "${last.label.toLowerCase()}".`,
      fix: blocked ? null : {type: 'cut', label: 'End on the payoff', cuts: [{...cut, reason: 'Story: flat ending'}]},
      note: blocked ? `Not trimmed: you are still talking there.` : '',
    });
  }
  // 5. Beats the clip does not have at all (information only).
  for (const beat of scored.beats.slice(1)) {
    if (beat.score < 0.3) gaps.push({id: `missing-${beat.label}`, severity: 'low',
      title: `No clear "${beat.label.toLowerCase()}" near ${beat.targetSeconds.toFixed(1)}s`,
      detail: 'Cutline could not find that kind of moment there. You may need a different shot or a line that says it.', fix: null});
  }
  return gaps;
}

/**
 * Short ranges around the clip's real story moments, so cut suggestions, hook
 * trims and auto edits leave them alone.
 */
export function storyProtectedRanges(scored, moments) {
  if (!scored || !moments) return [];
  const out = [];
  const add = (at, label, pad) => {
    if (!Number.isFinite(at)) return;
    const start = round2(Math.max(0, at - pad)), end = round2(Math.min(moments.duration, at + pad));
    if (end > start && !out.some(r => r.start < end && r.end > start)) out.push({start, end, text: label, story: true});
  };
  add(moments.strongestAt, 'your biggest moment', 0.5);
  for (const beat of scored.beats) if (beat.foundAt !== null && beat.score >= 0.6 && beat.kind !== 'setup') add(beat.foundAt, beat.label, 0.35);
  return out.sort((a, b) => a.start - b.start);
}

/**
 * Payoff-first order from the edit as it stands: the kept pieces of the scene
 * holding the outcome play first, then everything else in its original order.
 */
export function reorderedSegments(segments, scene) {
  if (!Array.isArray(segments) || !segments.length || !scene) return null;
  const front = [], rest = [];
  for (const seg of segments) {
    const a = Math.max(seg.start, scene.start), b = Math.min(seg.end, scene.end);
    if (b - a >= 0.05) {
      front.push({start: a, end: b});
      if (a - seg.start >= 0.05) rest.push({start: seg.start, end: a});
      if (seg.end - b >= 0.05) rest.push({start: b, end: seg.end});
    } else rest.push({...seg});
  }
  if (!front.length || !rest.length) return null;
  rest.sort((x, y) => x.start - y.start);
  return [...front, ...rest].map(s => ({start: round2(s.start), end: round2(s.end)}));
}

/**
 * Per-shape results from the creator's own Reels. `tags` maps a Reel id to
 * {patternId, avgWatchSeconds, skipRate} as last read from Instagram insights.
 * A shape needs at least one tagged Reel; the boost stays small so measured
 * fit leads and one lucky Reel cannot bury a better-fitting shape.
 */
export function summarizeShapeHistory(tags = {}) {
  const byShape = {};
  for (const tag of Object.values(tags || {})) {
    if (!tag?.patternId) continue;
    const entry = byShape[tag.patternId] ||= {reels: 0, watch: [], skip: []};
    entry.reels++;
    if (Number.isFinite(tag.avgWatchSeconds)) entry.watch.push(tag.avgWatchSeconds);
    if (Number.isFinite(tag.skipRate)) entry.skip.push(tag.skipRate);
  }
  const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
  const out = {};
  const skips = Object.values(byShape).map(e => mean(e.skip)).filter(v => v !== null);
  const bestSkip = skips.length ? Math.min(...skips) : null;
  for (const [id, entry] of Object.entries(byShape)) {
    const avgWatch = mean(entry.watch), skipRate = mean(entry.skip);
    const isBest = skips.length > 1 && skipRate !== null && skipRate === bestSkip;
    out[id] = {reels: entry.reels, avgWatchSeconds: avgWatch === null ? null : round2(avgWatch),
      skipRate: skipRate === null ? null : round2(skipRate), best: isBest, boost: isBest ? Math.min(8, 3 + entry.reels) : 0};
  }
  return out;
}

/** What the simulator should see for the clip before and after the story fixes. */
export function simulationInputs({moments, fixes = [], appliedCutsCount = 0}) {
  if (!moments) return null;
  const original = {payoffAtSeconds: moments.strongestAt, initialSilenceSeconds: moments.openingQuiet, appliedCutsCount};
  let payoff = moments.strongestAt, silence = moments.openingQuiet, cutsAdded = 0, trimmedStart = 0;
  for (const fix of fixes) {
    if (fix?.type === 'reorder') payoff = 0;
    if (fix?.type === 'cut') {
      cutsAdded += fix.cuts.length;
      for (const c of fix.cuts) if (c.start <= 0.05) { trimmedStart = Math.max(trimmedStart, c.end); silence = 0; }
    }
  }
  if (payoff > 0 && trimmedStart > 0) payoff = Math.max(0, payoff - trimmedStart);
  return {original, restructured: {payoffAtSeconds: round2(payoff), initialSilenceSeconds: round2(silence), appliedCutsCount: appliedCutsCount + cutsAdded}};
}
