import assert from 'node:assert/strict';
import test from 'node:test';
import {captionLines, frameTokens, recognizeWindows} from '../creator-studio/omni-captions.js';

test('CTC collapses repeated labels and keeps characters after a blank across scripts', () => {
  const tokens = ['<s>', '', '', '', ' ', 'ह', 'i'];
  const ids = [5, 5, 0, 5, 4, 6];
  const data = Float32Array.from(ids.flatMap(id => tokens.map((_, k) => Number(k === id))));
  const chars = frameTokens({dims:[1, ids.length, tokens.length],data},tokens,0,0,1);
  assert.equal(captionLines(chars,1)[0].text, 'हह i');
});

test('quiet blocks skip inference and report progress through the end of the clip', async () => {
  const progress = [];
  const cues = await recognizeWindows(new Float32Array(16000 * 9), assert.fail, [], () => false, t => progress.push(t));
  assert.deepEqual(cues, []);
  assert.deepEqual(progress, [8, 9]);
});

test('breaks caption lines on pauses and bounds the final cue by the source duration', () => {
  const chars = [{text:'हाँ',start:0,end:.02},{text:'yes',start:1,end:1.02}];
  assert.deepEqual(captionLines(chars,1.1), [{text:'हाँ',start:0,end:.24},{text:'yes',start:1,end:1.1}]);
});
