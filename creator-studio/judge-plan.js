// Builds the judge demo's edit from measurements instead of fixed timestamps:
// scene boundaries come from local frame analysis and the opening beat comes
// from whichever Pattern Atlas pattern asks to lead with the outcome.

const PAYOFF_FIRST = /\b(outcome|result|after|payoff|reveal|transformation)\b/i;
const MIN_SCENE_SECONDS = 0.6;

const clock = seconds => {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

/**
 * Turns detected cut times into contiguous scenes. Cuts closer than
 * MIN_SCENE_SECONDS to a neighbour are merged so flicker does not split a scene.
 */
export function scenesFromCuts(cuts, duration) {
  if (!Number.isFinite(duration) || duration <= 0) return [];
  const points = [0];
  for (const cut of [...(cuts || [])].map(c => Number(c?.at ?? c)).filter(Number.isFinite).sort((a, b) => a - b)) {
    if (cut - points.at(-1) >= MIN_SCENE_SECONDS && duration - cut >= MIN_SCENE_SECONDS) points.push(cut);
  }
  points.push(duration);
  return points.slice(1).map((end, i) => ({start: +points[i].toFixed(3), end: +end.toFixed(3)}));
}

/**
 * Picks the pattern whose first beat opens on the outcome. Returns null when
 * the peer offers none, so the caller can say so instead of inventing one.
 */
export function choosePayoffPattern(patterns) {
  if (!Array.isArray(patterns)) return null;
  const candidates = patterns.filter(p => Array.isArray(p?.beats) && p.beats.length && Number(p.beats[0]?.at) === 0
    && typeof p.beats[0]?.label === 'string' && PAYOFF_FIRST.test(p.beats[0].label));
  return candidates[0] || null;
}

/**
 * Moves the final scene (the payoff) to the front and keeps the rest in order.
 * Returns null when there is nothing to reorder.
 */
export function payoffFirstPlan(scenes, pattern) {
  if (!pattern || !Array.isArray(scenes) || scenes.length < 2) return null;
  const payoff = scenes.at(-1);
  const segments = [payoff, ...scenes.slice(0, -1)];
  return {
    segments,
    pattern: {id: pattern.id, name: pattern.name, openingBeat: pattern.beats[0].label},
    change: `Move the final scene (${clock(payoff.start)}–${clock(payoff.end)}) to the opening, then play the ${scenes.length - 1} scene${scenes.length === 2 ? '' : 's'} that led to it.`,
    summary: `${scenes.length} scenes detected locally · opening beat from ${pattern.name}`,
  };
}
