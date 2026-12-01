import test from 'node:test';
import assert from 'node:assert/strict';
import {selectQuietCuts} from '../creator-studio/cut-plan.js';
import {compareReviews} from '../creator-studio/reel-compare.js';

test('automatic selection preserves the budget and skips movement, insufficient evidence, and manual expansions', () => {
  const cuts = [
    {start: .5, end: 1, enabled: true},
    {start: 2, end: 3, enabled: false},
    {start: 4, end: 5.5, enabled: false},
    {start: 6, end: 7, enabled: false},
    {start: 8, end: 8.75, enabled: false},
    {start: 9, end: 9.5, enabled: false},
  ];
  const silent = [
    {start: 1.9, end: 3.1}, {start: 4, end: 5.5}, {start: 6, end: 7},
    {start: 8, end: 8.8}, {start: 9.1, end: 9.5},
  ];
  const motion = Array.from({length: 35}, (_, i) => ({at: (i + 1) / 4, difference: i === 19 ? 20 : 1}))
    .filter(point => point.at !== 6.5);
  assert.deepEqual(selectQuietCuts({cuts, duration: 10, silent, frames:{sampleInterval:.25,motion}, removalFraction:.2}), [1]);
  assert.equal(cuts[1].enabled, false, 'selection does not modify the source edit');
});

test('comparison exposes unavailable audio and avoids a cadence delta across analyzers', () => {
  const original = {source:'browser', duration:12, telemetry:{cutsPer10s:2},
    audioMeasured:true, opening:{signals:[{label:'Opening quiet', value:'0.80s'}]},
    verdict:{action:'Review the opening.'}};
  const revised = {source:'batch-service', duration:10, telemetry:{cutsPer10s:3},
    verdict:{action:'Listen to the opening.'}};
  const [duration, cuts, quiet] = compareReviews(original, revised);
  assert.equal(duration.change, '-2.00s');
  assert.equal(cuts.change, 'Different analyzers');
  assert.equal(quiet.revised, 'Unavailable');
  assert.equal(compareReviews(original, {...revised, source:'browser'})[1].change, '+1.00');
});
