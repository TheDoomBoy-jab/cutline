const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));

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
  intervalMs = 2500,
  timeoutMs = 210000,
  maxTransientFailures = 3,
}) {
  const deadline = now() + timeoutMs;
  let transientFailures = 0;
  while (now() < deadline) {
    await delay(intervalMs);
    onProgress(Math.max(0, timeoutMs - (deadline - now())));
    try {
      const response = await request('/api/music', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: auth},
        body: JSON.stringify({action: 'status', jobId}),
        signal: AbortSignal.timeout(15000),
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
    } catch (error) {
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
