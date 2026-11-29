import test from 'node:test';
import assert from 'node:assert/strict';
import {assessOpening} from '../creator-studio/opening-analysis.js';
import {createOutcomeRecord} from '../creator-studio/outcome-record.js';

test('opening observations remain unavailable without measured media', () => {
  assert.equal(assessOpening({duration:18,audio:null,frames:null}),null);
});

test('opening observations report measured gaps without a retention probability', () => {
  const result=assessOpening({duration:18,audio:{silent:[{start:0,end:.8}],peaks:[1.2]},frames:{cuts:[{at:2}],motion:[{at:.5,difference:2}]}});
  assert.equal(result.predictionAvailable,false);
  assert.match(result.assessment,/concern/);
  assert.equal(result.signals[0].value,'0.80s');
});

test('outcome records require a source and reject invalid measurements', () => {
  const inputs={sourceId:'video:1',analyzedAt:'2026-11-30T00:00:00Z',editPlan:{cuts:[]},opening:{assessment:'No measured opening concerns'}};
  assert.equal(createOutcomeRecord(inputs).outcome,null);
  assert.throws(()=>createOutcomeRecord({...inputs,outcome:{source:'creator-import',measuredAtHours:24,metrics:{reach:-1}}}));
});
