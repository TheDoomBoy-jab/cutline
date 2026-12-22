import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {scoreClip, scoreResults, checkResult, tidyRanges, outside, pool, matchRange} from '../creator-studio/cut-score.js';
import {report} from '../scripts/cut-accuracy.mjs';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
const file = (marker, clips, extra = {}) => ({format: 'cutline-cut-test', version: 1, tool: 'trim', marker, independent: true, createdAt: '2026-12-22T10:00:00Z', clips, ...extra});
const clip = (id, human, cutline, duration = 20) => ({id, label: `Video ${id}`, duration, human, cutline});

test('identical cuts match fully; small edge differences cost nothing', () => {
  const same = pool([scoreClip({duration: 20, human: [{start: 5, end: 8}], cutline: [{start: 5, end: 8}]})]);
  assert.equal(same.match, 1);
  const loose = scoreClip({duration: 20, human: [{start: 5, end: 8}], cutline: [{start: 5.2, end: 7.8}]});
  assert.equal(pool([loose]).match, 1);
  assert.ok(pool([loose]).exact.match < 1);
});

test('cutting everything finds every cut but scores badly on precision', () => {
  const s = pool([scoreClip({duration: 20, human: [{start: 0, end: 2}], cutline: [{start: 0, end: 20}]})]);
  assert.equal(s.recall, 1);
  assert.ok(s.precision < 0.12);
  near(s.precision, s.chance);
});

test('cutting nothing has no precision and a zero match', () => {
  const s = pool([scoreClip({duration: 20, human: [{start: 3, end: 5}], cutline: []})]);
  assert.deepEqual([s.recall, s.precision, s.match], [0, null, 0]);
});

test('missed and wrong cuts are listed with their times', () => {
  const s = scoreClip({duration: 20, human: [{start: 1, end: 3}, {start: 10, end: 11}], cutline: [{start: 1, end: 2.9}, {start: 15, end: 16, kind: 'Static shot'}]});
  assert.deepEqual(s.missed, [{start: 10, end: 11}]);
  assert.deepEqual(s.wrong, [{start: 15, end: 16, kind: 'Static shot'}]);
  assert.deepEqual(s.cuts, {human: 2, found: 1, cutline: 2, wrong: 1});
});

test('a very short cut is still scored', () => {
  const s = scoreClip({duration: 10, human: [{start: 4, end: 4.3}], cutline: []});
  assert.ok(s.scored.human > 0.1);
});

test('ranges are clamped, joined and inverted', () => {
  assert.deepEqual(tidyRanges([{start: 4, end: 6}, {start: -1, end: 1}, {start: 5, end: 12}, {start: 3, end: 3}], 10), [{start: 0, end: 1}, {start: 4, end: 10}]);
  assert.deepEqual(outside([{start: 0, end: 1}, {start: 4, end: 10}], 10), [{start: 1, end: 4}]);
});

test('practice markings are left out of the score', () => {
  const scored = scoreResults([file('A', [clip('1', [{start: 1, end: 3}], [])], {independent: false})]);
  assert.equal(scored.tools.trim, null);
  assert.match(scored.notes[0], /left out/);
  assert.match(report(scored), /No counted results/);
});

test('two people on one video count as one video and are compared with each other', () => {
  const one = file('A', [clip('1', [{start: 1, end: 5}], [{start: 1, end: 5}])]);
  const two = file('B', [clip('1', [{start: 1, end: 5}], [{start: 1, end: 5}]), clip('2', [{start: 1, end: 5}], [])]);
  const {trim} = scoreResults([one, two]).tools;
  assert.deepEqual([trim.videos, trim.markers, trim.peopleMatch], [2, 2, 1]);
  near(trim.recall, 0.5);
  assert.equal(trim.mistakes.length, 1);
});

test('a second marking by the same person replaces the first', () => {
  const old = file('A', [clip('1', [{start: 1, end: 5}], [])]);
  const fresh = file('a ', [clip('1', [], [])], {createdAt: '2026-12-23T10:00:00Z'});
  const scored = scoreResults([fresh, old]);
  assert.equal(scored.tools.trim.cuts.human, 0);
  assert.match(scored.notes.join(), /twice/);
});

test('raw takes of one Reel count as one video', () => {
  const {merge} = scoreResults([file('A', [clip('1', [], []), clip('2', [{start: 0, end: 20}], [{start: 0, end: 20}])], {tool: 'merge'})]).tools;
  assert.equal(merge.videos, 1);
  assert.equal(merge.match, 1);
});

test('the range is repeatable and only given for five videos or more', () => {
  const video = (human, cutline) => [scoreClip({duration: 20, human, cutline})];
  const mixed = Array.from({length: 8}, (_, i) => video([{start: 1, end: 5}], i % 2 ? [{start: 1, end: 5}] : []));
  assert.equal(matchRange(mixed.slice(0, 4)), null);
  const range = matchRange(mixed);
  assert.deepEqual(range, matchRange(mixed));
  assert.ok(range[0] < pool(mixed.flat()).match && range[1] > pool(mixed.flat()).match);
});

test('the report warns about small samples and names each mistake', () => {
  const text = report(scoreResults([file('A', [clip('1', [{start: 1, end: 5}], [{start: 10, end: 12, kind: 'Static shot'}])])]));
  assert.match(text, /only 1 video\./);
  assert.match(text, /cut something A kept \(Static shot\)/);
  assert.match(text, /kept something A cut/);
});

test('unrelated or broken files are refused with a plain reason', () => {
  assert.throws(() => checkResult({}, 'x.json'), /x\.json is not a Cutline cut test/);
  assert.throws(() => checkResult(file('A', [{id: '1'}])), /incomplete video/);
  assert.throws(() => checkResult(file('', [clip('1', [], [])])), /who marked it/);
});

test('the page tests the trimmer with the studio\'s own default settings', async () => {
  const read = name => readFile(new URL(`../creator-studio/${name}`, import.meta.url), 'utf8');
  const editor = await read('editor.js'), page = await read('cut-test.js'), plan = await read('cut-plan.js');
  assert.match(editor, /class="minimum"[^>]*value="1"/);
  assert.match(editor, /class="padding"[^>]*value="\.15"/);
  assert.match(editor, /applyCutSuggestions\(cuts, state\.duration, 0\.35,/);
  assert.match(plan, /minimum = 1, padding = \.15/);
  assert.match(plan, /maxFraction = 0\.35/);
  assert.match(page, /minimum: 1, padding: 0\.15, maxFraction: 0\.35/);
});
