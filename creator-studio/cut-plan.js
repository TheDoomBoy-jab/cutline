export function retainedSegments(duration, cuts) {
  if (!Number.isFinite(duration) || duration <= 0) return [];
  const removed = cuts.filter(c => c.enabled).map(c => ({
    start: Math.max(0, Math.min(duration, Number(c.start))),
    end: Math.max(0, Math.min(duration, Number(c.end))),
  })).filter(c => Number.isFinite(c.start) && Number.isFinite(c.end) && c.end > c.start)
    .sort((a,b) => a.start - b.start);
  const segments = [];
  let cursor = 0;
  for (const cut of removed) {
    if (cut.start > cursor) segments.push({start: cursor, end: cut.start});
    cursor = Math.max(cursor, cut.end);
  }
  if (cursor < duration) segments.push({start: cursor, end: duration});
  return segments;
}

export function suggestCuts(silent, duration, minimum = 1, padding = .15) {
  return silent.filter(gap => gap.end - gap.start >= minimum)
    .map(gap => ({start: Math.min(duration, gap.start + padding),
      end: Math.min(duration, gap.end - padding), enabled: false}))
    .filter(cut => cut.end > cut.start);
}

export function exportFilter(segments, speed = 1) {
  // One decode and encode pass. Audio is handled separately when present.
  const safeSpeed = Number.isFinite(speed) && speed >= 0.5 && speed <= 2 ? speed : 1;
  const pts = safeSpeed === 1 ? '' : `,setpts=PTS/${safeSpeed}`;
  return segments.map(({start,end}, i) =>
    `[0:v]trim=start=${start}:end=${end},setpts=PTS-STARTPTS${pts},pad=ceil(iw/2)*2:ceil(ih/2)*2[v${i}]`).join(';') +
    ';' + segments.map((_,i) => `[v${i}]`).join('') +
    `concat=n=${segments.length}:v=1:a=0[outv]`;
}

/** Extend the current edit using quiet intervals with sampled visual continuity. */
export function selectQuietCuts({cuts, duration, silent, frames, removalFraction, motionLimit = 8}) {
  const motion = frames?.motion ?? [];
  const interval = frames?.sampleInterval;
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(interval) || interval <= 0 ||
      !Number.isFinite(removalFraction) || removalFraction <= 0 || removalFraction > .5 ||
      !Number.isFinite(motionLimit) || motionLimit <= 0) return [];
  const budget = duration * removalFraction;
  const plan = cuts.map(cut => ({...cut}));
  const candidates = cuts.map((cut, index) => ({cut, index}))
    .filter(({cut}) => !cut.enabled && Number.isFinite(cut.start) && Number.isFinite(cut.end)
      && cut.start >= 0 && cut.end <= duration && cut.end > cut.start
      && silent.some(gap => gap.start <= cut.start && gap.end >= cut.end))
    .sort((a, b) => (b.cut.end - b.cut.start) - (a.cut.end - a.cut.start) || a.cut.start - b.cut.start);
  const selected = [];
  for (const {cut, index} of candidates) {
    const evidence = motion.filter(point => point.at > cut.start && point.at - interval < cut.end)
      .sort((a, b) => a.at - b.at);
    let covered = cut.start;
    for (const point of evidence) {
      if (!Number.isFinite(point.difference) || point.difference >= motionLimit || point.at - interval > covered + .0001) break;
      covered = Math.max(covered, point.at);
    }
    if (covered + .0001 < cut.end) continue;
    const before = retainedSegments(duration, plan).reduce((seconds, segment) => seconds + segment.end - segment.start, 0);
    plan[index].enabled = true;
    const after = retainedSegments(duration, plan).reduce((seconds, segment) => seconds + segment.end - segment.start, 0);
    if (duration - after > budget + .0001 || before - after < .05) {
      plan[index].enabled = false;
      continue;
    }
    selected.push(index);
  }
  return selected;
}
