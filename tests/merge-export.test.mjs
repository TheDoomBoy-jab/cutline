import test from 'node:test';
import assert from 'node:assert/strict';
import {encoderCount, deviceLimits, planJobs, runJobs} from '../creator-studio/merge-export.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const jobs = (...seconds) => seconds.map((s, index) => ({index, seconds: s}));

test('encoder count follows the device and never exceeds the work', () => {
  assert.equal(encoderCount({jobs: 11, cores: 8, memory: 8}), 6);
  assert.equal(encoderCount({jobs: 11, cores: 4, memory: 8}), 3);
  assert.equal(encoderCount({jobs: 2, cores: 8, memory: 8}), 2);
  assert.equal(encoderCount({jobs: 11, cores: 8, memory: 2}), 2);
  assert.equal(encoderCount({jobs: 11, cores: 8, mobile: true}), 2);
  assert.equal(encoderCount({jobs: 11, cores: 1}), 1);
  assert.equal(encoderCount({jobs: 11, cores: undefined, memory: undefined}), 1);
});

test('phones and iPads count as mobile, Macs do not', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
  assert.equal(deviceLimits({userAgent: mac, maxTouchPoints: 0}).mobile, false);
  assert.equal(deviceLimits({userAgent: mac, maxTouchPoints: 5}).mobile, true);
  assert.equal(deviceLimits({userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'}).mobile, true);
});

test('a long clip is split only at its own cuts, and order is kept', () => {
  const long = [{start: 0, end: 10}, {start: 12, end: 22}, {start: 30, end: 40}];
  const planned = planJobs([{name: 'a', keep: long}, {name: 'b', keep: [{start: 1, end: 3}]}], {encoders: 4});
  assert.deepEqual(planned.map(j => j.name), ['a', 'a', 'a', 'b']);
  assert.deepEqual(planned.flatMap(j => j.keep), [...long, {start: 1, end: 3}]);
  assert.deepEqual(planned.map(j => j.index), [0, 1, 2, 3]);
  assert.equal(planJobs([{name: 'a', keep: long}], {encoders: 1}).length, 1);
});

test('results come back in job order from several encoders', async () => {
  let running = 0, peak = 0, closed = 0;
  const out = await runJobs(jobs(1, 4, 2, 3), {first: 'main', count: 3, openEncoder: async () => 'extra', closeEncoder: () => closed++,
    encode: async (_, job) => { peak = Math.max(peak, ++running); await wait(job.seconds * 3); running--; return job.index; }});
  assert.deepEqual(out, [0, 1, 2, 3]);
  assert.equal(peak, 3);
  assert.equal(closed, 2);
});

test('an extra encoder that fails or cannot load hands its job to the first one', async () => {
  const run = openEncoder => runJobs(jobs(3, 2, 1), {first: 'main', count: 3, openEncoder,
    encode: async (encoder, job) => { await wait(encoder === 'main' ? 1 : 15); if (encoder !== 'main') throw Error('out of memory'); return encoder + job.index; }});
  assert.deepEqual(await run(async () => 'extra'), ['main0', 'main1', 'main2']);
  assert.deepEqual(await run(async () => { throw Error('no memory'); }), ['main0', 'main1', 'main2']);
});

test('a clip that no encoder can read stops the export', async () => {
  await assert.rejects(runJobs(jobs(3, 2, 1), {first: 'main', count: 2, openEncoder: async () => 'extra',
    encode: async (_, job) => { if (job.index === 1) throw Error('Could not encode b.mov.'); return job.index; }}), /Could not encode b\.mov/);
});
