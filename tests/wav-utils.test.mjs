import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeWavPcm16} from '../creator-studio/wav-utils.js';

test('encodeWavPcm16 produces valid RIFF/WAVE headers', () => {
  const left = new Float32Array([0, 0.5, -0.5, 1]);
  const right = new Float32Array([0, -0.5, 0.5, -1]);
  const wav = encodeWavPcm16([left, right], 44100);
  assert.equal(wav.length, 44 + 4 * 2 * 2);
  assert.equal(String.fromCharCode(...wav.slice(0, 4)), 'RIFF');
  assert.equal(String.fromCharCode(...wav.slice(8, 12)), 'WAVE');
});
