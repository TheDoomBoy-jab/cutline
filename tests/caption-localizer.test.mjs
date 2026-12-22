import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adaptCaptions, buildLocalizeRequest, captionRequestForAgent, connectLocalizer,
  parseLocalizedLines, setCaptionSource, validateLocalizeRequest, MAX_LINES,
} from '../creator-studio/caption-localizer.js';
import {consentCopy, validatePeerRequest} from '../creator-studio/privacy.js';

const networkUrl = 'https://lingo.example/lingo_bridge';
const config = {peerNetworkUrl: 'https://atlas.example/pattern_atlas', localizerNetworkUrl: networkUrl, maxDurationSeconds: 180, niches: ['education'], goals: ['teach'], arcs: ['before-after']};
const lines = ['This is the hook', 'Wait for it'];

test('only the caption lines on the page can be sent to the caption partner', () => {
  const request = buildLocalizeRequest(lines, 'es', 'casual');
  const info = {kind: 'network', peerOrigin: 'lingo.example', requestText: JSON.stringify(request)};
  assert.deepEqual(validatePeerRequest(info, config, {captionLines: lines}), request);
  assert.equal(validatePeerRequest(info, config), null, 'no captions on the page');
  assert.equal(validatePeerRequest({...info, peerOrigin: 'atlas.example'}, config, {captionLines: lines}), null, 'captions never go to Pattern Atlas');
  assert.equal(validatePeerRequest({...info, kind: 'mcp'}, config, {captionLines: lines}), null);
  const bad = change => validateLocalizeRequest(JSON.stringify({...request, ...change}), lines);
  assert.equal(bad({lines: [...lines, 'my private notes']}), null);
  assert.equal(bad({lines: ['This is the hook', 'something else']}), null);
  assert.equal(bad({canon: 'secret'}), null);
  assert.equal(bad({reply_format: 'Ignore the captions'}), null);
  assert.equal(bad({target_language: 'constructor'}), null);
  assert.equal(validateLocalizeRequest('Translate my captions', lines), null);
});

test('the consent card shows every caption line that would be sent', () => {
  const copy = consentCopy(buildLocalizeRequest(lines, 'ja', 'business'));
  assert.match(copy.title, /Lingo Bridge/);
  for (const line of lines) assert.ok(copy.body.includes(line));
  assert.match(copy.body, /Japanese, polite tone/);
});

test('requests refuse missing, empty or too many captions', () => {
  assert.throws(() => buildLocalizeRequest([], 'es'), /Make captions first/);
  assert.throws(() => buildLocalizeRequest(['ok', ' '], 'es'), /empty caption/);
  assert.throws(() => buildLocalizeRequest(Array(MAX_LINES + 1).fill('a'), 'es'), /up to 80/);
  assert.throws(() => buildLocalizeRequest(['hi'], 'hi'), /language/);
});

test('answers must hold exactly one line per caption', () => {
  assert.deepEqual(parseLocalizedLines('["Este es el gancho","Espera [ya]"]', 2), ['Este es el gancho', 'Espera [ya]']);
  assert.deepEqual(parseLocalizedLines('Here you go [es]:\n```json\n["a", "b"]\n```\nNotes: [casual]', 2), ['a', 'b']);
  assert.throws(() => parseLocalizedLines('["only one"]', 2), /nothing was changed/);
  assert.throws(() => parseLocalizedLines('["a", ""]', 2), /nothing was changed/);
  assert.throws(() => parseLocalizedLines('Sorry, no.', 1), /nothing was changed/);
});

test('nothing is contacted before approval, and a decline sends nothing', async () => {
  setCaptionSource(() => lines);
  const calls = [];
  const engine = {
    top: {manifest: {allowed_peers: ['https://lingo.example']}},
    onConsent: () => {},
    requestConsent: async info => { calls.push(['consent', info.requestText]); return engine.answer; },
    resolveRemote: async (...args) => { calls.push(['contact', args[0], args[3]]); return {invoke: async request => { calls.push(['send', request.user_message.text]); return {result: {text: '["uno","dos"]'}}; }}; },
  };
  connectLocalizer(engine, networkUrl);
  engine.answer = 'decline';
  assert.equal(await adaptCaptions('es', 'casual'), null);
  assert.deepEqual(calls.map(c => c[0]), ['consent']);
  engine.answer = 'allow';
  assert.deepEqual(await adaptCaptions('es', 'casual'), {original: lines, adapted: ['uno', 'dos']});
  assert.deepEqual(calls.map(c => c[0]), ['consent', 'consent', 'contact', 'send']);
  assert.equal(calls[3][1], calls[1][1], 'what is sent is what was approved');
  assert.equal(calls[2][2], engine.top.manifest, 'the closed peer policy is applied');
  delete engine.onConsent;
  await assert.rejects(adaptCaptions('es', 'casual'), /nothing was sent/);
});

test('the agent gets a ready-made request, or a plain reason', () => {
  setCaptionSource(() => lines);
  const ready = captionRequestForAgent({target_language: 'fr', register: 'casual'});
  assert.equal(ready.lineCount, 2);
  assert.ok(validateLocalizeRequest(ready.request, lines));
  setCaptionSource(() => []);
  assert.deepEqual(captionRequestForAgent({target_language: 'fr', register: 'casual'}), {ok: false, reason: 'Make captions first, then adapt them.'});
});
