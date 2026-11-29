import test from 'node:test';
import assert from 'node:assert/strict';
import {createPolicy,addOutcome,recommend,parseOutcomes} from '../creator-studio/learning-policy.js';

test('outcome batches can be evaluated before committing the new policy',()=>{
  const original=createPolicy();
  const next=addOutcome(original,{id:'post-1',strategy:'trim-quiet',reach:200,followers:100});
  assert.equal(original.outcomes.length,0);
  assert.equal(next.version,2);
  assert.equal(next.strategies['trim-quiet'].rewardSum,2);
  assert.throws(()=>addOutcome(next,{id:'post-1',strategy:'trim-quiet',reach:300,followers:100}));
});

test('recommendation waits for support in every strategy',()=>{
  const policy=createPolicy();
  assert.equal(recommend(policy).ready,false);
  assert.deepEqual(parseOutcomes('id,strategy,reach,followers\na,preserve,25,100'),[{id:'a',strategy:'preserve',reach:25,followers:100}]);
});
