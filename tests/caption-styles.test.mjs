import test from 'node:test';
import assert from 'node:assert/strict';
import {CAPTION_PRESETS, sanitizeStyle, styleFromPrompt, styleFromPromptWithAI, captionAt, captionStates, cuePages, assFile} from '../creator-studio/caption-styles.js';
import {editedCaptions, captionOverlayList, makePack} from '../creator-studio/finish.js';
import {unzipSync} from '../creator-studio/vendor/fflate/browser.js';

const cue = {start: 1, end: 3, text: 'one two three four five six', words: ['one', 'two', 'three', 'four', 'five', 'six'].map((text, i) => ({text, start: 1 + i * 0.3, end: 1.25 + i * 0.3}))};

test('plain-language looks become safe style settings', () => {
  const {style, understood} = styleFromPrompt('big yellow highlight, all caps, one word at a time at the top');
  assert.equal(style.mode, 'word');
  assert.equal(style.maxWords, 1);
  assert.equal(style.upper, true);
  assert.equal(style.position, 'top');
  assert.equal(style.highlight, '#ffe14d');
  assert.ok(understood.length >= 4);
  assert.equal(styleFromPrompt('serif with a black box').style.font, 'serif');
  assert.equal(styleFromPrompt('nonsense words').understood.length, 0);
  const unsafe = sanitizeStyle({color: 'url(javascript:x)', size: 99, font: 'Comic', maxWords: 0});
  assert.equal(unsafe.color, CAPTION_PRESETS.clean.color);
  assert.equal(unsafe.size, 1.8);
  assert.equal(unsafe.font, 'sans');
  assert.equal(unsafe.maxWords, 1);
});

test('AI style replies are clamped, and keywords are the fallback', async () => {
  const ai = await styleFromPromptWithAI('make it pink', {fetchImpl: async () => ({ok: true, json: async () => ({choices: [{message: {content: '{"highlight":"#ff00aa","size":7,"mode":"karaoke"}'}}]})})});
  assert.equal(ai.source, 'ai');
  assert.equal(ai.style.highlight, '#ff00aa');
  assert.equal(ai.style.size, 1.8);
  const local = await styleFromPromptWithAI('pink highlight', {fetchImpl: async () => ({ok: false})});
  assert.equal(local.source, 'keywords');
  assert.equal(local.style.highlight, '#ff5fa2');
});

test('the spoken word is lit at the right moment and pages follow the word limit', () => {
  const style = CAPTION_PRESETS.karaoke;
  assert.equal(cuePages(cue, style).length, 2);
  const shown = captionAt([cue], 1.65, style);
  assert.deepEqual(shown.words.map(w => w.text), ['one', 'two', 'three', 'four']);
  assert.equal(shown.words[shown.active].text, 'three');
  assert.deepEqual(captionAt([cue], 2.6, style).words.map(w => w.text), ['five', 'six']);
  assert.equal(captionAt([cue], 2.3, CAPTION_PRESETS.punch).words[0].text, 'five');
  assert.equal(captionAt([cue], 3.5, style), null);
});

test('export states cover the cue without gaps or overlaps', () => {
  for (const style of Object.values(CAPTION_PRESETS)) {
    const states = captionStates([cue], style);
    assert.equal(states[0].start, 1);
    assert.equal(states.at(-1).end, 3);
    states.forEach((s, i) => { if (i) assert.equal(s.start, states[i - 1].end); });
  }
  const list = captionOverlayList([{start: 1, end: 2}, {start: 2, end: 2.5}], ['a.png', 'b.png'], 'blank.png');
  assert.match(list, /^ffconcat version 1.0\nfile 'blank.png'\nduration 1.000\nfile 'a.png'\nduration 1.000\nfile 'b.png'\nduration 0.500\n/);
});

test('.ass subtitles carry karaoke timing per word', () => {
  const ass = assFile([cue], CAPTION_PRESETS.karaoke, 1080, 1920);
  assert.match(ass, /PlayResX: 1080/);
  assert.match(ass, /Dialogue: 0,0:00:01.00,0:00:02.20,Cutline,,0,0,0,,\{\\k30\}one \{\\k30\}two/);
  const line = assFile([cue], CAPTION_PRESETS.clean);
  assert.match(line, /,one two three four five\n/);
  assert.doesNotMatch(assFile([{...cue, words: [{text: '{\\pos(1,1)}hi', start: 1, end: 2}]}], CAPTION_PRESETS.clean), /\\pos/);
});

test('cuts keep only the surviving words, shifted onto the edited timeline', () => {
  const edited = editedCaptions([cue], [{start: 0, end: 1.6}, {start: 2.2, end: 4}]);
  assert.equal(edited.length, 2);
  assert.equal(edited[0].text, 'one two');
  assert.equal(edited[1].text, 'five six');
  assert.ok(Math.abs(edited[1].words[0].start - (1.6 + 2.2 - 2.2)) < 1e-9);
  const files = unzipSync(makePack(new Uint8Array([1]), new Uint8Array([2]), edited, 'Post', assFile(edited, CAPTION_PRESETS.karaoke)));
  assert.ok(files['captions.ass']);
});

test('animated looks are .ass with libass animation tags and bundled fonts', async () => {
  const {FANCY_LOOKS, fancyAssFile, isFancy} = await import('../creator-studio/caption-fancy.js');
  const pop = fancyAssFile([cue], FANCY_LOOKS.pop, 1080, 1920);
  assert.match(pop, /Style: Cutline,Anton,/);
  assert.match(pop, /\\t\(\d+,\d+,\\c&H[0-9A-F]{8}\\fscx124/);
  assert.match(pop, /ONE/);
  const glow = fancyAssFile([cue], FANCY_LOOKS.glow);
  assert.match(glow, /Dialogue: 0,.*,Glow,.*\\blur12/);
  assert.match(glow, /\\kf\d+/);
  assert.match(fancyAssFile([cue], FANCY_LOOKS.rise), /\\move\(/);
  assert.ok(isFancy(FANCY_LOOKS.sticker));
  assert.equal(styleFromPrompt('make it fancier, bouncy pop').style.fancy, 'pop');
  assert.equal(sanitizeStyle({fancy: 'explode'}).fancy, undefined);
  assert.equal(sanitizeStyle({...FANCY_LOOKS.pop, fancy: ''}).fancy, undefined);
});
