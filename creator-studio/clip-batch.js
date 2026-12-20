// Pack multiple short audio clips into <=29s Whisper windows separated by
// pure silence, so short UGC takes share one encoder pass instead of each
// getting padded to 30s on its own.
//
// Pure functions: zero dependencies, runs in browser and Node tests.

export function packClipsIntoBatches(items, {sampleRate = 16000, maxBatchSeconds = 29, gapSeconds = 1.5} = {}) {
  const maxSamples = Math.max(sampleRate, Math.floor(maxBatchSeconds * sampleRate));
  const gapSamples = Math.max(0, Math.floor(gapSeconds * sampleRate));
  const batches = [];
  let current = [];
  let cursorSamples = 0;

  const flush = () => {
    if (!current.length) return;
    const total = current.reduce((max, item) => Math.max(max, item.offsetSamples + item.samples.length), 0);
    const merged = new Float32Array(total);
    for (const item of current) merged.set(item.samples, item.offsetSamples);
    batches.push({
      samples: merged,
      duration: total / sampleRate,
      sampleRate,
      entries: current.map(({id, offsetSamples, samples, duration}) => ({
        id,
        offset: offsetSamples / sampleRate,
        end: (offsetSamples + samples.length) / sampleRate,
        duration: Number.isFinite(duration) && duration > 0 ? duration : samples.length / sampleRate,
      })),
    });
    current = [];
    cursorSamples = 0;
  };

  for (const item of items || []) {
    if (!item?.samples?.length) continue;
    const len = item.samples.length;
    if (len >= maxSamples) {
      flush();
      current.push({id: item.id, samples: item.samples, duration: item.duration, offsetSamples: 0});
      flush();
      continue;
    }
    const need = current.length ? gapSamples + len : len;
    if (current.length && cursorSamples + need > maxSamples) flush();
    const offsetSamples = current.length ? cursorSamples + gapSamples : 0;
    current.push({id: item.id, samples: item.samples, duration: item.duration, offsetSamples});
    cursorSamples = offsetSamples + len;
  }
  flush();
  return batches;
}

export function unpackBatchWords(words, batch) {
  const byClip = new Map(batch.entries.map(e => [e.id, []]));
  if (!Array.isArray(words) || !batch?.entries?.length) return byClip;
  const edgeTolerance = 0.25;
  for (const word of words) {
    if (!word || !Number.isFinite(word.start)) continue;
    const end = Number.isFinite(word.end) ? Math.max(word.start, word.end) : word.start + 0.05;
    const mid = (word.start + end) / 2;
    let owner = null;
    for (const entry of batch.entries) {
      if (mid >= entry.offset - edgeTolerance && mid <= entry.end + edgeTolerance) {
        owner = entry;
        break;
      }
    }
    // Drop anything Whisper hallucinated strictly inside the silent gap.
    if (!owner) continue;
    const localStart = Math.max(0, Math.min(owner.duration, word.start - owner.offset));
    const localEnd = Math.max(localStart + 0.05, Math.min(owner.duration, end - owner.offset));
    byClip.get(owner.id).push({...word, start: +localStart.toFixed(3), end: +localEnd.toFixed(3)});
  }
  return byClip;
}
