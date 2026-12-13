import test from 'node:test';
import assert from 'node:assert/strict';
import {scenesFromCuts, choosePayoffPattern, payoffFirstPlan} from '../creator-studio/judge-plan.js';

test('scenes come from measured cuts and merge flicker', () => {
  assert.deepEqual(scenesFromCuts([{at: 3.1}, {at: 3.3}, {at: 6.05}], 9.07), [
    {start: 0, end: 3.1}, {start: 3.1, end: 6.05}, {start: 6.05, end: 9.07}]);
  assert.deepEqual(scenesFromCuts([], 5), [{start: 0, end: 5}]);
  assert.deepEqual(scenesFromCuts([{at: 4.8}], 5), [{start: 0, end: 5}]);
});

test('payoff-first pattern is chosen by its opening beat, not a fixed id', () => {
  const patterns = [
    {id: 'a', name: 'Constraint', beats: [{at: 0, label: 'State the constraint'}]},
    {id: 'b', name: 'Lead with it', beats: [{at: 0, label: 'Show the surprising outcome'}]},
  ];
  assert.equal(choosePayoffPattern(patterns).id, 'b');
  assert.equal(choosePayoffPattern([patterns[0]]), null);
  assert.equal(choosePayoffPattern(undefined), null);
});

test('plan moves the last scene first and describes it from measurements', () => {
  const plan = payoffFirstPlan([{start: 0, end: 3}, {start: 3, end: 6}, {start: 6, end: 9}],
    {id: 'b', name: 'Lead with it', beats: [{at: 0, label: 'Show the outcome'}]});
  assert.deepEqual(plan.segments.map(s => s.start), [6, 0, 3]);
  assert.match(plan.change, /0:06–0:09/);
  assert.equal(payoffFirstPlan([{start: 0, end: 9}], {beats: [{at: 0, label: 'x'}]}), null);
});
