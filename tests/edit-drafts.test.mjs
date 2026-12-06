import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreLegacyDraft} from '../creator-studio/edit-drafts.js';
import {validateOutcome, describeOutcome} from '../creator-studio/edit-versions.js';
import {createEditHistory} from '../creator-studio/edit-history.js';

test('legacy drafts migrate without losing defaults and reject incomplete records', () => {
  const restored = restoreLegacyDraft({cuts:[],cues:[],copy:'My post',burn:false}, {speed:'1.1',cameraAngles:[],musicOffset:3});
  assert.equal(restored.postCopy,'My post'); assert.equal(restored.speed,'1.1');
  assert.equal(restored.musicOffset,3); assert.equal(restored.burn,false);
  assert.throws(() => restoreLegacyDraft({cuts:[]}, {}), /incomplete/);
});
test('undo restores protected phrases and caption review markers', () => {
  const history = createEditHistory();
  const original = {keepPhrases:'important detail', protectCaptions:false, cues:[{text:'hello',reviewed:true}]};
  history.push(original);
  original.cues[0].reviewed=false;
  const restored=history.undo({}).snapshot;
  assert.equal(restored.keepPhrases,'important detail');
  assert.equal(restored.protectCaptions,false);
  assert.equal(restored.cues[0].reviewed,true);
});
test('outcomes reject fake zero defaults, fractions, negatives and nonfinite data', () => {
  const valid={reach:100,plays:150,saves:4,shares:2,hours:24};
  for (const value of [NaN,Infinity,-1,.5,undefined]) assert.throws(()=>validateOutcome({...valid,reach:value}));
  assert.throws(()=>validateOutcome({...valid,hours:0}));
  assert.match(describeOutcome(validateOutcome(valid)), /6.0 saves/);
  assert.match(describeOutcome(validateOutcome({...valid,reach:0})), /unavailable/);
  assert.match(describeOutcome(validateOutcome(valid)), /does not prove/);
});
