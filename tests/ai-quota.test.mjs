import test from 'node:test';
import assert from 'node:assert/strict';
import {createQuota, clientAddress} from '../creator-studio/api/_lib/ai-quota.js';

const req = ip => ({headers: {'x-vercel-forwarded-for': ip}});
const env = {CUTLINE_AI_DAILY_PER_VISITOR: '3', CUTLINE_AI_DAILY_GLOBAL: '5', CUTLINE_AI_PER_MINUTE: '100', CUTLINE_AI_DAILY_PER_ACCOUNT: '4'};

test('per-visitor daily allowance, then the global cap', async () => {
  let time = Date.UTC(2026, 11, 18, 10);
  const q = createQuota({env, now: () => time});
  for (let i = 0; i < 3; i++) assert.equal((await q.take(req('1.1.1.1'))).ok, true);
  const over = await q.take(req('1.1.1.1'));
  assert.equal(over.reason, 'visitor');
  assert.ok(over.retryAfter > 0 && over.retryAfter <= 14 * 3600);
  assert.equal((await q.take(req('2.2.2.2'))).ok, true);
  assert.equal((await q.take(req('2.2.2.2'))).ok, true);
  assert.equal((await q.take(req('3.3.3.3'))).reason, 'global');
  time += 24 * 3600 * 1000; // next UTC day resets both
  assert.equal((await q.take(req('1.1.1.1'))).ok, true);
});

test('burst limit per minute and signed-in accounts', async () => {
  let time = Date.UTC(2026, 11, 18, 10);
  const q = createQuota({env: {...env, CUTLINE_AI_PER_MINUTE: '2', CUTLINE_AI_DAILY_GLOBAL: '100'}, now: () => time});
  assert.equal((await q.take(req('9.9.9.9'))).ok, true);
  assert.equal((await q.take(req('9.9.9.9'))).ok, true);
  assert.equal((await q.take(req('9.9.9.9'))).reason, 'burst');
  time += 61_000;
  assert.equal((await q.take(req('9.9.9.9'))).ok, true);
  for (let i = 0; i < 2; i++) { time += 61_000; assert.equal((await q.take(req('9.9.9.9'), {account: 'u1'})).ok, true); }
});

test('uses the Supabase counter when configured and falls back when it fails', async () => {
  const calls = [];
  let verdict = 'client';
  const q = createQuota({
    env: {...env, CUTLINE_SUPABASE_URL: 'https://abc.supabase.co', CUTLINE_SUPABASE_SERVICE_ROLE_KEY: 'service'},
    request: async (url, options) => {
      calls.push({url, body: JSON.parse(options.body)});
      if (verdict === 'down') return new Response('nope', {status: 404});
      return Response.json(verdict);
    },
  });
  assert.equal((await q.take(req('4.4.4.4'))).reason, 'visitor');
  assert.match(calls[0].url, /\/rest\/v1\/rpc\/cutline_ai_quota_take$/);
  assert.equal(calls[0].body.p_client_limit, 3);
  assert.doesNotMatch(calls[0].body.p_client, /4\.4\.4\.4/); // hashed, never the raw IP
  verdict = 'down';
  assert.equal((await q.take(req('4.4.4.4'))).ok, true); // memory fallback
});

test('clientAddress prefers the edge-set header', () => {
  assert.equal(clientAddress({headers: {'x-forwarded-for': '5.5.5.5, 6.6.6.6'}}), '5.5.5.5');
  assert.equal(clientAddress({headers: {'x-vercel-forwarded-for': '7.7.7.7', 'x-forwarded-for': '5.5.5.5'}}), '7.7.7.7');
});
