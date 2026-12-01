import test from 'node:test';
import assert from 'node:assert/strict';
import {runReviewQueue, videoFileAllowed, MAX_FILE_BYTES} from '../creator-studio/batch-review.js';
import {readReviewArchive} from '../creator-studio/reel-library.js';
import {openJobs} from '../batch-service/store.mjs';

test('batch review bounds concurrent work and stops admitting jobs on cancellation', async () => {
  const controller = new AbortController();
  let active = 0;
  let peak = 0;
  const started = [];
  const waiting = [];
  const done = runReviewQueue([1, 2, 3, 4], id => new Promise(resolve => {
    started.push(id);
    peak = Math.max(peak, ++active);
    waiting.push(() => {active--; resolve();});
  }), {limit: 2, signal: controller.signal});
  assert.deepEqual(started, [1, 2]);
  waiting[0]();
  await Promise.resolve();
  assert.deepEqual(started, [1, 2, 3]);
  controller.abort();
  waiting[1]();
  waiting[2]();
  await done;
  assert.deepEqual(started, [1, 2, 3]);
  assert.equal(peak, 2);
});

test('file eligibility tolerates missing MIME on supported video extensions only', () => {
  assert.equal(videoFileAllowed({type:'', name:'clip.MOV', size:100}), true);
  assert.equal(videoFileAllowed({type:'text/plain', name:'clip.mp4', size:100}), false);
  assert.equal(videoFileAllowed({type:'video/mp4', name:'clip.mp4', size:MAX_FILE_BYTES + 1}), false);
});

test('durable outbox deduplicates upload content and replays only unfinished work on restart', () => {
  const jobs = openJobs(':memory:');
  try {
    const make = id => ({id, fingerprint:'same', name:'clip.mp4', bytes:10, createdAt:'2026-11-30'});
    assert.equal(jobs.add(make('a')).duplicate, false);
    assert.equal(jobs.add(make('b')).entry.id, 'a');
    jobs.sent('a');
    assert.equal(jobs.pending().length, 0);
    jobs.redispatchOnStartup();
    assert.equal(jobs.pending()[0].id, 'a');
    jobs.finish('a', {schema:'cutline-review/v1'}, null);
    jobs.redispatchOnStartup();
    assert.equal(jobs.pending().length, 0);
    assert.equal(jobs.get('a').state, 'done');
  } finally {
    jobs.close();
  }
});


test('the browser library accepts completed batch-service job responses and rejects invalid reports', () => {
  const report = {schema:'cutline-review/v1', id:'00000000-0000-0000-0000-000000000001',
    name:'clip.mp4', duration:2, source:'batch-service', reviewedAt:'2026-11-30T00:00:00.000Z',
    verdict:{headline:'Look at the opening', action:'Watch the first second.'},
    findings:[{at:0, title:'Opening', detail:'Review pacing.'}]};
  assert.deepEqual(readReviewArchive(JSON.stringify({report}))[0], {...report, pacing:undefined});
  assert.throws(() => readReviewArchive(JSON.stringify({...report, findings:[{at:-1}]})), /invalid/);
});
