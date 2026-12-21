// Regression tests for the December 21 audit.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {exportFilter, mergeFoundCuts, previewFraming, vertical916Target} from '../creator-studio/cut-plan.js';
import {planSmartMerge} from '../creator-studio/take-plan.js';
import {timedFetch} from '../creator-studio/smart-merge.js';
import {analyzeFrames} from '../creator-studio/analyzer.js';
import handler from '../creator-studio/api/vault.js';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const say = (text, start, gap = 0.05) => text.split(' ').map((word, i) => {
  const at = start + i * (0.2 + gap);
  return {text: word, start: +at.toFixed(3), end: +(at + 0.2).toFixed(3)};
});
const stutters = words => planSmartMerge([{id: 'a', name: 'a.mp4', duration: 10, words}])
  .clips[0].cuts.filter(c => c.kind === 'stutter' || c.kind === 'false-start');

test('overlays use the frame a landscape export is cropped to', async () => {
  const size = {width: 1920, height: 1080};
  const frame = vertical916Target(size);
  assert.deepEqual(frame, {width: 606, height: 1080});
  assert.ok(exportFilter([{start: 0, end: 1}], 1, [], size).includes(`scale=${frame.width}:${frame.height}`));
  const editor = await read('creator-studio/editor.js');
  assert.match(editor, /const \{width: exportWidth, height: exportHeight\} = reelFrame\(\)/);
});

test('the zoom preview shows the window the export crops', () => {
  assert.deepEqual(previewFraming({}), {objectPosition: '50% 50%', transform: ''});
  for (const [zoom, panX, panY] of [[1.25, 0.2, -0.1], [1.45, -0.25, 0.25], [1.1, 0.6, 0]]) {
    const filter = exportFilter([{start: 0, end: 1}], 1, [{start: -9, end: 9, zoom, panX, panY, easeSeconds: 0.1}], {width: 1080, height: 1920});
    const [, cx, cy] = filter.match(/\(iw-ow\)\*([\d.]+):\(ih-oh\)\*([\d.]+)/).map(Number);
    const {transform} = previewFraming({zoom, panX, panY});
    const [, tx, ty] = transform.match(/translate\((-?[\d.]+)%, (-?[\d.]+)%\)/).map(Number);
    // Left edge of the visible window, as a fraction of the frame.
    assert.ok(Math.abs((0.5 - 1 / (2 * zoom) - tx / 100) - (1 - 1 / zoom) * cx) < 1e-3);
    assert.ok(Math.abs((0.5 - 1 / (2 * zoom) - ty / 100) - (1 - 1 / zoom) * cy) < 1e-3);
  }
});

test('looking for slow parts again keeps the creator\'s own cuts', () => {
  const manual = {start: 4, end: 5, enabled: false, manual: true};
  const chosen = {start: 1, end: 2, enabled: true, reason: 'Quiet pause'};
  const story = {start: 6, end: 7, enabled: false, storyFix: 'hook'};
  const stale = {start: 8, end: 9, enabled: false, reason: 'Quiet pause'};
  const found = [{start: 1.1, end: 2, enabled: false}, {start: 2.5, end: 3.5, enabled: false}];
  assert.deepEqual(mergeFoundCuts([manual, chosen, story, stale], found), [chosen, found[1], manual, story]);
});

test('batch export waits for the saved edit before encoding', async () => {
  assert.match(await read('creator-studio/app.js'), /await editor\.restoreDraft\(\);\s+const bytes=await editor\.encodePack/);
});

test('smart merge keeps words doubled on purpose and cuts real stumbles', () => {
  for (const line of ['it is very very good', 'they had had enough', 'no no no no wait', 'really really nice day'])
    assert.deepEqual(stutters(say(line, 0.2)), [], line);
  assert.equal(stutters(say('so I I love this', 0.2)).length, 1);
  assert.equal(stutters([...say('this is good', 0.2), ...say('good for you', 1.35)]).length, 1);
});

test('a smart merge request ends on cancel or when the service never answers', async () => {
  const never = (_, {signal}) => new Promise((resolve, reject) => {
    const fail = () => reject(signal.reason);
    signal.aborted ? fail() : signal.addEventListener('abort', fail, {once: true});
  });
  const keepAlive = setTimeout(() => {}, 5000);
  await assert.rejects(timedFetch(new AbortController().signal, 20, never)('/x'), /too long/);
  const run = new AbortController();
  const waiting = timedFetch(run.signal, 5000, never)('/x');
  run.abort(Error('Stopped.'));
  await assert.rejects(waiting, /Stopped/);
  await assert.rejects(timedFetch(run.signal, 5000, never)('/x'), /Stopped/);
  clearTimeout(keepAlive);
});

test('the first frame is read only after a real seek', async t => {
  const video = new EventTarget();
  let at = 0, painted = false;
  Object.defineProperty(video, 'currentTime', {get: () => at, set(value) {
    // Browsers skip the decode when asked for the position they already report.
    if (value !== at) painted = true;
    at = value;
    queueMicrotask(() => video.dispatchEvent(new Event('seeked')));
  }});
  Object.assign(video, {readyState: 4, duration: 1});
  globalThis.document = {createElement: () => ({getContext: () => ({
    drawImage() {}, getImageData: () => ({data: new Uint8ClampedArray(48 * 48 * 4).fill(painted ? 200 : 0)}),
  })})};
  t.after(() => { delete globalThis.document; });
  assert.deepEqual((await analyzeFrames(video, 1)).cuts, []);
});

test('a chat answer that breaks off closes the connection without a second reply', async t => {
  const previous = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-key';
  t.after(() => { previous === undefined ? delete process.env.GEMINI_API_KEY : process.env.GEMINI_API_KEY = previous; });
  t.mock.method(globalThis, 'fetch', async () => new Response(new ReadableStream({
    start(controller) { controller.enqueue(new TextEncoder().encode('data: hi\n\n')); },
    pull(controller) { controller.error(Error('dropped')); },
  }), {status: 200, headers: {'Content-Type': 'text/event-stream'}}));
  let heads = 0, destroyed = false;
  await handler({method: 'POST', url: '/api/vault?action=chat',
    headers: {host: 'creator-studio-pi-three.vercel.app', origin: 'https://creator-studio-pi-three.vercel.app'},
    body: {stream: true, messages: [{role: 'user', content: 'hi'}]},
  }, {
    writeHead() { if (++heads > 1) throw Error('ERR_HTTP_HEADERS_SENT'); },
    write() {}, end() {}, destroy() { destroyed = true; },
  });
  assert.equal(heads, 1);
  assert.ok(destroyed);
});

test('Pattern Atlas sends security headers and keeps its bridge embeddable', async () => {
  const {headers} = JSON.parse(await read('pattern-atlas/vercel.json'));
  const all = Object.fromEntries(headers.find(h => h.source === '/(.*)').headers.map(h => [h.key, h.value]));
  assert.match(all['Content-Security-Policy'], /default-src 'self'/);
  assert.doesNotMatch(all['Content-Security-Policy'].match(/script-src[^;]*/)[0], /unsafe-inline/);
  assert.equal(all['X-Content-Type-Options'], 'nosniff');
  assert.ok(!('X-Frame-Options' in all));
  assert.equal(headers.find(h => h.headers.some(x => x.key === 'X-Frame-Options')).source, '/((?!bridge/).*)');
  assert.doesNotMatch(await read('pattern-atlas/index.html'), /<script(?![^>]*\bsrc=)/);
});
