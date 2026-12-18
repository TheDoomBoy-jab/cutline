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

test('vault chat proxy caps max_tokens and refuses with plain text once the daily allowance is used', async (t) => {
  const prev = {...process.env};
  process.env.GEMINI_API_KEY = 'test-gemini-key';
  process.env.CUTLINE_AI_PER_MINUTE = '2';
  const bodies = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    bodies.push(JSON.parse(options.body));
    return new Response('data: {"choices":[{"delta":{"content":"ok"}}]}\n\ndata: [DONE]\n\n', {status: 200, headers: {'Content-Type': 'text/event-stream'}});
  });
  const call = async () => {
    const res = makeRes();
    let headers;
    res.writeHead = (status, h) => { res.status = status; headers = h; };
    await handler({
      method: 'POST',
      url: '/api/vault?action=chat',
      headers: {host: 'creator-studio-pi-three.vercel.app', origin: 'https://creator-studio-pi-three.vercel.app', 'x-vercel-forwarded-for': '203.0.113.77'},
      body: {messages: [{role: 'user', content: 'hi'}], stream: true, max_tokens: 999999, model: 'some-expensive-model'},
    }, res);
    return {status: res.status, headers, text: res.result().text};
  };
  try {
    assert.equal((await call()).status, 200);
    assert.equal((await call()).status, 200);
    const refused = await call();
    assert.equal(refused.status, 429);
    assert.match(refused.headers['Content-Type'], /^text\/plain/);
    assert.match(refused.text, /own key/);
    assert.equal(bodies.length, 2);
    assert.equal(bodies[0].max_tokens, 8192);
    assert.equal(bodies[0].model, 'gemini-3.5-flash-lite');
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in prev)) delete process.env[k];
    Object.assign(process.env, prev);
  }
});

test('server captions never accept a visitor key', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const res = makeRes();
    await handler({
      method: 'POST',
      url: '/api/vault?action=transcribe',
      headers: {host: 'creator-studio-pi-three.vercel.app', origin: 'https://creator-studio-pi-three.vercel.app'},
      body: {audioBase64: 'AAAA', apiKey: 'visitor-key-123'},
    }, res);
    assert.equal(res.result().statusCode, 503);
  } finally {
    if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
  }
});
