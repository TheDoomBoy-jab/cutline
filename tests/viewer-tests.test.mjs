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
  loadReachStudy,
} from '../creator-studio/reach-study.js';
import {synthesizeStudioBedFile} from '../creator-studio/studio-music-beds.js';
import {fastCatalogSearch, isAllowedPreviewUrl} from '../creator-studio/music-catalog.js';
import musicHandler from '../creator-studio/api/_lib/music.js';
import vaultHandler from '../creator-studio/api/vault.js';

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

  const dupStorage = memoryStorage();
  freezeReachStudyPlan({baseline7dReach: 400, targetLiftPct: 25, consented: true}, dupStorage);
  addReachStudyOutcome({arm: 'usual', reach7d: 450, mediaId: 'ig-123'}, dupStorage);
  addReachStudyOutcome({arm: 'usual', reach7d: 450, mediaId: 'ig-123'}, dupStorage);
  assert.equal(loadReachStudy(dupStorage).records.length, 1);
});

test('studio-music-beds produces playable stereo WAV and serverless music catalog checks preview URLs cleanly', async (t) => {
  const {file, label} = synthesizeStudioBedFile('lofi-96');
  assert.match(label, /Warm Lo-Fi Pulse/);
  assert.equal(file.type, 'audio/wav');
  const buf = new Uint8Array(await file.arrayBuffer());
  assert.equal(String.fromCharCode(...buf.slice(0, 4)), 'RIFF');
  assert.equal(String.fromCharCode(...buf.slice(8, 12)), 'WAVE');
  assert.ok(buf.byteLength > 44);

  assert.equal(isAllowedPreviewUrl('https://audio-ssl.itunes.apple.com/preview.m4a'), true);
  assert.equal(isAllowedPreviewUrl('http://127.0.0.1/ssrf.mp3'), false);

  t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).includes('itunes.apple.com')) {
      return Response.json({results: [{trackName: 'Pulse', artistName: 'Cutline', trackViewUrl: 'https://music.apple.com/1', previewUrl: 'https://audio-ssl.itunes.apple.com/1.m4a'}]});
    }
    return Response.json({data: []});
  });
  const tracks = await fastCatalogSearch('pulse');
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].previewOnly, true);

  let statusCode;
  let payload;
  await musicHandler({method: 'GET', url: '/api/music', headers: {}}, {
    writeHead(s) { statusCode = s; },
    end(b) { payload = JSON.parse(b); },
  });
  assert.equal(statusCode, 200);
  assert.equal(payload.configured, true);
  assert.equal(payload.fastCatalog, true);
});

test('vault action=chat GET reports server Gemini availability cleanly without breaking public vault config', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  const runGet = async () => {
    let statusCode, body;
    await vaultHandler({method: 'GET', url: '/api/vault?action=chat', headers: {}}, {
      writeHead(s) { statusCode = s; },
      end(b) { body = JSON.parse(b); },
    });
    return {statusCode, body};
  };
  try {
    const off = await runGet();
    assert.equal(off.statusCode, 200);
    assert.equal(off.body.configured, false);
    process.env.GEMINI_API_KEY = 'demo-test-key';
    const on = await runGet();
    assert.equal(on.statusCode, 200);
    assert.equal(on.body.configured, true);
  } finally {
    if (prev === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prev;
  }
});
