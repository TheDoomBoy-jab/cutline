import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {packClipsIntoBatches, unpackBatchWords} from '../creator-studio/clip-batch.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const makeSamples = (seconds, value = 0.25, rate = 16000) => new Float32Array(Math.round(seconds * rate)).fill(value);

test('packClipsIntoBatches packs short clips into one <=29s window separated by silence', () => {
  const batches = packClipsIntoBatches([
    {id: 'a', samples: makeSamples(5, 0.1), duration: 5},
    {id: 'b', samples: makeSamples(6, 0.2), duration: 6},
    {id: 'c', samples: makeSamples(4, 0.3), duration: 4},
  ], {maxBatchSeconds: 29, gapSeconds: 1.5});

  assert.equal(batches.length, 1);
  const b = batches[0];
  assert.equal(b.entries.length, 3);
  assert.equal(b.entries[0].offset, 0);
  assert.equal(b.entries[0].end, 5);
  assert.equal(b.entries[1].offset, 6.5);
  assert.equal(b.entries[1].end, 12.5);
  assert.equal(b.entries[2].offset, 14);
  assert.equal(b.entries[2].end, 18);
  assert.equal(b.duration, 18);
  // Gap between clip a and clip b stays pure silence (0).
  assert.equal(b.samples[Math.round(5.5 * 16000)], 0);
  assert.ok(Math.abs(b.samples[Math.round(7.0 * 16000)] - 0.2) < 1e-6);
});

test('packClipsIntoBatches splits when exceeding maxBatchSeconds and keeps long clips solo', () => {
  const batches = packClipsIntoBatches([
    {id: 's1', samples: makeSamples(10), duration: 10},
    {id: 's2', samples: makeSamples(12), duration: 12},
    {id: 's3', samples: makeSamples(10), duration: 10},
    {id: 'long', samples: makeSamples(35), duration: 35},
    {id: 's4', samples: makeSamples(4), duration: 4},
  ], {maxBatchSeconds: 29, gapSeconds: 1.5});

  assert.deepEqual(batches.map(b => b.entries.map(e => e.id)), [['s1', 's2'], ['s3'], ['long'], ['s4']]);
});

test('unpackBatchWords maps words back to local timestamps and drops silent-gap hallucinations', () => {
  const [batch] = packClipsIntoBatches([
    {id: 'a', samples: makeSamples(4), duration: 4},
    {id: 'b', samples: makeSamples(4), duration: 4},
  ], {maxBatchSeconds: 29, gapSeconds: 2.0});

  const mapped = unpackBatchWords([
    {text: 'नमस्ते', start: 0.2, end: 0.8},
    {text: 'phantom', start: 4.7, end: 5.1}, // strictly inside the 2s silent gap [4, 6]
    {text: 'दोस्तों', start: 6.3, end: 7.0},
    {text: 'आखिरी', start: 9.8, end: 10.4}, // slightly past clip end; clamped to [0, 4]
  ], batch);

  assert.deepEqual(mapped.get('a').map(w => w.text), ['नमस्ते']);
  assert.equal(mapped.get('a')[0].start, 0.2);
  assert.equal(mapped.get('a')[0].end, 0.8);

  assert.deepEqual(mapped.get('b').map(w => w.text), ['दोस्तों', 'आखिरी']);
  assert.equal(mapped.get('b')[0].start, 0.3);
  assert.equal(mapped.get('b')[0].end, 1);
  assert.equal(mapped.get('b')[1].end, 4);
});

test('speech pipeline uses persistent workers, parallel second-listen, Hindi warmup, and single FFmpeg', () => {
  const client = fs.readFileSync(path.join(ROOT, 'creator-studio/transcript-client.js'), 'utf8');
  const whisper = fs.readFileSync(path.join(ROOT, 'creator-studio/word-transcribe-worker.js'), 'utf8');
  const omni = fs.readFileSync(path.join(ROOT, 'creator-studio/omni-worker.js'), 'utf8');
  const merge = fs.readFileSync(path.join(ROOT, 'creator-studio/smart-merge.js'), 'utf8');

  assert.match(client, /createWorkerPool/);
  assert.match(client, /const whisperPromise = transcribeWords/);
  assert.match(client, /const heardPromise = runCheck/);
  assert.match(whisper, /if \(isHindiCode\(lang\)\) await loadHindi\(\)/);
  assert.match(omni, /let loadedPromise = null/);
  assert.match(merge, /encoder = await getDecoder\(\)/);
  assert.match(merge, /packClipsIntoBatches/);
  assert.match(merge, /LANG_KEY = 'cutline\.merge\.language'/);
});
