import test from 'node:test';
import assert from 'node:assert/strict';
import {
  wilsonInterval,
  allocateBalancedVariant,
  validateWatchEvent,
  evaluateViewerTestResults,
  mergeWatchedIntervals,
  sumWatchedIntervals,
} from '../creator-studio/viewer-tests-core.js';
import handleViewerTests from '../creator-studio/api/_lib/viewer-tests.js';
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
  resetReachStudy,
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

  // Target-30 test must not declare a winner at just 10 responses
  const premature = evaluateViewerTestResults({
    responses: [
      ...Array.from({length: 5}, () => ({variant: 'A', held3s: true, completed: true})),
      ...Array.from({length: 5}, () => ({variant: 'B', held3s: false, completed: false})),
    ],
    targetInvites: 30,
  });
  assert.equal(premature.status, 'insufficient');
});

test('allocateBalancedVariant balances arms and validateWatchEvent blocks seek-spoofed held3s', () => {
  assert.equal(allocateBalancedVariant(['A', 'A', 'B']), 'B');
  assert.equal(allocateBalancedVariant(['A', 'B', 'B']), 'A');

  const merged = mergeWatchedIntervals([[0, 0.3], [7.5, 7.8]]);
  assert.equal(sumWatchedIntervals(merged), 0.6);

  // Seek spoofing 8s total when only 0.3s played caps watchedSeconds and clears held3s & completed
  const spoofed = validateWatchEvent({
    token: 'a'.repeat(24),
    watchedSeconds: 8.0,
    intervals: [[0, 0.3]],
    durationSeconds: 8.5,
    held3s: true,
    completed: true,
  });
  assert.equal(spoofed.watchedSeconds, 0.3);
  assert.equal(spoofed.held3s, false);
  assert.equal(spoofed.completed, false);

  const ev = validateWatchEvent({token: 'a'.repeat(24), watchedSeconds: 1.8, held3s: true, completed: false});
  assert.equal(ev.held3s, false, 'cannot claim held3s if watchedSeconds < 3');
  assert.throws(() => validateWatchEvent({token: 'short', watchedSeconds: 5}));
});

test('published-links preserves real Insights fields, requires exact hash attribution, and checks matched ages', () => {
  const out = normalizePlatformOutcome({
    mediaId: '1799',
    metrics: {media_reach: 500, media_views: '', media_saved: 0, media_shares: null},
    hours: 24,
  });
  assert.equal(out.reach, 500);
  assert.equal(out.plays, null);
  assert.equal(out.saves, 0);
  assert.equal(out.shares, null);

  const csvRows = parseVersionResultsCsv('hours,accounts reached,views,saved,shares,note\n24,420,,12,4,"hello, world"');
  assert.equal(csvRows.length, 1);
  assert.equal(csvRows[0].reach, 420);
  assert.equal(csvRows[0].plays, null);
  assert.equal(csvRows[0].saves, 12);

  // Exact hash match links; date proximity alone refuses guessing
  const exact = matchPublishedReelToExport(
    [{outputHash: 'abc123def456', exportedAt: '2026-12-05T10:00:00Z'}],
    {outputHash: 'abc123def456', publishedDate: '2026-12-05T14:00:00Z'},
  );
  assert.equal(exact.outputHash, 'abc123def456');

  const ambiguous = matchPublishedReelToExport(
    [{outputHash: 'abc123def456', exportedAt: '2026-12-05T10:00:00Z'}],
    {publishedDate: '2026-12-05T14:00:00Z'},
  );
  assert.equal(ambiguous, null);

  const mismatch = compareMatchedAgeVersions([
    {name: 'V1', outcomes: [{hours: 6, reach: 100, saves: 2, shares: 1}]},
    {name: 'V2', outcomes: [{hours: 72, reach: 900, saves: 30, shares: 10}]},
  ]);
  assert.equal(mismatch.comparable, false);
  assert.match(mismatch.summary, /Age mismatch/);
});

