import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scoreCueForCamera,
  planSpeakerCameraAngles,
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
