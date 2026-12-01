import test from 'node:test';
import assert from 'node:assert/strict';
import {scanContainerMetadata, classifyPacingStyle} from '../creator-studio/provenance.js';
import {summarizeTelemetry} from '../creator-studio/analyzer.js';
import {createPolicy, commitBatchWithSnapshot, rollbackPolicy, recommendUCB} from '../creator-studio/learning-policy.js';
import {isPublicHttpsUrl} from '../creator-studio/api/_lib/instagram.js';
import publishHandler from '../creator-studio/api/instagram/publish.js';

function fakeRes() {
  const out = {status: 0, headers: {}, body: ''};
  return {
    writeHead(status, headers) { out.status = status; out.headers = headers; },
    end(text) { out.body = text; },
    out,
  };
}

test('provenance reports sampled strings as hints and ignores misleading substrings', () => {
  const c2pa = scanContainerMetadata(new TextEncoder().encode('ftypmp42\0\0jumb\0c2pa'));
  assert.equal(c2pa.status, 'unverified-hints');
  assert.deepEqual(c2pa.credentialsHints, ['c2pa']);

  const ai = scanContainerMetadata(new TextEncoder().encode('ftypisom\0udta\0Runway Gen-3'));
  assert.equal(ai.status, 'unverified-hints');
  assert.deepEqual(ai.aiHints, ['Runway']);

  const unknown = scanContainerMetadata(new TextEncoder().encode('ftypmp42\0mdat\0soramame with jumb nearby'));
  assert.equal(unknown.status, 'unknown');
  assert.deepEqual(unknown.credentialsHints, []);
  assert.deepEqual(unknown.aiHints, []);
});

test('classifyPacingStyle and summarizeTelemetry derive accurate metrics from measurements', () => {
  const sample = {
    duration: 20,
    audio: {silent: [{start: 0, end: 1}], peaks: [1, 3, 5, 7, 9, 11, 13, 15], peak: 0.5, clipped: 0},
    frames: {cuts: [{at: 2}, {at: 4}, {at: 6}, {at: 8}, {at: 10}, {at: 12}, {at: 14}, {at: 16}, {at: 18}], motion: [{at: 2, difference: 28}, {at: 4, difference: 30}]},
  };
  const telemetry = summarizeTelemetry(sample);
  assert.equal(telemetry.medianShotSeconds, 2);
  assert.equal(telemetry.maxStaticSeconds, 2);
  assert.equal(telemetry.cutsPer10s, 4.5);
  assert.ok(telemetry.peakDbfs < 0);

  const pacing = classifyPacingStyle(sample);
  assert.equal(pacing.style, 'High-tempo montage');
});

test('RL policy supports UCB1 scoring, snapshot commit, degradation warning, and 1-click rollback', () => {
  let policy = createPolicy();
  const batch1 = [
    {id: 'p1', strategy: 'preserve', reach: 1000, followers: 500},
    {id: 'p2', strategy: 'preserve', reach: 1000, followers: 500},
    {id: 'p3', strategy: 'trim-quiet', reach: 600, followers: 500},
    {id: 'p4', strategy: 'trim-quiet', reach: 600, followers: 500},
  ];
  const r1 = commitBatchWithSnapshot(policy, batch1);
  policy = r1.policy;
  const ucb1 = recommendUCB(policy, 2);
  assert.equal(ucb1.ready, false);
  assert.equal(ucb1.leader, 'tight-opening'); // unvisited arm gets exploration bonus

  const batch2 = [
    {id: 'p5', strategy: 'tight-opening', reach: 100, followers: 500},
    {id: 'p6', strategy: 'tight-opening', reach: 100, followers: 500},
  ];
  const r2 = commitBatchWithSnapshot(policy, batch2);
  assert.equal(r2.degraded, true);
  const rolledBack = rollbackPolicy(r2.policy);
  assert.equal(rolledBack.outcomes.length, 4);
  assert.equal(rolledBack.previousSnapshot, null);
});

test('isPublicHttpsUrl blocks non-HTTPS, localhost, and private IP ranges', () => {
  assert.equal(isPublicHttpsUrl('https://cdn.example.com/reel.mp4'), true);
  assert.equal(isPublicHttpsUrl('http://cdn.example.com/reel.mp4'), false);
  assert.equal(isPublicHttpsUrl('https://localhost/reel.mp4'), false);
  assert.equal(isPublicHttpsUrl('https://127.0.0.1/reel.mp4'), false);
  assert.equal(isPublicHttpsUrl('https://192.168.1.5/reel.mp4'), false);
  assert.equal(isPublicHttpsUrl('https://10.0.0.1/reel.mp4'), false);
});

test('publish endpoint rejects cross-origin POST and unconfigured state safely', async () => {
  const prevId = process.env.CUTLINE_INSTAGRAM_APP_ID;
  delete process.env.CUTLINE_INSTAGRAM_APP_ID;
  const res = fakeRes();
  await publishHandler({method: 'POST', headers: {origin: 'https://evil.example'}}, res);
  assert.equal(res.out.status, 503);
  if (prevId !== undefined) process.env.CUTLINE_INSTAGRAM_APP_ID = prevId;
});