test('reach-study freezes plans immutably, gates exploratory data, and presets stay device-local', () => {
  const storage = memoryStorage();
  const preset = saveCreatorPreset({name: 'Fast Hook', speed: '1.1', captionColor: '#ffe66d'}, storage);
  assert.equal(loadCreatorPresets(storage).length, 1);
  assert.equal(preset.speed, '1.1');

  assert.throws(() => freezeReachStudyPlan({baseline7dReach: 500, targetLiftPct: 25, consented: false}, storage));
  const plan = freezeReachStudyPlan({baseline7dReach: 500, targetLiftPct: 25, consented: true}, storage);

  const tooEarly = evaluateReachStudy(plan, [{arm: 'cutline', reach7d: 900}]);
  assert.equal(tooEarly.status, 'insufficient');

  // Adding outcomes prevents mutating the frozen plan in place
  for (let i = 0; i < 6; i++) addReachStudyOutcome({arm: 'cutline', reach7d: 750}, storage);
  assert.throws(() => freezeReachStudyPlan({baseline7dReach: 100, targetLiftPct: 10, consented: true}, storage));
  for (let i = 0; i < 6; i++) addReachStudyOutcome({arm: 'usual', reach7d: 500}, storage);
  const full = evaluateReachStudy(plan, loadReachStudy(storage).records);
  assert.equal(full.status, 'calibrated-positive');
  assert.equal(full.empiricalLiftPct, 50);
  assert.ok(wilsonInterval(6, 6).high === 1);

  // Observational total-reach records remain exploratory
  resetReachStudy(storage);
  const obsPlan = freezeReachStudyPlan({baseline7dReach: 500, targetLiftPct: 25, consented: true}, storage);
  for (let i = 0; i < 12; i++) addReachStudyOutcome({arm: i < 6 ? 'cutline' : 'usual', reach7d: 900, metricType: 'total-reach', observational: true}, storage);
  assert.equal(evaluateReachStudy(obsPlan, loadReachStudy(storage).records).status, 'exploratory');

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

test('viewer-tests API enforces upload existence, cross-account isolation, duplicate prevention, expiration, and failed deletion reporting', async (t) => {
  const prevEnv = {
    CUTLINE_SUPABASE_URL: process.env.CUTLINE_SUPABASE_URL,
    CUTLINE_SUPABASE_PUBLISHABLE_KEY: process.env.CUTLINE_SUPABASE_PUBLISHABLE_KEY,
    CUTLINE_VAULT_KEY: process.env.CUTLINE_VAULT_KEY,
    CUTLINE_SUPABASE_SERVICE_ROLE_KEY: process.env.CUTLINE_SUPABASE_SERVICE_ROLE_KEY,
  };
  process.env.CUTLINE_SUPABASE_URL = 'https://example.supabase.co';
  process.env.CUTLINE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
  process.env.CUTLINE_VAULT_KEY = Buffer.alloc(32, 7).toString('base64url');
  process.env.CUTLINE_SUPABASE_SERVICE_ROLE_KEY = 'service-role-secret';
  t.after(() => {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  const makeJwt = sub => `hdr.${Buffer.from(JSON.stringify({sub, role: 'authenticated'})).toString('base64url')}.sig`;
  const owner1Token = makeJwt('11111111-1111-4111-8111-111111111111');
  const owner2Token = makeJwt('22222222-2222-4222-8222-222222222222');

  const testsDb = new Map();
  const invitesDb = new Map();
  const storageObjects = new Set();
  let failStorageDelete = false;

  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const u = String(url);
    const method = (options.method || 'GET').toUpperCase();
    if (u.endsWith('/auth/v1/user')) {
      const token = options.headers?.Authorization?.replace('Bearer ', '');
      const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
      return Response.json({id: claims.sub, factors: []});
    }
    if (u.includes('/storage/v1/object/upload/sign/')) {
      const path = u.split('/object/upload/sign/')[1];
      return Response.json({url: `/object/upload/signed/${path}?token=up`});
    }
    if (u.includes('/storage/v1/object/info/authenticated/')) {
      const key = u.split('/object/info/authenticated/')[1];
      return storageObjects.has(key) ? Response.json({name: key}) : new Response('Not found', {status: 404});
    }
    if (u.includes('/storage/v1/object/sign/')) {
      const path = u.split('/object/sign/')[1];
      return Response.json({signedURL: `/object/sign/signed/${path}?token=dl`});
    }
    if (u.includes('/storage/v1/object/') && method === 'DELETE') {
      if (failStorageDelete) return new Response('Storage error', {status: 500});
      const key = u.split('/storage/v1/object/')[1];
      storageObjects.delete(key);
      return Response.json({deleted: true});
    }
    if (u.includes('/rest/v1/cutline_viewer_tests')) {
      const parsed = new URL(u);
      const idFilter = parsed.searchParams.get('id')?.replace('eq.', '');
      const ownerFilter = parsed.searchParams.get('owner')?.replace('eq.', '');
      if (method === 'POST') {
        const body = JSON.parse(options.body);
        const rec = {id: '7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001', revoked: false, ...body};
        testsDb.set(rec.id, rec);
        return Response.json([rec]);
      }
      if (method === 'PATCH') {
        const row = testsDb.get(idFilter);
        if (!row || (ownerFilter && row.owner !== ownerFilter)) return Response.json([]);
        Object.assign(row, JSON.parse(options.body));
        return Response.json([row]);
      }
      if (method === 'GET') {
        const row = testsDb.get(idFilter);
        if (!row || (ownerFilter && row.owner !== ownerFilter)) return Response.json([]);
        return Response.json([row]);
      }
    }
    if (u.includes('/rest/v1/cutline_viewer_invites')) {
      const parsed = new URL(u);
      const tokFilter = parsed.searchParams.get('token')?.replace('eq.', '');
      const usedFilter = parsed.searchParams.get('used')?.replace('eq.', '');
      const testFilter = parsed.searchParams.get('test_id')?.replace('eq.', '');
      if (method === 'POST') {
        const rows = JSON.parse(options.body);
        for (const r of rows) invitesDb.set(r.token, {used: false, ...r});
        return Response.json(rows);
      }
      if (method === 'PATCH') {
        const inv = invitesDb.get(tokFilter);
        if (!inv || (usedFilter === 'false' && inv.used)) return Response.json([]);
        Object.assign(inv, JSON.parse(options.body));
        return Response.json([inv]);
      }
      if (method === 'GET') {
        if (tokFilter) {
          const inv = invitesDb.get(tokFilter);
          return Response.json(inv ? [inv] : []);
        }
        if (testFilter) {
          return Response.json([...invitesDb.values()].filter(i => i.test_id === testFilter));
        }
      }
    }
    return new Response('Unhandled mock: ' + u, {status: 500});
  });

  const callApi = async ({method = 'POST', url = '/api/viewer-tests', auth, body}) => {
    let statusCode, payload;
    await handleViewerTests({
      method,
      url,
      headers: {
        host: 'creator-studio-pi-three.vercel.app',
        origin: 'https://creator-studio-pi-three.vercel.app',
        ...(auth ? {authorization: `Vault ${auth}`} : {}),
      },
      body,
    }, {
      writeHead(s) { statusCode = s; },
      end(b) { payload = JSON.parse(b); },
    });
    return {statusCode, payload};
  };

  // 1. Create test
  const created = await callApi({
    auth: owner1Token,
    body: {subAction: 'create', title: 'Hook Test', creatorApprovedShare: true},
  });
  assert.equal(created.statusCode, 200);

  // 2. Reject mintInvites before clips are uploaded to storage
  const noUploads = await callApi({
    auth: owner1Token,
    body: {subAction: 'mintInvites', testId: '7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001', count: 2},
  });
  assert.equal(noUploads.statusCode, 409);

  // Simulate both clips uploaded
  storageObjects.add('cutline-viewer-tests/11111111-1111-4111-8111-111111111111/7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001/a.mp4');
  storageObjects.add('cutline-viewer-tests/11111111-1111-4111-8111-111111111111/7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001/b.mp4');

  // 3. Cross-account access denial on mintInvites, results, revoke
  const crossMint = await callApi({auth: owner2Token, body: {subAction: 'mintInvites', testId: '7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001', count: 2}});
  assert.equal(crossMint.statusCode, 404);
  const crossResults = await callApi({auth: owner2Token, body: {subAction: 'results', testId: '7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001'}});
  assert.equal(crossResults.statusCode, 404);
  const crossRevoke = await callApi({auth: owner2Token, body: {subAction: 'revoke', testId: '7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001'}});
  assert.equal(crossRevoke.statusCode, 404);

  // 4. Mint invites succeeds cleanly once uploads exist
  const minted = await callApi({
    auth: owner1Token,
    body: {subAction: 'mintInvites', testId: '7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001', count: 2},
  });
  assert.equal(minted.statusCode, 200);
  const inviteToken = minted.payload.invites[0].token;

  // 5. Submit feedback & block duplicate vote
  const firstVote = await callApi({
    body: {subAction: 'submitVote', token: inviteToken, watchedSeconds: 4.5, intervals: [[0, 4.5]], held3s: true, completed: false},
  });
  assert.equal(firstVote.statusCode, 200);
  const dupVote = await callApi({
    body: {subAction: 'submitVote', token: inviteToken, watchedSeconds: 4.5, intervals: [[0, 4.5]], held3s: true, completed: false},
  });
  assert.equal(dupVote.statusCode, 409);

  // 6. Expired invite is rejected with 410
  const secondToken = minted.payload.invites[1].token;
  testsDb.get('7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001').expires_at = new Date(Date.now() - 60_000).toISOString();
  const expiredGet = await callApi({method: 'GET', url: `/api/viewer-tests?token=${encodeURIComponent(secondToken)}`});
  assert.equal(expiredGet.statusCode, 410);

  // 7. Failed storage deletion surfaces 502 retryDelete instead of silent success
  failStorageDelete = true;
  const failedDel = await callApi({auth: owner1Token, body: {subAction: 'revoke', testId: '7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001'}});
  assert.equal(failedDel.statusCode, 502);
  assert.equal(failedDel.payload.retryDelete, true);

  // 8. Retrying deletion cleanly removes clips and returns 200
  failStorageDelete = false;
  const cleanDel = await callApi({auth: owner1Token, body: {subAction: 'revoke', testId: '7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001'}});
  assert.equal(cleanDel.statusCode, 200);
  assert.equal(cleanDel.payload.clipsDeleted, true);
});
