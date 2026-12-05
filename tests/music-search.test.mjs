import test from 'node:test';
import assert from 'node:assert/strict';
import {waitForMusicSearch} from '../creator-studio/music-search.js';

test('slow searches survive a transient poll failure and finish with results',async()=>{
  let time=0, polls=0;
  const result=await waitForMusicSearch({jobId:'job',auth:'Bearer test',now:()=>time,
    delay:async ms=>{time+=ms;},intervalMs:2500,timeoutMs:20000,
    request:async(_url,options)=>{
      assert.equal(JSON.parse(options.body).jobId,'job');
      polls++;
      if(polls===2) throw Error('temporary connection loss');
      return {ok:true,json:async()=>polls<4?{state:'searching'}:{state:'ready',kind:'search',tracks:[{title:'Track'}]}};
    },
  });
  assert.equal(result.tracks[0].title,'Track');
  assert.equal(polls,4);
  assert.equal(time,10000);
});

test('expired search jobs fail immediately instead of waiting for the deadline',async()=>{
  let time=0;
  await assert.rejects(waitForMusicSearch({jobId:'job',auth:'Bearer test',now:()=>time,
    delay:async ms=>{time+=ms;},request:async()=>({ok:false,status:404,json:async()=>({error:'Music job expired.'})})}),
  /Music job expired/);
  assert.equal(time,2500);
});
