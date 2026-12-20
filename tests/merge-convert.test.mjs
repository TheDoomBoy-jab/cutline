import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clipExtension,
  convertedFileName,
  isFallbackContainer,
  normalizeArgs,
  shouldTryTranscodeFallback,
} from '../creator-studio/merge-convert.js';

test('clipExtension extracts safe lowercase extensions and defaults to mp4', () => {
  assert.equal(clipExtension('take-1.MOV'), 'mov');
  assert.equal(clipExtension('clip.final.mkv'), 'mkv');
  assert.equal(clipExtension('noext'), 'mp4');
  assert.equal(clipExtension('weird.m4v?'), 'm4v');
});

test('isFallbackContainer identifies phone and non-MP4 containers by extension or MIME type', () => {
  assert.equal(isFallbackContainer({name: 'IMG_1234.MOV', type: ''}), true);
  assert.equal(isFallbackContainer({name: 'clip.mkv', type: ''}), true);
  assert.equal(isFallbackContainer({name: 'clip.m4v', type: ''}), true);
  assert.equal(isFallbackContainer({name: 'clip.webm', type: ''}), true);
  assert.equal(isFallbackContainer({name: 'video', type: 'video/quicktime'}), true);
  assert.equal(isFallbackContainer({name: 'clip.mp4', type: 'video/mp4'}), false);
});

test('shouldTryTranscodeFallback triggers on decode failure or silent non-MP4 containers', () => {
  assert.equal(shouldTryTranscodeFallback({name: 'clip.mp4', type: 'video/mp4'}, Error('decode'), false), true);
  assert.equal(shouldTryTranscodeFallback({name: 'IMG_9999.MOV', type: 'video/quicktime'}, null, false), true);
  assert.equal(shouldTryTranscodeFallback({name: 'IMG_9999.MOV', type: 'video/quicktime'}, null, true), false);
  assert.equal(shouldTryTranscodeFallback({name: 'silent.mp4', type: 'video/mp4'}, null, false), false);
});

test('normalizeArgs produces browser-compatible H.264/AAC MP4 arguments', () => {
  const args = normalizeArgs({input: 'conv_1.mov', output: 'conv_1.mp4'});
  assert.deepEqual(args.slice(0, 2), ['-i', 'conv_1.mov']);
  assert.ok(args.includes('libx264'));
  assert.ok(args.includes('yuv420p'));
  assert.ok(args.includes('aac'));
  assert.ok(args.includes('+faststart'));
  assert.equal(args.at(-1), 'conv_1.mp4');
  assert.equal(convertedFileName('IMG_1234.MOV'), 'IMG_1234.mp4');
});
