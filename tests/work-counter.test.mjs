import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {countFinished} from '../creator-studio/work-counter.js';
import {createWorkCounter} from '../creator-studio/api/_lib/work-counter.js';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

function browser({hostname = 'creator-studio-pi-three.vercel.app', webdriver = false, ok = true, stored = {}} = {}) {
  const store = new Map(Object.entries(stored)), sent = [];
  return {store, sent, deps: {
    location: {hostname}, navigator: {webdriver}, seen: new Set(),
    storage: {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v)},
    request: async (url, options) => { sent.push({url, body: JSON.parse(options.body)}); return {ok}; },
  }};
}
const clip = {name: 'my private reel.mp4', size: 10, lastModified: 1};

test('a finished video sends its kind, seconds and first flag, never the file name', async () => {
  const b = browser();
  assert.equal(await countFinished('export', {files: [clip], secondsTrimmed: 6.04}, b.deps), true);
  assert.deepEqual(b.sent, [{url: '/api/finished', body: {event: 'export', seconds: 6, first: true}}]);
  await countFinished('export', {files: [clip], secondsTrimmed: 6}, b.deps);
  assert.equal(b.sent.length, 1, 'the same source is counted once');
  await countFinished('export', {files: [{...clip, size: 11}]}, b.deps);
  assert.deepEqual(b.sent[1].body, {event: 'export', seconds: 0, first: false});
});

test('the bundled sample is counted apart from real videos', async () => {
  const b = browser();
  const app = await read('creator-studio/app.js');
  const name = app.match(/SAMPLE_REEL=\{url:[^}]*?name:'([^']+)'/)[1];
  await countFinished('export', {files: [{...clip, name}]}, b.deps);
  assert.equal(b.sent[0].body.event, 'sample_export');
});

test('local copies, automated and opted-out browsers are not counted', async () => {
  for (const options of [{hostname: 'localhost'}, {webdriver: true}, {stored: {'va-disable': '1'}}]) {
    const b = browser(options);
    assert.equal(await countFinished('merge', {files: [clip]}, b.deps), false);
    assert.equal(b.sent.length, 0);
  }
});

test('a refused count can be tried again and does not use up the first flag', async () => {
  const b = browser({ok: false});
  await countFinished('merge', {files: [clip]}, b.deps);
  await countFinished('merge', {files: [clip]}, b.deps);
  assert.deepEqual(b.sent.map(s => s.body.first), [true, true]);
});

const env = {
  VERCEL_ENV: 'production', CUTLINE_SUPABASE_URL: 'https://example.supabase.co',
  CUTLINE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', CUTLINE_VAULT_KEY: Buffer.alloc(32, 1).toString('base64url'),
};
function server(options = {}) {
  const calls = [];
  const handle = createWorkCounter({env, request: async (url, o) => { calls.push({url, body: JSON.parse(o.body)}); return {ok: true}; }, ...options});
  const post = async (body, headers = {}) => {
    let status;
    await handle({method: 'POST', body, headers: {host: 'cutline.test', origin: 'https://cutline.test', 'x-real-ip': '1.2.3.4', ...headers}},
      {writeHead: s => { status = s; }, setHeader() {}, end() {}, set statusCode(s) { status = s; }});
    return status;
  };
  return {calls, post};
}
const good = {event: 'export', seconds: 4.2, first: true};

test('the server stores only the event, seconds and first flag', async () => {
  const s = server();
  assert.equal(await s.post({...good, seconds: 99999, name: 'secret.mp4'}), 200);
  assert.deepEqual(s.calls, [{url: 'https://example.supabase.co/rest/v1/rpc/cutline_count_finished', body: {p_event: 'export', p_seconds: 3600, p_first: true}}]);
});

test('the server refuses bad, cross-site, preview and flooding counts', async () => {
  const s = server();
  assert.equal(await s.post({...good, event: 'anything'}), 400);
  assert.equal(await s.post({...good, seconds: -1}), 400);
  assert.equal(await s.post(null), 400);
  assert.equal(await s.post(good, {origin: 'https://evil.test'}), 403);
  assert.equal(await server({env: {...env, VERCEL_ENV: 'preview'}}).post(good), 503);
  assert.equal(s.calls.length, 0);
  for (let i = 0; i < 60; i++) assert.equal(await s.post(good), 200);
  assert.equal(await s.post(good), 429);
  assert.equal(await s.post(good, {'x-real-ip': '5.6.7.8'}), 200);
});

test('the route is wired and the table is closed to visitors', async () => {
  const {rewrites} = JSON.parse(await read('creator-studio/vercel.json'));
  assert.equal(rewrites.find(r => r.source === '/api/finished')?.destination, '/api/vault?action=finished');
  assert.match(await read('creator-studio/api/vault.js'), /action === 'finished'\) return handleFinished/);
  const sql = await read('supabase/migrations/202612230001_cutline_finished_work.sql');
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.cutline_finished_work from anon, authenticated/);
});
