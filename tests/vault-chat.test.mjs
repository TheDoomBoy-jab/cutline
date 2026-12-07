import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../creator-studio/api/vault.js';

function makeRes() {
  const chunks = [];
  let statusCode;
  return {
    writeHead(status) { statusCode = status; },
    write(chunk) { chunks.push(typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8')); },
    end(payload) {
      if (payload) chunks.push(typeof payload === 'string' ? payload : Buffer.from(payload).toString('utf8'));
    },
    result() { return {statusCode, text: chunks.join('')}; },
  };
}

test('vault chat proxy rejects cross-origin POST and missing GEMINI_API_KEY', async () => {
  const cross = makeRes();
  await handler({
    method: 'POST',
    url: '/api/vault?action=chat',
    headers: {host: 'creator-studio-pi-three.vercel.app', origin: 'https://evil.example'},
    body: {messages: [{role: 'user', content: 'hi'}]},
  }, cross);
  assert.equal(cross.result().statusCode, 403);

  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const missing = makeRes();
    await handler({
      method: 'POST',
      url: '/api/vault?action=chat',
      headers: {host: 'creator-studio-pi-three.vercel.app', origin: 'https://creator-studio-pi-three.vercel.app'},
      body: {messages: [{role: 'user', content: 'hi'}]},
    }, missing);
    assert.equal(missing.result().statusCode, 503);
    assert.match(missing.result().text, /GEMINI_API_KEY/);
  } finally {
    if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
  }
});

test('vault chat proxy forwards same-origin chat to Gemini OpenAI-compatible endpoint', async (t) => {
  const prev = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-gemini-key';
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer test-gemini-key');
    const parsed = JSON.parse(options.body);
    assert.equal(parsed.model, 'gemini-3.5-flash-lite');
    assert.equal(parsed.messages[0].content, 'Review my opening');
    return new Response(JSON.stringify({choices: [{message: {role: 'assistant', content: 'Trim 0.5s'}}]}), {
      status: 200,
      headers: {'Content-Type': 'application/json'},
    });
  });

  try {
    const res = makeRes();
    await handler({
      method: 'POST',
      url: '/api/vault?action=chat',
      headers: {host: 'creator-studio-pi-three.vercel.app', origin: 'https://creator-studio-pi-three.vercel.app'},
      body: {messages: [{role: 'user', content: 'Review my opening'}]},
    }, res);
    assert.equal(res.result().statusCode, 200);
    assert.match(res.result().text, /Trim 0\.5s/);
  } finally {
    if (prev === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prev;
  }
});
