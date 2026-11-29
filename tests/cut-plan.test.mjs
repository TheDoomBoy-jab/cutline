import test from 'node:test';
import assert from 'node:assert/strict';
import {retainedSegments, suggestCuts} from '../creator-studio/cut-plan.js';

test('overlapping cuts merge without repeating retained footage', () => {
  assert.deepEqual(retainedSegments(10, [
    {start:4,end:7,enabled:true}, {start:2,end:5,enabled:true},
    {start:8,end:9,enabled:false},
  ]), [{start:0,end:2},{start:7,end:10}]);
});

test('full removal, invalid boundaries and disabled cuts remain safe', () => {
  assert.deepEqual(retainedSegments(10,[{start:-2,end:12,enabled:true}]),[]);
  assert.deepEqual(retainedSegments(10,[{start:NaN,end:3,enabled:true}]),[{start:0,end:10}]);
  assert.deepEqual(retainedSegments(0,[]),[]);
});

test('quiet interval suggestions preserve padding and require selection', () => {
  assert.deepEqual(suggestCuts([{start:1,end:3},{start:4,end:4.2}],5,1,.15),
    [{start:1.15,end:2.85,enabled:false}]);
});
