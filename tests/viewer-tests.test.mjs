import test from 'node:test';
import assert from 'node:assert/strict';
import {
  wilsonInterval,
  allocateBalancedVariant,
  validateWatchEvent,
  evaluateViewerTestResults,
} from '../creator-studio/viewer-tests-core.js';
import {
  normalizePlatformOutcome,
  parseVersionResultsCsv,
  matchPublishedReelToExport,
  compareMatchedAgeVersions,
} from '../creator-studio/published-links.js';
import {
  saveCreatorPreset,
  loadCreatorPresets,
  freezeReachStudyPlan,
  addReachStudyOutcome,
  evaluateReachStudy,
} from '../creator-studio/reach-study.js';

function memoryStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
  };
}

test('evaluateViewerTestResults computes Wilson intervals, inconclusive overlap, and clear leaders', () => {
  const small = evaluateViewerTestResults({
    responses: [{variant: 'A', held3s: true}, {variant: 'B', held3s: false}],
    targetInvites: 20,
  });
  assert.equal(small.status, 'insufficient');
  assert.equal(small.winner, null);

  const close = evaluateViewerTestResults({
    responses: [
      ...Array.from({length: 5}, () => ({variant: 'A', held3s: true, completed: true})),
      ...Array.from({length: 5}, () => ({variant: 'A', held3s: false, completed: false})),
      ...Array.from({length: 6}, () => ({variant: 'B', held3s: true, completed: false})),
      ...Array.from({length: 4}, () => ({variant: 'B', held3s: false, completed: false})),
    ],
    targetInvites: 20,
  });
  assert.equal(close.status, 'inconclusive');
  assert.match(close.disclaimer, /not an Instagram retention/i);

  const clear = evaluateViewerTestResults({
    responses: [
      ...Array.from({length: 14}, () => ({variant: 'A', held3s: true, completed: true})),
      {variant: 'A', held3s: false, completed: false},
      ...Array.from({length: 14}, () => ({variant: 'B', held3s: false, completed: false})),
      {variant: 'B', held3s: true, completed: false},
    ],
    targetInvites: 20,
    variantAName: 'Question Hook',
    variantBName: 'Slow Lead',
  });
  assert.equal(clear.status, 'leader');
  assert.equal(clear.winner, 'A');
  assert.ok(clear.variantA.hold3s.low > clear.variantB.hold3s.high);
});

test('allocateBalancedVariant balances arms and validateWatchEvent rejects short-circuit held3s', () => {
  assert.equal(allocateBalancedVariant(['A', 'A', 'B']), 'B');
  assert.equal(allocateBalancedVariant(['A', 'B', 'B']), 'A');

  const ev = validateWatchEvent({token: 'a'.repeat(24), watchedSeconds: 1.8, held3s: true, completed: false});
  assert.equal(ev.held3s, false, 'cannot claim held3s if watchedSeconds < 3');
  assert.throws(() => validateWatchEvent({token: 'short', watchedSeconds: 5}));
});

test('published-links preserves missing metrics without false zeroes and checks matched ages', () => {
  const out = normalizePlatformOutcome({
    mediaId: '1799',
    metrics: {reach: 500, plays: '', saved: 0, shares: null},
    hours: 24,
  });
  assert.equal(out.reach, 500);
  assert.equal(out.plays, null);
  assert.equal(out.saves, 0);
  assert.equal(out.shares, null);

  const csvRows = parseVersionResultsCsv('hours,reach,plays,saves,shares\n24,420,,12,4');
  assert.equal(csvRows.length, 1);
  assert.equal(csvRows[0].reach, 420);
  assert.equal(csvRows[0].plays, null);

  const matchedExport = matchPublishedReelToExport(
    [{outputHash: 'abc', exportedAt: '2026-12-05T10:00:00Z'}],
    {publishedDate: '2026-12-05T14:00:00Z'},
  );
  assert.equal(matchedExport.outputHash, 'abc');

  const mismatch = compareMatchedAgeVersions([
    {name: 'V1', outcomes: [{hours: 6, reach: 100, saves: 2, shares: 1}]},
    {name: 'V2', outcomes: [{hours: 72, reach: 900, saves: 30, shares: 10}]},
  ]);
  assert.equal(mismatch.comparable, false);
  assert.match(mismatch.summary, /Age mismatch/);
});

test('reach-study requires consent, abstains under 12 posts, and presets stay device-local', () => {
  const storage = memoryStorage();
  const preset = saveCreatorPreset({name: 'Fast Hook', speed: '1.1', captionColor: '#ffe66d'}, storage);
  assert.equal(loadCreatorPresets(storage).length, 1);
  assert.equal(preset.speed, '1.1');

  assert.throws(() => freezeReachStudyPlan({baseline7dReach: 500, targetLiftPct: 25, consented: false}, storage));
  const plan = freezeReachStudyPlan({baseline7dReach: 500, targetLiftPct: 25, consented: true}, storage);

  const tooEarly = evaluateReachStudy(plan, [{arm: 'cutline', reach7d: 900}]);
  assert.equal(tooEarly.status, 'insufficient');

  for (let i = 0; i < 6; i++) addReachStudyOutcome({arm: 'cutline', reach7d: 750}, storage);
  for (let i = 0; i < 6; i++) addReachStudyOutcome({arm: 'usual', reach7d: 500}, storage);
  const full = evaluateReachStudy(plan, Array.from({length: 6}, () => ({arm: 'cutline', reach7d: 750}))
    .concat(Array.from({length: 6}, () => ({arm: 'usual', reach7d: 500}))));
  assert.equal(full.status, 'calibrated-positive');
  assert.equal(full.empiricalLiftPct, 50);
  assert.ok(wilsonInterval(6, 6).high === 1);
});
