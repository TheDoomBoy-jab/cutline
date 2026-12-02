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
  const cuts = Array.isArray(frames?.cuts) ? frames.cuts : [];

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

  const midSilence = silent.find(s => Number.isFinite(s.start) && Number.isFinite(s.end) && s.start > 3.0 && (s.end - s.start) >= 0.35 && s.end < duration - 0.3);
  if (openingSilence && midSilence) {
    const leadEnd = roundTime(Math.min(openingSilence.end, 3.0, duration - 1));
    const midStart = roundTime(midSilence.start);
    const midEnd = roundTime(midSilence.end);
    variants.push({
      id: 'tight-pace',
      label: 'Hook C · Tight start + mid-trim',
      description: `Remove opening quietness and the ${midStart.toFixed(2)}s–${midEnd.toFixed(2)}s pause.`,
      cuts: [
        {start: 0, end: leadEnd, enabled: true, reason: 'Tight start'},
        {start: midStart, end: midEnd, enabled: true, reason: 'Remove mid-clip quiet pause'},
      ],
    });
  } else if (variants.length < 2 && duration > 4.0) {
    const fallbackEnd = roundTime(Math.min(1.0, duration * 0.12));
    variants.push({
      id: 'cold-open-trim',
      label: 'Hook C · Cold-open 1s trim',
      description: `Skip the first ${fallbackEnd.toFixed(2)}s lead-in for an immediate cold open.`,
      cuts: [{start: 0, end: fallbackEnd, enabled: true, reason: 'Cold-open lead-in trim'}],
    });
  }

  return variants.slice(0, 3);
}
