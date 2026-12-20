import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pickLanguage, isHindiCode, hasDevanagari, visibleLength, attachPunctuation} from '../creator-studio/speech-language.js';
import {planSmartMerge, cleanWords, phrasesFromWords, normalizeWord} from '../creator-studio/take-plan.js';
import {wordsToCues} from '../creator-studio/transcript.js';
import {fancyAssFile, FANCY_LOOKS} from '../creator-studio/caption-fancy.js';

function say(lines, {rate = 0.3, gap = 0.05} = {}) {
  const words = [];
  for (const [at, text] of lines) {
    let t = at;
    for (const w of text.split(' ')) { words.push({text: w, start: t, end: t + rate}); t += rate + gap; }
  }
  return words;
}

test('language pick folds Urdu into Hindi and keeps English as English', () => {
  // Scores measured from Whisper base on FLEURS Hindi and an English clip.
  assert.equal(pickLanguage({hi: 19.1, ur: 17.1, en: 13.4}), 'hi');
  assert.equal(pickLanguage({hi: 16.9, ur: 17.4, en: 12}), 'hi');
  assert.equal(pickLanguage({ur: 20, hi: 12}), 'hi');
  assert.equal(pickLanguage({en: 19.3, fr: 11.8, hi: 11}), 'en');
  assert.equal(pickLanguage({}), null);
  assert.ok(isHindiCode('ur') && isHindiCode('HI') && !isHindiCode('en'));
});

test('Devanagari helpers count what a viewer sees', () => {
  assert.ok(hasDevanagari('ये Cutline है'));
  assert.ok(!hasDevanagari('yeh Cutline hai'));
  assert.equal(visibleLength('प्रकृति'), 3); // प्र, कृ, ति
  assert.ok(visibleLength('प्रकृति') < 'प्रकृति'.length);
  assert.equal(visibleLength('hello'), 5);
});

test('standalone danda and commas join the word before them', () => {
  const words = attachPunctuation([
    {text: 'नमस्ते', start: 0, end: 0.4}, {text: '।', start: 0.4, end: 0.45}, {text: 'दोस्तों', start: 0.6, end: 1},
  ]);
  assert.deepEqual(words.map(w => w.text), ['नमस्ते।', 'दोस्तों']);
  assert.equal(words[0].end, 0.4);
});

test('vowel signs stay in normalized Hindi words, so different words stay different', () => {
  assert.notEqual(normalizeWord('है'), normalizeWord('हूँ'));
  assert.notEqual(normalizeWord('के'), normalizeWord('की'));
  assert.equal(normalizeWord('है।'), 'है');
});

test('Hindi danda ends a line and caption cue', () => {
  const words = cleanWords(say([[0, 'आज हम बात करेंगे। ये बहुत आसान है']]));
  assert.deepEqual(phrasesFromWords(words).map(p => p.text), ['आज हम बात करेंगे।', 'ये बहुत आसान है']);
  const cues = wordsToCues(say([[0, 'आज हम बात करेंगे। ये बहुत आसान है']]));
  assert.equal(cues[0].text, 'आज हम बात करेंगे।');
});

test('Hindi caption cues are sized by visible letters, not code points', () => {
  // 5 words, 25 visible letters, 35 code points: fits one 30-letter cue.
  const cues = wordsToCues(say([[0, 'प्रकृति विशेषज्ञ स्वास्थ्य क्षेत्र ज्ञान']]), {maxChars: 30});
  assert.equal(cues.length, 1);
});

test('merger keeps Hindi doubled words but still cuts a hesitant stutter', () => {
  const clip = {id: 'a', name: 'IMG_1.mp4', duration: 6, words: [
    ...say([[0.2, 'धीरे धीरे सब ठीक होगा']]),
    {text: 'मैं', start: 3, end: 3.2}, {text: 'मैं', start: 3.7, end: 3.9},
    ...say([[4, 'आपको बताता हूँ']]),
  ]};
  const plan = planSmartMerge([clip]);
  const cuts = plan.clips[0].cuts.filter(c => c.kind === 'stutter');
  assert.equal(cuts.length, 1, JSON.stringify(plan.clips[0].cuts));
  assert.ok(cuts[0].start >= 3 && cuts[0].end <= 3.7);
});

test('different Hindi words with the same consonant are not a stutter', () => {
  const clip = {id: 'a', name: 'IMG_1.mp4', duration: 3, words: say([[0.2, 'ये है हैं हो']], {gap: 0.01})};
  const plan = planSmartMerge([clip]);
  assert.equal(plan.clips[0].cuts.filter(c => c.kind === 'stutter').length, 0);
});

test('Hindi hesitation sounds are cut as fillers, real words are not', () => {
  const clip = {id: 'a', name: 'IMG_1.mp4', duration: 4, words: say([[0.2, 'तो उम्म हम आज बात करेंगे']])};
  const plan = planSmartMerge([clip]);
  const fillers = plan.clips[0].cuts.filter(c => c.kind === 'filler');
  assert.equal(fillers.length, 1);
  assert.match(fillers[0].reason, /उम्म/);
});

test('Hindi retakes across clips are found', () => {
  const clips = [
    {id: 'a', name: 'IMG_1.mp4', duration: 4, words: say([[0.2, 'आज मैं आपको अपनी सुबह की रूटीन दिखाऊँगी']])},
    {id: 'b', name: 'IMG_2.mp4', duration: 4, words: say([[0.2, 'आज मैं आपको अपनी सुबह की रूटीन दिखाऊँगी']])},
  ];
  const plan = planSmartMerge(clips);
  assert.equal(plan.clips.flatMap(c => c.cuts).filter(c => c.kind === 'repeat').length, 1);
});

test('animated Hindi captions use a bundled font that has Devanagari', () => {
  const cues = [{start: 0, end: 1.5, text: 'नमस्ते दोस्तों', words: [{text: 'नमस्ते', start: 0, end: 0.7}, {text: 'दोस्तों', start: 0.7, end: 1.5}]}];
  const ass = fancyAssFile(cues, FANCY_LOOKS.pop);
  assert.match(ass, /Style: Cutline,Poppins ExtraBold,/);
  assert.match(ass, /नमस्ते/);
  const english = fancyAssFile([{start: 0, end: 1, text: 'hello', words: [{text: 'hello', start: 0, end: 1}]}], FANCY_LOOKS.pop);
  assert.match(english, /Style: Cutline,Anton,/);
});

test('speech worker tells Whisper the language instead of letting it default to English', async () => {
  const source = await readFile(new URL('../creator-studio/word-transcribe-worker.js', import.meta.url), 'utf8');
  assert.match(source, /options\.language = whisperLanguage\(language\)/);
  assert.match(source, /whisper-large-v3-turbo_timestamped/);
  assert.match(source, /lang_to_id/);
});
