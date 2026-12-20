import test from 'node:test';
import assert from 'node:assert/strict';
import {waitForMusicSearch, waitForMusicPreparation} from '../creator-studio/music-search.js';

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
  assert.equal(time,450);
});

test('preparation survives transient poll timeouts and surfaces real worker failures',async()=>{
  let time=0, polls=0;
  const ready=await waitForMusicPreparation({jobId:'prep-1',auth:'Bearer test',now:()=>time,
    delay:async ms=>{time+=ms;},intervalMs:2500,timeoutMs:20000,
    request:async()=>{
      polls++;
      if(polls===2) throw Object.assign(Error('signal timed out'),{name:'TimeoutError'});
      return {ok:true,json:async()=>polls<4?{state:'preparing'}:{state:'ready',downloadUrl:'https://worker.test/clips/x',title:'Song'}};
    },
  });
  assert.equal(ready.downloadUrl,'https://worker.test/clips/x');
  assert.equal(polls,4);

  time=0;
  await assert.rejects(waitForMusicPreparation({jobId:'prep-2',auth:'Bearer test',now:()=>time,
    delay:async ms=>{time+=ms;},intervalMs:2500,timeoutMs:20000,
    request:async()=>({ok:true,json:async()=>({state:'failed',error:'Lucida did not deliver the selected track.'})}),
  }),/Lucida did not deliver the selected track/);
});

test('preparation forwards stage updates while polling', async () => {
  let time = 0, polls = 0;
  const stages = [];
  const ready = await waitForMusicPreparation({
    jobId: 'prep-stage',
    auth: 'Bearer test',
    now: () => time,
    delay: async ms => { time += ms; },
    intervalMs: 1000,
    timeoutMs: 10000,
    onProgress: (_elapsed, stage) => { if (stage) stages.push(stage); },
    request: async () => {
      polls++;
      if (polls === 1) return {ok: true, json: async () => ({state: 'preparing', stage: 'loading'})};
      if (polls === 2) return {ok: true, json: async () => ({state: 'preparing', stage: 'downloading'})};
      return {ok: true, json: async () => ({state: 'ready', downloadUrl: 'https://worker.test/clips/x', title: 'Song'})};
    },
  });
  assert.equal(ready.downloadUrl, 'https://worker.test/clips/x');
  assert.deepEqual(stages, ['loading', 'downloading']);
});

test('music search cancels immediately when user switches to another song', async () => {
  const controller = new AbortController();
  let polls = 0;
  const searchPromise = waitForMusicSearch({
    jobId: 'job-cancel',
    auth: 'Bearer test',
    signal: controller.signal,
    intervalMs: 5000,
    timeoutMs: 35000,
    request: async () => {
      polls++;
      return {ok: true, json: async () => ({state: 'searching'})};
    },
  });
  setTimeout(() => controller.abort(), 15);
  await assert.rejects(searchPromise, /cancelled/i);
  assert.equal(polls, 0);
});
