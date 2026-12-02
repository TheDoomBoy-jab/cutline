import test from 'node:test';
import assert from 'node:assert/strict';
import {generateHookVariants} from '../creator-studio/hook-variants.js';
import {exportFilter} from '../creator-studio/cut-plan.js';

test('generateHookVariants produces up to 3 distinct opening cut plans from measured evidence', () => {
  assert.deepEqual(generateHookVariants({duration: 1}), []);

  const variants = generateHookVariants({
    duration: 18.4,
    audio: {silent: [{start: 0, end: 1.1}, {start: 6.2, end: 7.0}]},
    frames: {cuts: [1.85, 5.4, 9.2]},
  });
  assert.equal(variants.length, 3);
  assert.equal(variants[0].id, 'tight-start');
  assert.equal(variants[0].cuts[0].end, 1.1);
  assert.equal(variants[1].id, 'jump-to-motion');
  assert.equal(variants[1].cuts[0].end, 1.85);
  assert.equal(variants[2].id, 'tight-pace');
  assert.equal(variants[2].cuts.length, 2);
});

test('exportFilter applies setpts speed scaling only when speed != 1', () => {
  const normal = exportFilter([{start: 0, end: 5}], 1);
  assert.doesNotMatch(normal, /setpts=PTS\//);
  const fast = exportFilter([{start: 0, end: 5}], 1.25);
  assert.match(fast, /setpts=PTS-STARTPTS,setpts=PTS\/1\.25/);
});
