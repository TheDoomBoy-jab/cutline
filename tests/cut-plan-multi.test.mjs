import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestAllCuts, applyCutSuggestions, editedTimeFromSource, sourceTimeFromEdited} from '../creator-studio/cut-plan.js';

test('suggestAllCuts combines quiet, opening, and static suggestions and merges overlaps', () => {
  const cuts = suggestAllCuts({
    duration: 20,
    silent: [{start: 0, end: 0.9}, {start: 5.0, end: 6.4}],
    frames: {
      sampleInterval: 0.5,
      motion: [
        {at: 5.5, difference: 2},
        {at: 6.0, difference: 2},
        {at: 6.5, difference: 2},
        {at: 7.0, difference: 2},
        {at: 7.5, difference: 2},
        {at: 8.0, difference: 2},
        {at: 8.5, difference: 25},
      ],
    },
  });

  assert.equal(cuts.length, 2);
  assert.equal(cuts[0].start, 0);
  assert.equal(cuts[0].end, 0.9);
  assert.match(cuts[0].reason, /Opening lead-in/);
  assert.equal(cuts[1].start, 5.15);
  assert.equal(cuts[1].end, 7.85);
  assert.match(cuts[1].reason, /Quiet pause/);
  assert.match(cuts[1].reason, /Static shot/);

  const applied = applyCutSuggestions(cuts, 20, 0.35);
  assert.equal(applied, 2);
  assert.ok(cuts.every(c => c.enabled));
});

test('editedTimeFromSource and sourceTimeFromEdited map across cuts and speed', () => {
  const segments = [{start: 2, end: 10}, {start: 14, end: 24}]; // 18s retained
  assert.equal(editedTimeFromSource(6, segments, 1), 4);
  assert.equal(editedTimeFromSource(16, segments, 2), 5); // (8 + 2) / 2
  assert.equal(sourceTimeFromEdited(5, segments, 2), 16);
});
