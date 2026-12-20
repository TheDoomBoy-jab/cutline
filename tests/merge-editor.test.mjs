import test from 'node:test';
import assert from 'node:assert/strict';
import {checkEditorReply, editorPayload, runEditorPass, editorPrompt} from '../creator-studio/merge-editor.js';
import {planSmartMerge} from '../creator-studio/take-plan.js';

function say(lines) {
  const words = [];
  for (const [at, text] of lines) { let t = at; for (const w of text.split(' ')) { words.push({text: w, start: t, end: t + 0.3}); t += 0.35; } }
  return words;
}
const clips = [
  {id: 'a', name: 'IMG_1.mov', duration: 10, words: say([[0, 'hi I am Ria and this is my routine'], [5, 'hold on is it recording']])},
  {id: 'b', name: 'IMG_2.mov', duration: 10, words: say([[0, 'hi I am Ria and this is my morning routine'], [5, 'first I use a cleanser']])},
];

test('checkEditorReply keeps valid whole-line removals only', () => {
  const d = checkEditorReply({remove: [
    {i: 0, kind: 'repeat', keep: 2, why: 'earlier take'},
    {i: 1, kind: 'out-of-place', why: 'talking to the crew'},
    {i: 3, kind: 'repeat', why: 'no keep given'},          // dropped: no take kept
    {i: 9, kind: 'repeat', keep: 0},                       // out of range
    {i: 2, kind: 'trim-words', why: 'not allowed'},        // unknown kind
  ]}, 4);
  assert.deepEqual(d.map(x => x.i), [0, 1]);
  assert.match(d[0].why, /^Repeated line: earlier take\.$/);
});

test('a repeat whose kept take is also removed is ignored', () => {
  const d = checkEditorReply({remove: [{i: 0, kind: 'repeat', keep: 1}, {i: 1, kind: 'out-of-place'}]}, 5);
  assert.deepEqual(d.map(x => x.i), [1]);
});

test('a reply that removes most lines is not trusted', () => {
  assert.equal(checkEditorReply({remove: [0, 1, 2].map(i => ({i, kind: 'out-of-place'}))}, 4), null);
  assert.equal(checkEditorReply({nope: true}, 4), null);
});

test('payload sends words and labels only, numbered in clip order', () => {
  const plan = planSmartMerge(clips, {keepOrder: true});
  const payload = editorPayload(plan);
  assert.deepEqual(payload.lines.map(l => [l.i, l.clip]), [[0, 1], [1, 1], [2, 2], [3, 2]]);
  assert.ok(payload.lines.every(l => typeof l.text === 'string' && !('words' in l) && !('samples' in l)));
  assert.match(editorPrompt(), /WHOLE lines/);
});

test('runEditorPass uses the chat endpoint and falls back on errors', async () => {
  const plan = planSmartMerge(clips, {keepOrder: true});
  let sent = null;
  const ok = async (url, init) => { sent = {url, body: JSON.parse(init.body)};
    return {ok: true, status: 200, json: async () => ({choices: [{message: {content: '```json\n{"remove":[{"i":0,"kind":"repeat","keep":2,"why":"shorter take"},{"i":1,"kind":"out-of-place","why":"asks if the camera is recording"}]}\n```'}}]})}; };
  const result = await runEditorPass(plan, {fetchImpl: ok});
  assert.equal(sent.url, '/api/vault?action=chat');
  assert.equal(sent.body.messages.length, 2);
  assert.deepEqual(result.decisions.map(d => d.i), [0, 1]);
  const edited = planSmartMerge(clips, {keepOrder: true, editor: result.decisions});
  assert.deepEqual(edited.clips.flatMap(c => c.lines.map(l => l.kept)), [false, false, true, true]);

  assert.equal((await runEditorPass(plan, {fetchImpl: async () => ({ok: false, status: 429})})).reason, 'limit');
  assert.equal((await runEditorPass(plan, {fetchImpl: async () => { throw Error('down'); }})).decisions, null);
  assert.equal((await runEditorPass(plan, {fetchImpl: async () => ({ok: true, status: 200, json: async () => ({choices: [{message: {content: 'sorry'}}]})})})).reason, 'unclear-reply');
});
