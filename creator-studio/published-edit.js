export function normalizePublishedEdit(edit) {
  const {duration, segments, outputHash} = edit ?? {};
  if (typeof outputHash !== 'string' || !/^[a-f0-9]{64}$/.test(outputHash) ||
      !Number.isFinite(duration) || duration <= 0 ||
      !Array.isArray(segments) || !segments.length || segments.length > 400) return null;
  let cursor = 0;
  let removed = false;
  let openingCut = false;
  const retained = [];
  for (const segment of segments) {
    const {start, end} = segment ?? {};
    if (!Number.isFinite(start) || !Number.isFinite(end) ||
        start < cursor || end <= start || end > duration) return null;
    if (start > cursor) {
      removed = true;
      if (cursor < 3) openingCut = true;
    }
    retained.push({start, end});
    cursor = end;
  }
  if (cursor < duration) {
    removed = true;
    if (cursor < 3) openingCut = true;
  }
  return {duration, segments: retained, outputHash,
    strategy: !removed ? 'preserve' : openingCut ? 'tight-opening' : 'trim-quiet'};
}
