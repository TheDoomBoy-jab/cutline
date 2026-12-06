/**
 * Wilson 95% confidence interval for binomial proportions (held 3s, completion).
 */
export function wilsonInterval(successes, total, z = 1.96) {
  const n = Number(total);
  const k = Number(successes);
  if (!Number.isFinite(n) || n <= 0 || !Number.isFinite(k) || k < 0 || k > n) {
    return {rate: null, low: null, high: null, n: 0, k: 0};
  }
  const p = k / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const halfWidth = (z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / denom;
  return {
    k,
    n,
    rate: Number(p.toFixed(4)),
    low: Number(Math.max(0, center - halfWidth).toFixed(4)),
    high: Number(Math.min(1, center + halfWidth).toFixed(4)),
  };
}

/**
 * Balanced randomized assignment for invite tokens so small groups stay near 50/50.
 */
export function allocateBalancedVariant(existingVariants = [], rand = Math.random) {
  let countA = 0;
  let countB = 0;
  for (const v of existingVariants) {
    if (v === 'A') countA++;
    else if (v === 'B') countB++;
  }
  if (countA < countB) return 'A';
  if (countB < countA) return 'B';
  return rand() < 0.5 ? 'A' : 'B';
}

export function mergeWatchedIntervals(intervals = []) {
  const valid = intervals
    .map(iv => [Number(iv?.[0]), Number(iv?.[1])])
    .filter(([s, e]) => Number.isFinite(s) && Number.isFinite(e) && s >= 0 && e > s && e <= 600)
    .sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [s, e] of valid) {
    if (!merged.length || s > merged[merged.length - 1][1] + 0.05) {
      merged.push([Number(s.toFixed(3)), Number(e.toFixed(3))]);
    } else {
      merged[merged.length - 1][1] = Number(Math.max(merged[merged.length - 1][1], e).toFixed(3));
    }
  }
  return merged;
}

export function sumWatchedIntervals(intervals = []) {
  const merged = mergeWatchedIntervals(intervals);
  return Number(merged.reduce((sum, [s, e]) => sum + (e - s), 0).toFixed(2));
}

export function validateWatchEvent(payload) {
  const token = String(payload?.token || '').trim();
  if (!/^[A-Za-z0-9_-]{16,96}$/.test(token)) {
    throw Error('Invalid viewer invite token.');
  }
  let watchedSeconds = Number(payload?.watchedSeconds);
  if (!Number.isFinite(watchedSeconds) || watchedSeconds < 0 || watchedSeconds > 600) {
    throw Error('Watch duration must be measured from playback.');
  }
  if (Array.isArray(payload?.intervals)) {
    const intervalTotal = sumWatchedIntervals(payload.intervals);
    watchedSeconds = Math.min(watchedSeconds, intervalTotal);
  }
  const durationSeconds = Number(payload?.durationSeconds);
  const held3s = Boolean(payload?.held3s) && watchedSeconds >= 3;
  const completed = Boolean(payload?.completed) && (
    !Number.isFinite(durationSeconds) || durationSeconds <= 0 || watchedSeconds >= durationSeconds * 0.9
  );
  const understood = ['yes', 'unsure', 'no'].includes(payload?.understood) ? payload.understood : null;
  const clarityNote = String(payload?.clarityNote || '').trim().slice(0, 240);
  return {token, watchedSeconds: Number(watchedSeconds.toFixed(2)), held3s, completed, understood, clarityNote};
}

/**
 * Evaluates invited viewer responses with explicit Wilson uncertainty and inconclusive states.
 * Never labels human invite preferences as Instagram retention predictions.
 */
export function evaluateViewerTestResults({
  responses = [],
  targetInvites = 20,
  variantAName = 'Version A',
  variantBName = 'Version B',
} = {}) {
  const aList = responses.filter(r => r?.variant === 'A');
  const bList = responses.filter(r => r?.variant === 'B');
  const aHold = wilsonInterval(aList.filter(r => r.held3s).length, aList.length);
  const bHold = wilsonInterval(bList.filter(r => r.held3s).length, bList.length);
  const aComplete = wilsonInterval(aList.filter(r => r.completed).length, aList.length);
  const bComplete = wilsonInterval(bList.filter(r => r.completed).length, bList.length);

  const understoodYes = {
    A: aList.filter(r => r.understood === 'yes').length,
    B: bList.filter(r => r.understood === 'yes').length,
  };
  const totalResponses = aList.length + bList.length;
  const minPerArm = 3;
  const minTotal = targetInvites <= 8 ? targetInvites : Math.max(8, Math.ceil(targetInvites * 0.6));

  let status = 'inconclusive';
  let winner = null;
  let headline = 'Inconclusive — 95% confidence intervals overlap.';

  if (aList.length < minPerArm || bList.length < minPerArm || totalResponses < minTotal) {
    status = 'insufficient';
    headline = `Insufficient sample (${totalResponses}/${targetInvites} responses; need at least ${minTotal} total and ${minPerArm} per version).`;
  } else if (aHold.low !== null && bHold.high !== null && aHold.low > bHold.high) {
    status = 'leader';
    winner = 'A';
    headline = `${variantAName} held more viewers past 3s (${aHold.k}/${aHold.n} vs ${bHold.k}/${bHold.n}, non-overlapping 95% CI).`;
  } else if (bHold.low !== null && aHold.high !== null && bHold.low > aHold.high) {
    status = 'leader';
    winner = 'B';
    headline = `${variantBName} held more viewers past 3s (${bHold.k}/${bHold.n} vs ${aHold.k}/${aHold.n}, non-overlapping 95% CI).`;
  } else if (aComplete.low !== null && bComplete.high !== null && aComplete.low > bComplete.high) {
    status = 'leader';
    winner = 'A';
    headline = `${variantAName} had higher completion (${aComplete.k}/${aComplete.n} vs ${bComplete.k}/${bComplete.n}, non-overlapping 95% CI).`;
  } else if (bComplete.low !== null && aComplete.high !== null && bComplete.low > aComplete.high) {
    status = 'leader';
    winner = 'B';
    headline = `${variantBName} had higher completion (${bComplete.k}/${bComplete.n} vs ${aComplete.k}/${aComplete.n}, non-overlapping 95% CI).`;
  }

  return {
    status,
    winner,
    headline,
    totalResponses,
    targetInvites,
    variantA: {name: variantAName, hold3s: aHold, completed: aComplete, understoodYes: understoodYes.A},
    variantB: {name: variantBName, hold3s: bHold, completed: bComplete, understoodYes: understoodYes.B},
    disclaimer: 'Measured invited viewer responses for these clips—not an Instagram retention or reach prediction.',
  };
}
