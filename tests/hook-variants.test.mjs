import test from 'node:test';
import assert from 'node:assert/strict';
import {generateHookVariants} from '../creator-studio/hook-variants.js';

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
