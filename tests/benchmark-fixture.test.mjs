// Keeps the benchmark's measured fixture honest: re-measures the judge sample's
// audio with Cutline's own analyzeLevels and compares it to the fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {analyzeLevels} from '../creator-studio/analyzer.js';
import {FIXTURES} from '../scripts/benchmark.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAMPLE = path.join(ROOT, 'creator-studio/judge-sample.mp4');
const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;

test('judge-sample fixture audio matches a fresh measurement', {skip: !hasFfmpeg && 'ffmpeg not installed'}, () => {
  const fixture = FIXTURES.find(f => f.id === 'judge-sample');
  assert.ok(fixture?.measured);
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', SAMPLE, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], {maxBuffer: 1e9});
  const samples = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4);
  const measured = analyzeLevels(samples, 48000);
  assert.equal(measured.status, fixture.audio.status);
  assert.equal(measured.silent.length, fixture.audio.silent.length);
  measured.silent.forEach((gap, i) => {
    assert.ok(Math.abs(gap.start - fixture.audio.silent[i].start) <= 0.06, `gap ${i} start`);
    assert.ok(Math.abs(gap.end - fixture.audio.silent[i].end) <= 0.06, `gap ${i} end`);
  });
  assert.ok(measured.silent[0].start > 0.1, 'judge sample does not open on a quiet gap');
  const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SAMPLE], {encoding: 'utf8'}));
  assert.ok(Math.abs(duration - fixture.duration) <= 0.02);
});
