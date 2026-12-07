import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scoreCueForCamera,
  planSpeakerCameraAngles,
  validateLlmCameraMoves,
  recommendCameraAnglesWithLlm,
  sampleCameraTransformAt,
} from '../creator-studio/camera-plan.js';
import {splitSegmentsByAngles} from '../creator-studio/cut-plan.js';

test('scoreCueForCamera detects bullet points and important speaker takeaways', () => {
  assert.equal(scoreCueForCamera('First, cut all dead air at the start').kind, 'bullet');
  assert.equal(scoreCueForCamera('Second mistake creators always make').kind, 'bullet');
  assert.equal(scoreCueForCamera('Pehla step yeh hai ki timing set karo').kind, 'bullet');
  assert.equal(scoreCueForCamera('Remember why this workflow trick works').kind, 'key-point');
  assert.equal(scoreCueForCamera('hello').score, 0);
});

test('planSpeakerCameraAngles targets spoken bullet points and pinned phrases without abrupt jumps', () => {
  const angles = planSpeakerCameraAngles({
    duration: 24,
    cues: [
      {start: 0.2, end: 2.0, text: 'Toh weekend routine'},
      {start: 3.5, end: 5.5, text: 'First, cut the quiet intro'},
      {start: 9.0, end: 11.2, text: 'Second, keep the beat tight'},
      {start: 16.0, end: 18.2, text: 'We will dm you the research'},
    ],
    keepPhrases: ['dm you the research'],
  });

  assert.equal(angles.length, 3);
  assert.ok(angles[0].label.includes('First, cut the quiet intro'));
  assert.ok(angles[1].label.includes('Second, keep the beat tight'));
  assert.ok(angles[2].label.includes('Pinned 9:16 emphasis'));
  for (const a of angles) {
    assert.ok(a.zoom >= 1.06 && a.zoom <= 1.15);
    assert.ok(a.easeSeconds > 0);
    assert.ok(a.end - a.start >= 2.0);
  }
  for (let i = 1; i < angles.length; i++) {
    assert.ok(angles[i].start >= angles[i - 1].end + 1.0, 'spans must leave breathing room');
  }
});

test('sampleCameraTransformAt eases smoothly in and out instead of snapping', () => {
  const angles = [{start: 2, end: 6, zoom: 1.10, driftZoom: 0.02, panX: 0.01, panY: -0.04, easeSeconds: 0.6}];
  const before = sampleCameraTransformAt(1.5, angles);
  const atEntry = sampleCameraTransformAt(2.0, angles);
  const midIn = sampleCameraTransformAt(2.3, angles);
  const center = sampleCameraTransformAt(4.0, angles);
  const midOut = sampleCameraTransformAt(5.7, angles);
  const atExit = sampleCameraTransformAt(6.0, angles);

  assert.equal(before.zoom, 1);
  assert.equal(atEntry.zoom, 1);
  assert.ok(midIn.zoom > 1.01 && midIn.zoom < center.zoom);
  assert.ok(center.zoom >= 1.10);
  assert.ok(midOut.zoom > 1.01 && midOut.zoom < center.zoom);
  assert.equal(atExit.zoom, 1);
});

test('export pieces follow the preview easing without abrupt camera jumps', () => {
  const pieces = splitSegmentsByAngles([{start: 0, end: 8}], [
    {start: 2, end: 5, zoom: 1.10, panX: 0, panY: -0.04, easeSeconds: 0.55},
  ]);
  assert.ok(pieces.length > 10 && pieces.length <= 34);
  assert.equal(pieces[0].zoom, 1);
  assert.equal(pieces.at(-1).zoom, 1);
  assert.ok(pieces.some(piece => piece.zoom >= 1.10));
  for (let i = 1; i < pieces.length; i++) {
    assert.ok(Math.abs(pieces[i].zoom - pieces[i - 1].zoom) < 0.025);
    assert.ok(Math.abs(pieces[i].panY - pieces[i - 1].panY) < 0.025);
  }
});

test('validateLlmCameraMoves bounds zoom, drops cut-crossing moves, and spaces intervals', () => {
  const validated = validateLlmCameraMoves(
    [
      {cueIndex: 0, start: 0.5, end: 3.0, zoom: 1.8, easeSeconds: 0.1, emotion: 'Vulnerability', reason: 'Honest admission'},
      {cueIndex: 1, start: 3.1, end: 5.5, zoom: 1.1, emotion: 'Conflict', reason: 'Too close to first move'},
      {start: 6.0, end: 9.0, zoom: 1.12, emotion: 'Reveal', reason: 'Key turning point inside cut gap'},
      {start: 10.5, end: 13.8, zoom: 1.11, emotion: 'Payoff', reason: 'Resolution beat'},
    ],
    {
      duration: 16,
      segments: [{start: 0, end: 6.2}, {start: 8.8, end: 16}],
      cues: [{start: 0.5, end: 2.8, text: 'Honestly I failed twice'}, {start: 3.1, end: 5.5, text: 'until I changed one thing'}],
    },
  );
  assert.equal(validated.length, 2);
  assert.equal(validated[0].zoom, 1.15);
  assert.equal(validated[0].easeSeconds, 0.65);
  assert.match(validated[0].label, /Vulnerability/);
  assert.equal(validated[1].start, 10.5);
});

test('recommendCameraAnglesWithLlm uses smart LLM cues, respects holdShot, and falls back safely', async () => {
  const cues = [
    {start: 0.3, end: 2.8, text: 'I almost quit creator tools last year.'},
    {start: 5.2, end: 8.0, text: 'Then one workflow cut editing time in half.'},
  ];
  const smart = await recommendCameraAnglesWithLlm({
    duration: 12,
    cues,
    segments: [{start: 0, end: 12}],
    auth: 'Vault jwt-token',
    fetchImpl: async (url, init) => {
      assert.equal(url, '/api/vault?action=chat');
      assert.equal(init.headers.Authorization, 'Vault jwt-token');
      return Response.json({
        choices: [{
          message: {
            content: JSON.stringify({
              holdShot: false,
              summary: 'Emphasis on vulnerable confession and turnaround.',
              moves: [
                {cueIndex: 0, start: 0.3, end: 2.9, zoom: 1.09, panX: 0, panY: -0.03, easeSeconds: 0.85, emotion: 'Vulnerability', reason: 'Confession line'},
                {cueIndex: 1, start: 5.2, end: 8.0, zoom: 1.12, panX: 0.01, panY: -0.04, easeSeconds: 0.85, emotion: 'Breakthrough', reason: 'Turning point'},
              ],
            }),
          },
        }],
      });
    },
  });
  assert.equal(smart.source, 'llm');
  assert.equal(smart.angles.length, 2);
  assert.match(smart.angles[1].label, /Breakthrough/);

  const hold = await recommendCameraAnglesWithLlm({
    duration: 12,
    cues,
    complete: async () => JSON.stringify({holdShot: true, summary: 'Static frame preserves intimacy.', moves: []}),
  });
  assert.equal(hold.source, 'llm-hold');
  assert.equal(hold.holdShot, true);
  assert.equal(hold.angles.length, 0);

  const fallback = await recommendCameraAnglesWithLlm({
    duration: 12,
    cues,
    fetchImpl: async () => { throw Error('network down'); },
  });
  assert.equal(fallback.source, 'local-fallback');
  assert.ok(fallback.angles.length >= 1);
});
