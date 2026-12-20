import test from 'node:test';
import assert from 'node:assert/strict';
import {createPreviewVolume,volumeGain,volumePercent} from '../creator-studio/preview-volume.js';
import {musicAudioTrimFilter} from '../creator-studio/music-window.js';
test('fractional volume labels and exported gain preserve 2.5% and 7.5%',()=>{
 for(const [gain,label] of [[.025,'2.5%'],[.075,'7.5%'],[1.5,'150%'],[2,'200%']]){
  assert.equal(volumePercent(gain),label);
  assert.ok(musicAudioTrimFilter({volume:gain}).includes(`volume=${gain.toFixed(3)}`));
 }
 assert.equal(volumeGain(3),2);assert.equal(volumeGain(-1),0);
});
test('preview amplification uses one GainNode per element and leaves HTML volume valid',()=>{
 let sources=0;const gains=[];
 class Context {state='running';currentTime=0;destination={};createMediaElementSource(){sources++;return {connect(){},disconnect(){}};}createGain(){return {gain:{setTargetAtTime(v){gains.push(v);}},connect(){},disconnect(){}};}}
 const mixer=createPreviewVolume(Context), video={};mixer.set(video,.075);
 // Up to 100% stays on HTML volume: Web Audio routing would put the voice behind the picture.
 assert.equal(sources,0);assert.equal(video.volume,.075);
 mixer.set(video,2);mixer.set(video,.5);
 assert.equal(sources,1);assert.equal(video.volume,1);assert.deepEqual(gains,[2,.5]);mixer.remove(video);
});
