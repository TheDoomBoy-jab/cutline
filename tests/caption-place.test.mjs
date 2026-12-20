import test from 'node:test';
import assert from 'node:assert/strict';
import {CAPTION_PRESETS, sanitizeStyle, styleFromPrompt, cleanPlace, placedWidth, assFile, drawCaption} from '../creator-studio/caption-styles.js';
import {FANCY_LOOKS, fancyAssFile} from '../creator-studio/caption-fancy.js';

const cue = {start: 1, end: 3, text: 'one two three', words: ['one', 'two', 'three'].map((text, i) => ({text, start: 1 + i * 0.5, end: 1.4 + i * 0.5}))};

test('a dragged position is kept, clamped, and dropped by an explicit top/middle/bottom', () => {
  const placed = sanitizeStyle({...CAPTION_PRESETS.karaoke, place: {x: 0.3, y: 0.25}});
  assert.deepEqual(placed.place, {x: 0.3, y: 0.25});
  assert.deepEqual(sanitizeStyle({place: {x: -4, y: 9}}).place, {x: 0.1, y: 0.95});
  assert.equal(sanitizeStyle({place: {x: 'a', y: 1}}).place, undefined);
  assert.equal(sanitizeStyle({place: 'top'}).place, undefined);
  assert.equal(sanitizeStyle({place: null}, placed).place, undefined);
  assert.equal(cleanPlace(null), null);
  // Restyling in words without naming a position keeps the spot.
  assert.deepEqual(styleFromPrompt('yellow highlight', placed).style.place, {x: 0.3, y: 0.25});
  assert.equal(styleFromPrompt('put it at the top', placed).style.place, undefined);
});

test('placed lines wrap narrower near an edge so they stay inside the frame', () => {
  assert.equal(placedWidth(540, 1080), 1080 * 0.84);
  const nearEdge = placedWidth(108, 1080);
  assert.ok(108 - nearEdge / 2 >= -0.5, 'left edge stays on screen');
});

test('.ass subtitles put a dragged caption at the same point', () => {
  const style = sanitizeStyle({...CAPTION_PRESETS.karaoke, place: {x: 0.25, y: 0.3}});
  const ass = assFile([cue], style, 1080, 1920);
  const dialogue = ass.split('\n').find(line => line.startsWith('Dialogue:'));
  assert.match(dialogue, /\\an5\\pos\(270,576\)/);
  const margin = Math.round((1080 - placedWidth(270, 1080)) / 2);
  assert.ok(dialogue.includes(`Cutline,,${margin},${margin},0,,`));
  // Without a dragged position nothing changes.
  assert.doesNotMatch(assFile([cue], CAPTION_PRESETS.karaoke, 1080, 1920), /\\pos/);
});

test('animated looks put a dragged caption at the same point, including the slide-up', () => {
  for (const id of Object.keys(FANCY_LOOKS)) {
    const style = sanitizeStyle({...FANCY_LOOKS[id], place: {x: 0.5, y: 0.4}});
    const ass = fancyAssFile([cue], style, 1080, 1920);
    const dialogues = ass.split('\n').filter(line => line.startsWith('Dialogue:'));
    assert.ok(dialogues.length);
    for (const line of dialogues) {
      if (id === 'rise') assert.match(line, /\\an5\\move\(540,\d+,540,768,0,180\)/);
      else assert.match(line, /\\an5\\pos\(540,768\)/);
    }
  }
});

test('the canvas drawing centres the caption block on the dragged point', () => {
  const calls = [];
  const ctx = {save() {}, restore() {}, measureText: text => ({width: text.length * 10}), fillText: (t, x, y) => calls.push({t, x, y}), strokeText() {}, fillRect() {}};
  const style = sanitizeStyle({...CAPTION_PRESETS.clean, place: {x: 0.25, y: 0.5}});
  const box = drawCaption(ctx, {words: [{text: 'hello'}, {text: 'there'}]}, style, 1000, 2000);
  assert.ok(Math.abs(box.x + box.w / 2 - 250) < 0.01);
  assert.ok(Math.abs(box.y + box.h / 2 - 1000) < 0.01);
  assert.equal(calls[0].x, 250 - box.w / 2);
});
