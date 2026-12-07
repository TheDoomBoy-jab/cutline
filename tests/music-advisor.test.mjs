import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMusicBrief, extractTrendingSounds} from '../creator-studio/music-advisor.js';

test('buildMusicBrief matches BPM and volume to pacing and voiceover status', () => {
  const voiceFast = buildMusicBrief({niche: 'Developer education', pacingStyle: 'fast', cutsPer10Seconds: 5.2, audioStatus: 'audible'});
  assert.equal(voiceFast.bpmRange, '125–145 BPM');
  assert.equal(voiceFast.recommendedMusicVolume, 0.18);
  assert.match(voiceFast.role, /12–20%/);

  const silentSlow = buildMusicBrief({niche: 'Travel aesthetic', pacingStyle: 'slow', cutsPer10Seconds: 1.0, audioStatus: 'no-track'});
  assert.equal(silentSlow.bpmRange, '75–98 BPM');
  assert.equal(silentSlow.recommendedMusicVolume, 0.75);
});

test('extractTrendingSounds ranks extracted Reel audio by views', () => {
  const sounds = extractTrendingSounds([
    {url: 'https://www.instagram.com/reel/A/', views: 1000, audio: {title: 'Track A', artist: 'Artist 1'}},
    {url: 'https://www.instagram.com/reel/B/', views: 50000, audio: {title: 'Track B', artist: 'Artist 2'}},
    {url: 'https://www.instagram.com/reel/C/', views: 2000, audio: null},
  ]);
  assert.equal(sounds.length, 2);
  assert.equal(sounds[0].title, 'Track B');
});

test('song advisor sends video evidence and validates model suggestions', async () => {
  const {recommendSongs}=await import('../creator-studio/music-advisor.js');
  let sent;
  const result=await recommendSongs({context:{transcript:'A quiet walk in the rain',mood:'nostalgic'},frame:'data:image/jpeg;base64,test',fetchImpl:async(url,init)=>{
    sent=JSON.parse(init.body);return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({summary:'Quiet, reflective clip',songs:[{title:'Example',artist:'Artist',reason:'Gentle backing for the quiet pacing'},{title:42}]})}}]})};
  }});
  assert.equal(result.songs.length,1);
  assert.match(sent.messages[1].content[0].text,/nostalgic/);
  assert.equal(sent.messages[1].content[1].type,'image_url');
  await assert.rejects(recommendSongs({fetchImpl:async()=>({ok:true,json:async()=>({choices:[{message:{content:'not json'}}]})})}),/unreadable/);
  await assert.rejects(recommendSongs({fetchImpl:async()=>({ok:false,json:async()=>({error:{message:'Unavailable'}})})}),/Unavailable/);
});

test('song advisor uses the selected-provider completion without contacting the server proxy', async()=>{
 const {recommendSongs}=await import('../creator-studio/music-advisor.js');
 const result=await recommendSongs({context:{mood:'calm'},fetchImpl:()=>assert.fail('Unexpected server request'),complete:async(messages)=>{
  assert.match(messages[1].content[0].text,/calm/);
  return JSON.stringify({summary:'Calm',songs:[{title:'Song',artist:'Artist',reason:'Gentle pacing'}]});
 }});
 assert.equal(result.songs[0].title,'Song');
});
