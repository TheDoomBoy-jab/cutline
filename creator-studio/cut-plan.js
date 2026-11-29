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

export function exportFilter(segments) {
  // One decode and encode pass. Audio is handled separately when present.
  return segments.map(({start,end}, i) =>
    `[0:v]trim=start=${start}:end=${end},setpts=PTS-STARTPTS,pad=ceil(iw/2)*2:ceil(ih/2)*2[v${i}]`).join(';') +
    ';' + segments.map((_,i) => `[v${i}]`).join('') +
    `concat=n=${segments.length}:v=1:a=0[outv]`;
}
