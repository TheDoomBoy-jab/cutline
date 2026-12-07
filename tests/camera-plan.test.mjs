import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scoreCueForCamera,
  groupBreathUnits,
  planSpeakerCameraAngles,
  validateLlmCameraMoves,
  recommendCameraAnglesWithLlm,
  sampleCameraTransformAt,
  normalizeCameraAngle,
  upsertCameraAngle,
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

test('prevents opening zoom crowding and spans longer single-breath sentences continuously', () => {
  // Simulate a 58s Reel like cutline-edited (4).mp4 with closely-spaced opening lines and a ~9s single-breath arc
  const cues = [
    {start: 0.1, end: 2.3, text: 'Sunday raat ko neend nahi aati'},
    {start: 2.35, end: 4.1, text: 'aur Monday subah uthne ka mann nahi karta'},
    {start: 4.3, end: 6.8, text: 'Kyunki aap har weekend Dubai jaakar wapas aate ho.'},
    {start: 9.2, end: 12.0, text: 'Toh weekend aate hi hamara routine badal jaata hai,'},
    {start: 12.1, end: 15.2, text: 'aur pata chala raat ke ek baj gaye.'},
    {start: 16.5, end: 19.2, text: 'Dubai India se dedh ghanta peeche hai,'},
    {start: 19.3, end: 22.8, text: 'toh jab aap weekend pe ek-do ghante late sote ho'},
    {start: 22.9, end: 25.4, text: 'aapki body clock wahi time follow karti hai.'},
    {start: 39.0, end: 42.2, text: 'Fix simple hai bas ek rule follow karo.'},
  ];

  const breathUnits = groupBreathUnits(cues, [{start: 0, end: 58}], 58);
  const longBreath = breathUnits.find(u => u.start >= 16 && u.duration >= 8);
  assert.ok(longBreath, 'multi-cue connected breath should group into one ~8.9s unit');
  assert.equal(longBreath.cueCount, 3);

  const angles = planSpeakerCameraAngles({
    duration: 58,
    cues,
    peaks: [0.6, 2.5, 4.9, 10.5, 18.0, 40.0],
  });

  const openingMoves = angles.filter(a => a.start < 8.0);
  assert.ok(openingMoves.length <= 1, `expected <=1 move in opening 0-8s, got ${openingMoves.length}`);
  assert.ok(angles.some(a => a.end - a.start >= 6.5), 'should include continuous long single-breath glide (>6.5s)');
  for (let i = 1; i < angles.length; i++) {
    assert.ok(angles[i].start - angles[i - 1].end >= 2.75, 'consecutive spans on long clip need >=2.8s breathing room');
  }

  // LLM validation also preserves long breath moves up to 14s while rejecting opening clusters
  const llmMoves = validateLlmCameraMoves([
    {start: 0.2, end: 2.8, zoom: 1.09, emotion: 'Hook', reason: 'Opening'},
    {start: 4.5, end: 7.2, zoom: 1.10, emotion: 'Twist', reason: 'Second move inside 8s window'},
    {start: 16.4, end: 25.5, zoom: 1.08, driftZoom: 0.022, easeSeconds: 1.15, emotion: 'Explanation', reason: 'Long single breath'},
  ], {duration: 58, segments: [{start: 0, end: 58}], cues});
  assert.equal(llmMoves.filter(m => m.start < 8).length, 1);
  assert.ok(llmMoves.some(m => m.end - m.start >= 8.5), 'long breath LLM move up to 14s is preserved');
});

test('manual camera span helpers support arbitrary timestamps, framing, and overlap resolution', () => {
  const custom = normalizeCameraAngle({start: 12.2, end: 24.7, zoom: 1.28, driftZoom: 0.04, panX: -0.12, panY: 0.08, easeSeconds: 1.5, reason: 'Face close-up'}, 58, {manual: true});
  assert.equal(custom.start, 12.2);
  assert.equal(custom.end, 24.7);
  assert.equal(custom.zoom, 1.28);
  assert.equal(custom.panX, -0.12);
  assert.equal(custom.manual, true);

  // Inserting a span overlapping [10..20] trims/splits colliding span cleanly without duplicates
  let list = upsertCameraAngle([], {start: 10, end: 20, zoom: 1.1, reason: 'Base'}, {duration: 58});
  list = upsertCameraAngle(list, {start: 13, end: 16, zoom: 1.25, reason: 'Punch'}, {duration: 58});
  assert.equal(list.length, 3);
  assert.deepEqual(list.map(a => [a.start, a.end]), [[10, 13], [13, 16], [16, 20]]);

  // Editing an existing span replaces it cleanly
  list = upsertCameraAngle(list, {start: 12.5, end: 17.5, zoom: 1.3, reason: 'Longer punch'}, {duration: 58, replaceIndex: 1});
  assert.deepEqual(list.map(a => [a.start, a.end]), [[10, 12.5], [12.5, 17.5], [17.5, 20]]);
});
