// Encodes the clips of a merge side by side.
//
// FFmpeg.wasm uses one CPU core. Every part of a merge is independent (own
// keyframe, own PCM audio), so several FFmpeg workers can each encode one with
// the same settings as before. The parts are then joined in order.

const rangeSeconds = ranges => ranges.reduce((sum, r) => sum + r.end - r.start, 0);

// How many encoders to run at once. Each holds decoded video in memory, so
// phones stay at two and computers stop at six. One core is left for the page.
export function encoderCount({jobs = 1, cores = 2, memory = 8, mobile = false} = {}) {
  const byCores = Math.max(1, (Number(cores) || 2) - 1);
  const byMemory = Math.max(1, Math.floor(Number(memory) || 8));
  return Math.max(1, Math.min(jobs, byCores, byMemory, mobile ? 2 : 6));
}

export function deviceLimits(nav = globalThis.navigator) {
  const agent = nav?.userAgent || '';
  // iPadOS calls itself a Mac, but no Mac has a touch screen.
  const mobile = nav?.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(agent)
    || (/Macintosh/.test(agent) && nav?.maxTouchPoints > 1);
  return {cores: nav?.hardwareConcurrency, memory: nav?.deviceMemory, mobile: Boolean(mobile)};
}

// One job per clip, in final order. A clip that holds more than a fair share
// of the work is split, but only where it already has a cut.
export function planJobs(items, {encoders = 1} = {}) {
  const share = items.reduce((sum, x) => sum + rangeSeconds(x.keep), 0) / Math.max(1, encoders);
  const jobs = [];
  for (const item of items) {
    let keep = [];
    for (const range of item.keep) {
      if (keep.length && rangeSeconds([...keep, range]) > share) { jobs.push({...item, keep}); keep = []; }
      keep.push(range);
    }
    if (keep.length) jobs.push({...item, keep});
  }
  return jobs.map((job, index) => ({...job, index, seconds: rangeSeconds(job.keep)}));
}

// Run every job on a pool of encoders, longest first so none is left to finish
// alone. `first` is an encoder that is already loaded; `openEncoder` loads
// another. If an extra encoder cannot load or fails, for example because memory
// ran out, its job goes back in the queue for `first`, which is the old path.
// Resolves to the results in job order.
export async function runJobs(jobs, {first, openEncoder, closeEncoder = () => {}, count = 1, encode}) {
  const queue = [...jobs].sort((a, b) => b.seconds - a.seconds);
  const results = new Array(jobs.length);
  let failure = null;
  const extra = async () => {
    let encoder = null, job = null;
    try {
      encoder = await openEncoder();
      while (!failure && (job = queue.shift())) {
        results[job.index] = await encode(encoder, job);
        job = null;
      }
    } catch {
      if (job) queue.push(job);
    } finally {
      if (encoder) closeEncoder(encoder);
    }
  };
  const main = async () => {
    try {
      let job;
      while ((job = queue.shift())) results[job.index] = await encode(first, job);
    } catch (error) { failure ||= error; }
  };
  await Promise.all([main(), ...Array.from({length: Math.max(0, count - 1)}, extra)]);
  if (!failure) await main(); // jobs handed back after `first` ran out of work
  if (failure) throw failure;
  return results;
}
