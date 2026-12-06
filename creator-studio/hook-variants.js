import {findProtectedOverlap} from './cut-plan.js';
function roundTime(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Generates up to 3 distinct 3-second opening A/B variants from measured
 * video/audio evidence without inventing unmeasured scores.
 */
export function generateHookVariants({duration = 0, audio = null, frames = null} = {}) {
  if (!Number.isFinite(duration) || duration <= 1.5) return [];
  const variants = [];
  const silent = Array.isArray(audio?.silent) ? audio.silent : [];
  const cuts = Array.isArray(frames?.cuts) ? frames.cuts.map(c => typeof c === 'number' ? c : c?.at) : [];

  const openingSilence = silent.find(s => Number.isFinite(s.start) && Number.isFinite(s.end) && s.start <= 0.4 && s.end > 0.25);
  if (openingSilence) {
    const end = roundTime(Math.min(openingSilence.end, 3.0, duration - 1));
    if (end >= 0.25) {
      variants.push({
        id: 'tight-start',
        label: 'Hook A · Tight start',
        description: `Trim 0.00s–${end.toFixed(2)}s of opening quietness.`,
        cuts: [{start: 0, end, enabled: true, reason: 'Tight start (remove opening silence)'}],
      });
    }
  }

  const firstMotion = cuts.find(t => Number.isFinite(t) && t >= 0.35 && t <= Math.min(3.5, duration - 1));
  if (firstMotion) {
    const end = roundTime(firstMotion);
    variants.push({
      id: 'jump-to-motion',
      label: 'Hook B · Jump to first cut',
      description: `Open directly on the first scene change at ${end.toFixed(2)}s.`,
      cuts: [{start: 0, end, enabled: true, reason: 'Jump straight to first visual change'}],
    });
  }

  return variants.slice(0, 3);
}

/** Only replace cuts previously added by this control; preserve manual/body edits. */
export function applyOpeningVariant(currentCuts, variant, protectedRanges = []) {
  if (!variant?.cuts?.length) throw Error('No opening change is available.');
  if (variant.cuts.some(c => findProtectedOverlap(c, protectedRanges))) {
    throw Error('This opening would remove protected speech. Review your captions and protected phrases first.');
  }
  return [...currentCuts.filter(c => !c.openingVariant).map(c => ({...c})),
    ...variant.cuts.map(c => ({...c, openingVariant: variant.id}))];
}
