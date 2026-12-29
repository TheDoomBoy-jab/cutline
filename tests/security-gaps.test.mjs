import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createQuota} from '../creator-studio/api/_lib/ai-quota.js';
import {createRelayLimit} from '../creator-studio/api/_lib/relay-limit.js';
import {handleDriveFileRequest} from '../creator-studio/api/drive-file.js';
import {downloadVideo} from '../creator-studio/merge-sources.js';
import handleViewerTests, {clipPath} from '../creator-studio/api/_lib/viewer-tests.js';
import {scanCodeForSecurityIssues} from '../scripts/verify.mjs';

const root = path.resolve(import.meta.dirname, '..');
const relayReq = (ip = '1.1.1.1', query = 'id=1abcdefghij123456') => new Request('https://example.com/api/drive-file?' + query, {
  headers: {'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'cors', 'x-vercel-forwarded-for': ip},
});
const video = (size, announce = true) => async () => new Response(new Uint8Array(size), {
  headers: {'content-type': 'video/mp4', ...(announce ? {'content-length': String(size)} : {})},
});

test('requests sent at the same moment cannot dodge the per-minute AI limit', async () => {
  let verdict = 'ok';
  const quota = createQuota({
    env: {CUTLINE_AI_PER_MINUTE: '3', CUTLINE_SUPABASE_URL: 'https://abc.supabase.co', CUTLINE_SUPABASE_SERVICE_ROLE_KEY: 'k'},
    now: () => Date.UTC(2026, 11, 22),
    request: async () => { await new Promise(r => setTimeout(r, 5)); return Response.json(verdict); },
  });
  const req = ip => ({headers: {'x-vercel-forwarded-for': ip}});
  const results = await Promise.all(Array.from({length: 20}, () => quota.take(req('1.1.1.1'))));
  assert.equal(results.filter(r => r.ok).length, 3);
  assert.ok(results.filter(r => !r.ok).every(r => r.reason === 'burst'));

  // A call refused for another reason gives its burst slot back.
  verdict = 'client';
  for (let i = 0; i < 5; i++) assert.equal((await quota.take(req('2.2.2.2'))).reason, 'visitor');
});

test('the download relay limits files per visitor and recovers after the window', async () => {
  let time = Date.UTC(2026, 11, 22);
  const limit = createRelayLimit({env: {CUTLINE_RELAY_FILES_PER_10_MIN: '2'}, now: () => time});
  let fetched = 0;
  const get = (ip, query) => handleDriveFileRequest(relayReq(ip, query), async () => { fetched++; return video(4)(); }, limit);
  assert.equal((await get('1.1.1.1')).status, 200);
  assert.equal((await get('1.1.1.1')).status, 200);
  const refused = await get('1.1.1.1');
  assert.equal(refused.status, 429);
  assert.ok(Number(refused.headers.get('retry-after')) > 0);
  assert.equal((await get('1.1.1.1', 'jamendo=123')).status, 429, 'music uses the same allowance');
  assert.equal(fetched, 2, 'a refused request fetches nothing');
  assert.equal((await get('2.2.2.2')).status, 200, 'other visitors are unaffected');
  time += 10 * 60_000;
  assert.equal((await get('1.1.1.1')).status, 200);
});

test('the download relay caps daily bytes per visitor and overall, with or without a size', async () => {
  let time = Date.UTC(2026, 11, 22);
  const limit = createRelayLimit({env: {CUTLINE_RELAY_DAILY_GB_PER_VISITOR: '2', CUTLINE_RELAY_DAILY_GB_GLOBAL: '3'}, now: () => time});
  const big = async () => new Response('x', {headers: {'content-type': 'video/mp4', 'content-length': '1400000000'}});
  const get = (ip, impl = big) => handleDriveFileRequest(relayReq(ip), impl, limit);
  assert.equal((await get('1.1.1.1')).status, 200);
  assert.match((await (await get('1.1.1.1')).json()).error, /today’s limit/);
  assert.equal((await get('2.2.2.2')).status, 200);
  assert.match((await (await get('3.3.3.3')).json()).error, /limit for today/);

  // No announced size: counted while streaming, and stopped when the allowance runs out.
  limit.addBytes(relayReq('4.4.4.4'), 3e9 - 2.8e9 - 10);
  const small = await get('4.4.4.4', video(8, false));
  assert.equal((await small.arrayBuffer()).byteLength, 8);
  const stopped = await get('4.4.4.4', video(8, false));
  await assert.rejects(stopped.arrayBuffer());
  time += 86_400_000;
  assert.equal((await get('1.1.1.1')).status, 200);
});

test('the merger shows the relay limit message', async () => {
  await assert.rejects(
    downloadVideo('./api/drive-file?id=x', 'a.mp4', {fetchImpl: async () => Response.json({error: 'Wait a few minutes.'}, {status: 429})}),
    error => error.limited === true && error.message === 'Wait a few minutes.',
  );
});

test('viewer tests rebuild clip paths and ignore the ones saved in the database', async t => {
  const owner = '11111111-1111-4111-8111-111111111111';
  const testId = '7c0e1a52-3b1d-4c55-9a51-0f6f2f1f0001';
  assert.equal(clipPath(owner, testId, 'B'), `${owner}/${testId}/b.mp4`);
  assert.equal(clipPath('../../x', testId, 'A'), null);
  assert.equal(clipPath(owner, `${testId}/../..`, 'A'), null);

  const env = {
    CUTLINE_SUPABASE_URL: 'https://example.supabase.co', CUTLINE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
    CUTLINE_VAULT_KEY: Buffer.alloc(32, 7).toString('base64url'), CUTLINE_SUPABASE_SERVICE_ROLE_KEY: 'service',
  };
  const previous = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  Object.assign(process.env, env);
  t.after(() => { for (const [k, v] of Object.entries(previous)) v === undefined ? delete process.env[k] : process.env[k] = v; });

  const row = {id: testId, owner, title: 'T', revoked: false, expires_at: new Date(Date.now() + 1e6).toISOString(),
    clip_a_path: '../../../../rest/v1/secrets', clip_b_path: '../../../../rest/v1/secrets'};
  const storage = [];
  t.mock.method(globalThis, 'fetch', async (url, {method = 'GET'} = {}) => {
    const u = String(url);
    if (u.endsWith('/auth/v1/user')) return Response.json({id: owner, factors: []});
    if (u.includes('/cutline_viewer_invites')) return Response.json(method === 'GET' ? [{token: 't', test_id: testId, variant: 'A', used: false}] : []);
    if (u.includes('/rest/v1/cutline_viewer_tests')) return Response.json([row]);
    storage.push(`${method} ${new URL(u).pathname}`);
    return Response.json({signedURL: '/object/sign/ok'});
  });
  const call = async (method, url, body) => {
    let status;
    const auth = `h.${Buffer.from(JSON.stringify({sub: owner, role: 'authenticated'})).toString('base64url')}.s`;
    await handleViewerTests({method, url, body, headers: {host: 'cutline.test', origin: 'https://cutline.test', authorization: `Vault ${auth}`}},
      {writeHead(s) { status = s; }, end() {}});
    return status;
  };
  assert.equal(await call('GET', '/api/viewer-tests?token=t'), 200);
  assert.equal(await call('POST', '/api/viewer-tests', {subAction: 'mintInvites', testId, count: 1}), 200);
  assert.equal(await call('POST', '/api/viewer-tests', {subAction: 'revoke', testId}), 200);
  assert.equal(storage.length, 5);
  for (const line of storage) assert.match(line, new RegExp(`/cutline-viewer-tests/${owner}/${testId}/[ab]\\.mp4$`));
});

test('scripts may only come from this site and exact, versioned files', () => {
  const {headers} = JSON.parse(fs.readFileSync(path.join(root, 'creator-studio/vercel.json'), 'utf8'));
  const csp = headers[0].headers.find(h => h.key === 'Content-Security-Policy').value;
  const allowed = /script-src([^;]*)/.exec(csp)[1].trim().split(/\s+/);
  const covers = url => allowed.some(s => s.startsWith('https:') && (s.endsWith('/') ? url.startsWith(s) : url === s));
  // Every outside module the workers import must be on the list.
  const word = fs.readFileSync(path.join(root, 'creator-studio/word-transcribe-worker.js'), 'utf8');
  const omni = fs.readFileSync(path.join(root, 'creator-studio/omni-worker.js'), 'utf8');
  const library = /https:\/\/cdn\.jsdelivr\.net[^']+/.exec(word)[0];
  const [runtime, eld] = omni.match(/https:\/\/cdn\.jsdelivr\.net[^']+/g);
  for (const url of [library, library.replace('transformers.min.js', 'ort-wasm-simd-threaded.jsep.mjs'),
    runtime + 'ort.wasm.min.mjs', runtime + 'ort-wasm-simd-threaded.mjs', eld]) assert.ok(covers(url), url);
  assert.ok(!covers('https://cdn.jsdelivr.net/npm/some-other-package@1.0.0/x.js'));

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cutline-csp-'));
  try {
    for (const site of ['creator-studio', 'pattern-atlas', 'brand-desk']) {
      fs.mkdirSync(path.join(tmp, site));
      const value = "default-src 'self'; object-src 'none'; script-src 'self' blob: https://cdn.jsdelivr.net https://unpkg.com/ https://cdn.jsdelivr.net/npm/a@1.2.3/x.js";
      fs.writeFileSync(path.join(tmp, site, 'vercel.json'), JSON.stringify({headers: [{headers: [
        {key: 'Content-Security-Policy', value}, {key: 'X-Content-Type-Options', value: 'nosniff'}]}]}));
    }
    assert.equal(scanCodeForSecurityIssues(tmp).issues.filter(i => /script-src allows/.test(i)).length, 6);
  } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
});

test('configure.mjs keeps each site’s headers and restores missing required ones', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cutline-configure-'));
  try {
    const files = ['configure.mjs', 'creator-studio/config.json', 'creator-studio/agent-manifest.json', 'creator-studio/cutline_studio.hocon',
      'creator-studio/vercel.json', 'pattern-atlas/agent-manifest.json', 'pattern-atlas/pattern_atlas.hocon', 'pattern-atlas/vercel.json',
      'brand-desk/agent-manifest.json', 'brand-desk/brand_desk.hocon', 'brand-desk/vercel.json'];
    for (const file of files) {
      fs.mkdirSync(path.dirname(path.join(tmp, file)), {recursive: true});
      fs.copyFileSync(path.join(root, file), path.join(tmp, file));
    }
    const load = (dir, site) => JSON.parse(fs.readFileSync(path.join(dir, site, 'vercel.json'), 'utf8'));
    execFileSync(process.execPath, ['configure.mjs'], {cwd: tmp});
    for (const site of ['creator-studio', 'pattern-atlas', 'brand-desk']) assert.deepEqual(load(tmp, site), load(root, site));

    fs.writeFileSync(path.join(tmp, 'pattern-atlas/vercel.json'), '{}');
    execFileSync(process.execPath, ['configure.mjs'], {cwd: tmp});
    assert.equal(load(tmp, 'pattern-atlas').headers.length, 3);
  } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
});
