import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normalizeWord, spellingSimilarity, wordsFromChunks, wordsFromCues, wordsFromChars, rematchWords, checkSummary, describeCheck, wordsToCues, retimeCueWords} from '../creator-studio/transcript.js';

const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/jfk-two-listens.json', import.meta.url)));
const chars = (text, start, step = 0.06) => [...text].map((c, i) => ({text: c, start: start + i * step, end: start + i * step + 0.02}));

test('normalizeWord keeps letters of any script and drops punctuation', () => {
  assert.equal(normalizeWord(' Country. '), 'country');
  assert.equal(normalizeWord('I’d'), "i'd");
  assert.equal(normalizeWord('नमस्ते!'), 'नमस्ते');
  assert.equal(spellingSimilarity('what', 'wat'), 0.75);
  assert.equal(spellingSimilarity('work out', 'workout'), 1);
});

test('word chunks, phrase cues and CTC characters all become timed words', () => {
  const words = wordsFromChunks(fixture.whisper);
  assert.equal(words.length, 22);
  assert.deepEqual(words[0], {text: 'And', start: 0, end: 0.52});
  const spread = wordsFromCues([{start: 0, end: 2, text: 'one two'}]);
  assert.equal(spread.length, 2);
  assert.ok(spread[0].end <= spread[1].start + 1e-9);
  assert.deepEqual(wordsFromChars(chars('hi there', 1)).map(w => w.text), ['hi', 'there']);
});

test('real two-model listen: agreed words confirmed, words the audio model could not hear are flagged', () => {
  const result = rematchWords(wordsFromChunks(fixture.whisper), fixture.heard);
  const byText = Object.fromEntries(result.words.slice(0, 14).map(w => [normalizeWord(w.text), w]));
  assert.equal(byText.fellow.check, 'confirmed');
  assert.equal(byText.country.check, 'confirmed');
  assert.equal(byText.americans.check, 'close');
  assert.equal(byText.americans.heard, 'america');
  // The second model could not make out the last phrase of this recording, so those words need a listen.
  const tail = result.words.filter(w => w.start >= 7.7);
  assert.ok(tail.every(w => w.check !== 'confirmed'));
  assert.equal(result.summary.total, 22);
  assert.equal(result.summary.confirmed + result.summary.needsListen, 22);
});

test('a word the caption model invented over different sound is disputed, and a dropped repeat is reported', () => {
  const words = [
    {text: 'things', start: 0, end: 0.4}, {text: 'taste', start: 0.45, end: 0.8}, {text: 'civil', start: 0.85, end: 1.2},
    {text: 'I', start: 2, end: 2.1}, {text: 'would', start: 2.1, end: 2.4}, {text: 'plan', start: 2.45, end: 2.8},
  ];
  const heard = [...chars('things', 0), {text: ' ', start: 0.4, end: 0.42}, ...chars('stay', 0.45), {text: ' ', start: 0.8, end: 0.82}, ...chars('civil', 0.85),
    {text: ' ', start: 1.5, end: 1.52}, ...chars('i would', 1.6, 0.05), {text: ' ', start: 1.95, end: 1.97}, ...chars('i would plan', 2, 0.06)];
  const result = rematchWords(words, heard);
  assert.equal(result.words[0].check, 'confirmed');
  assert.notEqual(result.words[1].check, 'confirmed');
  assert.equal(result.words[2].check, 'confirmed');
  assert.ok(result.heardOnly.some(item => item.text.includes('would')), JSON.stringify(result.heardOnly));
});

test('words with nothing heard underneath are unheard, and the summary never says all correct', () => {
  const result = rematchWords([{text: 'thanks', start: 0, end: 0.5}, {text: 'for', start: 0.5, end: 0.7}, {text: 'watching', start: 5, end: 5.5}], chars('thanks for', 0));
  assert.equal(result.words[2].check, 'unheard');
  const line = describeCheck(result.summary);
  assert.match(line, /2 of 3 words/);
  assert.match(line, /less likely, not impossible/);
  const all = describeCheck(checkSummary([{check: 'confirmed'}]));
  assert.doesNotMatch(all, /100|all correct|perfect/i);
});

test('long clips are aligned in windows with the same result', () => {
  const words = [], heard = [];
  for (let i = 0; i < 120; i++) {
    const t = i * 0.6;
    const text = ['alpha', 'bravo', 'charlie'][i % 3];
    words.push({text, start: t, end: t + 0.4});
    heard.push(...chars(text, t, 0.07), {text: ' ', start: t + 0.45, end: t + 0.47});
  }
  const windowed = rematchWords(words, heard, {limitSeconds: 10});
  assert.equal(windowed.summary.confirmed, 120);
});

test('wordsToCues makes short lines that carry their words, and edits keep or spread timings', () => {
  const words = wordsFromChunks(fixture.whisper);
  const cues = wordsToCues(words, {maxWords: 5});
  assert.ok(cues.every(c => c.words.length <= 5 && c.text === c.words.map(w => w.text).join(' ')));
  assert.ok(cues.every((c, i) => i === 0 || cues[i - 1].end <= c.start));
  const cue = {start: 0, end: 1, text: 'hello there', words: [{text: 'hello', start: 0, end: 0.4, check: 'confirmed'}, {text: 'there', start: 0.5, end: 1, check: 'disputed'}]};
  const same = retimeCueWords(cue, 'hello their');
  assert.equal(same[0].check, 'confirmed');
  assert.equal(same[1].check, 'edited');
  assert.equal(same[1].start, 0.5);
  const spread = retimeCueWords(cue, 'hello out there');
  assert.equal(spread.length, 3);
  assert.equal(spread[0].check, 'confirmed');
  assert.equal(spread[1].check, 'edited');
});
