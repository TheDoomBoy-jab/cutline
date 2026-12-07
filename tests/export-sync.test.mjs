import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {exportFilter, exportAudioFilter} from '../creator-studio/cut-plan.js';
const available = spawnSync('ffmpeg', ['-version']).status === 0;
test('rendered video and voice stay on the same clock across cuts, camera slices and speed changes', {skip:!available}, () => {
  const dir=mkdtempSync(join(tmpdir(),'cutline-sync-'));
  const run=(args)=>{const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error',...args],{encoding:'utf8',timeout:60000});assert.equal(r.status,0,r.stderr);};
  try {
    const input=join(dir,'input.mp4');
    run(['-f','lavfi','-i','testsrc2=size=90x160:rate=30:duration=8','-f','lavfi','-i','sine=frequency=800:sample_rate=48000:duration=8','-c:v','libx264','-c:a','aac',input]);
    const segments=[{start:0,end:2.13},{start:3.17,end:8}];
    const angles=[{start:0.2,end:7.9,zoom:1.2,panX:0.03,panY:0,easeSeconds:0.55}];
    for(const speed of [0.5,1,1.25,1.5,2]) {
      const expected=6.96/speed, output=join(dir,`${speed}.mp4`);
      run(['-i',input,'-filter_complex',exportFilter(segments,speed,angles,{width:90,height:160})+';'+exportAudioFilter(segments,speed),'-map','[outv]','-map','[outa]','-t',String(expected),'-c:v','libx264','-c:a','aac',output]);
      const probe=spawnSync('ffprobe',['-v','error','-show_streams','-of','json',output],{encoding:'utf8'});
      const streams=JSON.parse(probe.stdout).streams;
      const v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio');
      assert.ok(Math.abs(+v.duration-expected)<0.075,`video ${speed}: ${v.duration} vs ${expected}`);
      assert.ok(Math.abs(+a.duration-expected)<0.04,`audio ${speed}: ${a.duration} vs ${expected}`);
      assert.ok(Math.abs(+v.duration-+a.duration)<0.075,`drift at ${speed}`);
      // Frame count must match sped-up duration, not the original eight seconds.
      assert.ok(Math.abs(+v.nb_frames-expected*30)<2);
    }
  } finally {rmSync(dir,{recursive:true,force:true});}
});
