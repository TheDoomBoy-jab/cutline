import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeLevels} from '../creator-studio/analyzer.js';
import {hasOnlyVideoTracks} from '../creator-studio/audio-track.js';
import {creatorVerdict} from '../creator-studio/creator-verdict.js';
import {assessOpening} from '../creator-studio/opening-analysis.js';

test('a wholly silent or faint clip never supplies a quiet interval to the editor', () => {
  for (const [amplitude, status] of [[0,'silent'], [.002,'low-level']]) {
    const audio = analyzeLevels(new Float32Array(2000).fill(amplitude), 1000);
    assert.equal(audio.status, status);
    assert.deepEqual(audio.silent, []);
    const state = {duration:2, audio, frames:{cuts:[], motion:[]}};
    assert.match(creatorVerdict(state).detail, /suggestions are off/);
    assert.ok(assessOpening(state).signals.every(signal => signal.label !== 'Opening quiet'));
  }
});

test('incomplete and unsupported headers never confirm a missing track', async () => {
  for (const bytes of [[], [0,0,0,24,109,111,111,118], [0x1a,0x45,0xdf,0xa3]]) {
    assert.equal(await hasOnlyVideoTracks(new Blob([Uint8Array.from(bytes)])), false);
  }
});
