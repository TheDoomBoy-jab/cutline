import test from 'node:test';
import assert from 'node:assert/strict';
import {editedCaptions,subtitleFile,makePack} from '../creator-studio/finish.js';
import {unzipSync} from '../creator-studio/vendor/fflate/browser.js';
test('captions and posting pack follow the edited timeline',()=>{
  const cues=editedCaptions([{start:.5,end:3.5,text:'Hello'}],[{start:0,end:1},{start:3,end:4}]);
  assert.deepEqual(cues,[{start:.5,end:1,text:'Hello'},{start:1,end:1.5,text:'Hello'}]);
  const files=unzipSync(makePack(new Uint8Array([1]),new Uint8Array([2]),cues,'Post'));
  assert.equal(new TextDecoder().decode(files['captions.srt']),subtitleFile(cues));
  assert.match(subtitleFile(cues),/00:00:01,500/);
});
