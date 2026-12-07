import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampMusicOffset,
  formatSongTimestamp,
  computeWaveformBars,
  musicAudioTrimFilter,
  musicTimeForEditedReel,
} from '../creator-studio/music-window.js';

test('clampMusicOffset sizes window to Reel duration and bounds offset to track length', () => {
  const fit = clampMusicOffset(45, 180, 20);
  assert.equal(fit.offset, 45);
  assert.equal(fit.windowDuration, 20);
  assert.equal(fit.maxOffset, 160);

  const clamped = clampMusicOffset(999, 30, 12);
  assert.equal(clamped.offset, 18);
  assert.equal(clamped.windowDuration, 12);
  assert.equal(clamped.maxOffset, 18);

  const shorterTrack = clampMusicOffset(5, 10, 25);
  assert.equal(shorterTrack.offset, 0);
  assert.equal(shorterTrack.windowDuration, 10);
  assert.equal(shorterTrack.maxOffset, 0);
});

test('formatSongTimestamp and computeWaveformBars produce normalized bars', () => {
  assert.equal(formatSongTimestamp(75), '1:15');
  assert.equal(formatSongTimestamp(4), '0:04');

  const bars = computeWaveformBars(new Float32Array([0.1, -0.5, 0.25, -1.0, 0.2, 0.4, 0.8, 0.0]), 8);
  assert.equal(bars.length, 8);
  assert.ok(bars.every(b => b >= 0.1 && b <= 1));
  assert.equal(bars[3], 1);
});

test('preview position follows the chosen song section and edited Reel time', () => {
  assert.equal(musicTimeForEditedReel(3, 42, 180, 15), 45);
  assert.equal(musicTimeForEditedReel(13, 5, 10, 25), 3);
  assert.equal(musicTimeForEditedReel(2, 999, 30, 12), 20);
});

test('musicAudioTrimFilter trims from selected offset without looping when track has room', () => {
  const direct = musicAudioTrimFilter({
    musicIdx: 2,
    offset: 42.5,
    reelDuration: 15,
    trackDuration: 180,
    volume: 0.4,
    outputLabel: 'ma',
  });
  assert.match(direct, /\[2:a\]atrim=start=42\.500:end=57\.500,asetpts=PTS-STARTPTS,volume=0\.400\[ma\]/);

  const clamped = musicAudioTrimFilter({
    musicIdx: 2,
    offset: 25,
    reelDuration: 15,
    trackDuration: 30,
    volume: 0.35,
    outputLabel: 'mixeda',
  });
  assert.match(clamped, /atrim=start=15\.000:end=30\.000/);
  assert.doesNotMatch(clamped, /aloop/);

  const looped = musicAudioTrimFilter({
    musicIdx: 2,
    offset: 5,
    reelDuration: 25,
    trackDuration: 10,
    volume: 0.35,
    outputLabel: 'mixeda',
  });
  assert.match(looped, /aloop=loop=-1/);
  assert.match(looped, /atrim=start=0\.000:end=10\.000/);
  assert.match(looped, /atrim=0:25\.000/);
});
