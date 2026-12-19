import test from 'node:test';
import assert from 'node:assert/strict';
import {applyCheckedFixes, reviewFlaggedWords, captionCheckPayload} from '../creator-studio/caption-check.js';

const words = [
  {text: 'things', start: 0, end: 0.4, check: 'confirmed', heard: 'things'},
  {text: 'taste', start: 0.45, end: 0.8, check: 'disputed', heard: 'tay'},
  {text: 'civil.', start: 0.85, end: 1.2, check: 'confirmed', heard: 'civil'},
  {text: 'great', start: 1.3, end: 1.6, check: 'disputed', heard: 'grit'},
];

test('only flagged words are sent with what the audio model heard', () => {
  const payload = captionCheckPayload(words);
  assert.deepEqual(payload.words[0], {i: 0, w: 'things'});
  assert.deepEqual(payload.words[1], {i: 1, w: 'taste', flagged: true, heard: 'tay'});
});

test('a fix is applied only when it is closer to what the audio model heard', () => {
  const result = applyCheckedFixes(words, {
    fixes: [
      {i: 1, text: 'stay', why: 'things stay civil'},
      {i: 3, text: 'amazing', why: 'sounds better'},
      {i: 0, text: 'thing', why: 'not flagged, must be ignored'},
    ],
    notes: [{i: 2, why: 'odd phrasing'}],
  });
  assert.equal(result.words[1].text, 'stay');
  assert.equal(result.words[1].check, 'fixed');
  assert.equal(result.words[1].fixedFrom, 'taste');
  assert.equal(result.words[3].text, 'great');
  assert.equal(result.words[3].suggestion, 'amazing');
  assert.equal(result.words[3].check, 'disputed');
  assert.equal(result.words[0].text, 'things');
  assert.equal(result.words[2].note, 'odd phrasing');
  assert.deepEqual(result.decisions.map(d => d.applied), [true, false]);
});

test('without the chat model the words come back unchanged and still flagged', async () => {
  const offline = await reviewFlaggedWords(words, {fetchImpl: null});
  assert.equal(offline.reviewedBy, 'audio-only');
  assert.equal(offline.summary.needsListen, 2);
  const failing = await reviewFlaggedWords(words, {fetchImpl: async () => ({ok: false})});
  assert.equal(failing.words[1].text, 'taste');
});

test('the chat reply is parsed and gated against the audio', async () => {
  let sent;
  const fetchImpl = async (url, init) => {
    sent = JSON.parse(init.body);
    return {ok: true, json: async () => ({choices: [{message: {content: 'Sure: {"fixes":[{"i":1,"text":"stay"}],"notes":[]}'}}]})};
  };
  const result = await reviewFlaggedWords(words, {fetchImpl});
  assert.equal(result.reviewedBy, 'gemini+audio');
  assert.match(sent.messages[0].content, /verbatim/);
  assert.equal(result.words[1].text, 'stay');
  assert.equal(result.summary.fixed, 1);
});
