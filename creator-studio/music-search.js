const pause = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) return reject(Object.assign(Error('Search cancelled.'), {aborted: true}));
  const timer = setTimeout(() => { cleanup(); resolve(); }, ms);
  const onAbort = () => { clearTimeout(timer); cleanup(); reject(Object.assign(Error('Search cancelled.'), {aborted: true})); };
  const cleanup = () => signal?.removeEventListener('abort', onAbort);
  signal?.addEventListener('abort', onAbort, {once: true});
});

function combineSignals(userSignal, timeoutMs) {
  const timeoutSig = AbortSignal.timeout(timeoutMs);
  if (!userSignal) return timeoutSig;
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([userSignal, timeoutSig]);
  const c = new AbortController();
  const forward = () => c.abort();
  if (userSignal.aborted) { c.abort(); return c.signal; }
  userSignal.addEventListener('abort', forward, {once: true});
  timeoutSig.addEventListener('abort', forward, {once: true});
  return c.signal;
}

async function pollMusicJob({
  jobId,
  auth,
  expectedKind,
  pendingState,
  label,
  request = fetch,
  delay = pause,
  now = Date.now,
  onProgress = () => {},
  signal,
  intervalMs = 450,
  timeoutMs = 210000,
  maxTransientFailures = 3,
}) {
  const deadline = now() + timeoutMs;
  let transientFailures = 0;
  while (now() < deadline) {
    if (signal?.aborted) throw Object.assign(Error(`${label} cancelled.`), {aborted: true});
    await delay(intervalMs, signal);
    if (signal?.aborted) throw Object.assign(Error(`${label} cancelled.`), {aborted: true});
    onProgress(Math.max(0, timeoutMs - (deadline - now())));
    try {
      const response = await request('/api/music', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: auth},
        body: JSON.stringify({action: 'status', jobId}),
        signal: combineSignals(signal, 15000),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 429 || response.status >= 500) {
          throw Error(data.error || `${label} is temporarily unavailable.`);
        }
        throw Object.assign(Error(data.error || `${label} failed.`), {permanent: true});
      }
      transientFailures = 0;
      if (data.state === 'failed') {
        throw Object.assign(Error(data.error || `${label} failed.`), {permanent: true});
      }
      if (data.state === 'ready' && (!expectedKind || !data.kind || data.kind === expectedKind)) {
        return data;
      }
      if (data.state !== pendingState) {
        throw Object.assign(Error(`${label} returned an unexpected result.`), {permanent: true});
      }
      if (data.stage) onProgress(Math.max(0, timeoutMs - (deadline - now())), data.stage);
    } catch (error) {
      if (signal?.aborted || error?.aborted || error?.name === 'AbortError') {
        throw Object.assign(Error(`${label} cancelled.`), {aborted: true});
      }
      if (error?.permanent) throw error;
      if (++transientFailures >= maxTransientFailures) {
        throw Error(`${label} lost its connection. Please try again or upload an audio file below.`);
      }
    }
  }
  throw Error(`${label} is taking too long. Try another source or upload an audio file below.`);
}

export function waitForMusicSearch(options) {
  return pollMusicJob({
    timeoutMs: 35000,
    ...options,
    expectedKind: 'search',
    pendingState: 'searching',
    label: 'Music search',
  });
}

export function waitForMusicPreparation(options) {
  return pollMusicJob({
    ...options,
    expectedKind: 'prepare',
    pendingState: 'preparing',
    label: 'Music preparation',
  });
}
