import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceReel, HOUR} from '../creator-studio/api/_lib/reel-workflow.js';
import {seal} from '../creator-studio/api/_lib/instagram.js';
import {normalizePublishedEdit} from '../creator-studio/published-edit.js';
import {addOutcomes, createPolicy, newInstagramOutcomes} from '../creator-studio/learning-policy.js';
import worker from '../creator-studio/api/instagram/worker.js';

const config = {key: Buffer.alloc(32, 4)};
const hash = 'a'.repeat(64);
const edit = normalizePublishedEdit({duration: 10, segments: [{start: 1, end: 10}], outputHash: hash});

function fixture({delay = 0, publishFails = false, reportsPublished = false, noReach = false} = {}) {
  let now = 10000000;
  let job = {id: 'submission', owner: 'owner', grantId: 'consent', containerId: 'container',
    createdAt: now, dueAt: now, state: 'processing', edit};
  let consent = seal({token: 'example-token', expiresAt: now + 90 * HOUR}, config.key);
  let statusChecks = 0;
  let publications = 0;
  const snapshot = () => ({raw: JSON.stringify(job), job});
  const store = {
    grant: async () => consent,
    async update(old, next) {
      if (old.raw !== JSON.stringify(job)) return false;
      job = next;
      return true;
    },
  };
  const options = {
    clock: () => now,
    graph: () => async (path, fields) => {
      if (path === 'container?fields=status_code') {
        return {status_code: reportsPublished && publications ? 'PUBLISHED' : statusChecks++ < delay ? 'IN_PROGRESS' : 'FINISHED'};
      }
      if (path === 'owner?fields=followers_count') return {followers_count: 200};
      if (path === 'owner/media_publish') {
        assert.equal(fields.creation_id, 'container');
        assert.equal(job.state, 'publishing');
        publications++;
        if (publishFails) throw Error('Network timeout');
        return {id: 'media'};
      }
      assert.match(path, /^media\/insights\?/);
      return {data: noReach ? [] : [{name: 'reach', values: [{value: 300}]}, {name: 'saved', values: [{value: 12}]}]};
    },
  };
  return {
    run: () => advanceReel(snapshot(), store, config, options),
    addTime: ms => {now += ms;},
    revoke: () => {consent = 'revoked';},
    job: () => job,
    publications: () => publications,
  };
}

test('the worker resumes the original container and concurrent attempts publish at most once', async () => {
  const f = fixture({delay: 1});
  await f.run();
  assert.equal(f.job().state, 'processing');
  assert.equal(f.publications(), 0);
  f.addTime(60000);
  await Promise.all([f.run(), f.run()]);
  assert.equal(f.publications(), 1);
  assert.equal(f.job().mediaId, 'media');
  assert.equal(f.job().followers, 200);
  assert.equal(f.job().dueAt - f.job().publishedAt, 24 * HOUR);
  f.addTime(24 * HOUR - 1);
  await f.run();
  assert.equal(f.job().outcome, undefined);
  f.addTime(1);
  await f.run();
  assert.deepEqual(f.job().outcome.metrics, {reach: 300, saved: 12});
  assert.equal(f.job().outcome.strategy, 'tight-opening');
  assert.equal(f.job().outcome.outputHash, hash);
  assert.equal(f.job().outcome.eligible, true);
});

test('worker failures preserve the approval boundary and unavailable metrics do not enter learning', async () => {
  const expired = fixture();
  expired.revoke();
  await expired.run();
  assert.equal(expired.job().state, 'cancelled');
  assert.equal(expired.publications(), 0);

  const uncertain = fixture({publishFails: true});
  await uncertain.run();
  assert.equal(uncertain.job().state, 'confirming');
  uncertain.addTime(2 * HOUR);
  await uncertain.run();
  assert.equal(uncertain.job().state, 'publication_unknown');
  assert.equal(uncertain.publications(), 1);

  const recovered = fixture({publishFails: true, reportsPublished: true});
  await recovered.run();
  recovered.addTime(60000);
  await recovered.run();
  assert.equal(recovered.job().state, 'published_without_id');
  assert.equal(recovered.job().dueAt, null);
  assert.equal(recovered.publications(), 1);

  const unavailable = fixture({noReach: true});
  await unavailable.run();
  unavailable.addTime(24 * HOUR);
  await unavailable.run();
  assert.equal(unavailable.job().outcome, undefined);
  assert.match(unavailable.job().message, /retry/);

  const late = fixture();
  await late.run();
  late.addTime(29 * HOUR);
  await late.run();
  assert.equal(late.job().outcome.eligible, false);
});

test('repeat imports skip recorded IDs and retain new, eligible edit outcomes', async () => {
  const f = fixture();
  await f.run();
  f.addTime(24 * HOUR);
  await f.run();
  const record = f.job().outcome;
  const policy = addOutcomes(createPolicy(), [record]);
  const newer = {...record, id: 'ig24:new'};
  const late = {...record, id: 'ig24:late', eligible: false, measuredAtHours: 28};
  assert.deepEqual(newInstagramOutcomes(policy, [record, newer, late, newer]), [newer]);
});

test('edit receipt derives the strategy from cuts and rejects inconsistent ranges', () => {
  assert.equal(edit.strategy, 'tight-opening');
  assert.equal(normalizePublishedEdit({duration: 10, segments: [{start: 0, end: 10}], outputHash: hash}).strategy, 'preserve');
  assert.equal(normalizePublishedEdit({duration: 10, segments: [{start: 0, end: 4}, {start: 5, end: 10}], outputHash: hash}).strategy, 'trim-quiet');
  assert.equal(normalizePublishedEdit({duration: 10, segments: [{start: 0, end: 11}], outputHash: hash}), null);
});

test('scheduler endpoint refuses unauthenticated invocations', async () => {
  const res = {writeHead(status) {this.status = status;}, end() {}};
  await worker({method: 'GET', headers: {}}, res);
  assert.equal(res.status, 401);
});
