import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {exportFilter, exportAudioFilter} from '../creator-studio/cut-plan.js';
import {partArgs, joinArgs, concatList} from '../creator-studio/take-plan.js';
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

// Flash + beep every second; after merging, each flash and its beep must still line up.
function markerOffsets(run, file) {
  const frames = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', 'scale=4:4,format=gray', '-f', 'rawvideo', '-'], {maxBuffer: 1 << 26}).stdout;
  const pcm = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], {maxBuffer: 1 << 28}).stdout;
  const lum = i => frames[i * 16 + 5], flashes = [], beeps = [];
  for (let i = 1; i < frames.length / 16; i++) if (lum(i) > 128 && lum(i - 1) <= 128) flashes.push(i / 30);
  const samples = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length >> 2), w = 240;
  let prev = 0;
  for (let i = 0; i + w <= samples.length; i += w) {
    let peak = 0; for (let j = i; j < i + w; j++) peak = Math.max(peak, Math.abs(samples[j]));
    if (peak > .3 && prev <= .3) beeps.push(i / 48000);
    prev = peak;
  }
  return flashes.map(t => beeps.reduce((best, b) => Math.abs(b - t) < Math.abs(best) ? b - t : best, Infinity));
}
test('smart merge keeps voice on the picture across many clips (no growing lag)', {skip:!available}, () => {
  const dir=mkdtempSync(join(tmpdir(),'cutline-merge-sync-'));
  const run=(args)=>{const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{encoding:'utf8',timeout:120000});assert.equal(r.status,0,r.stderr);};
  try {
    const input=join(dir,'clip.mp4');
    // 29.97 fps and 44.1 kHz AAC, like a phone clip, so nothing lines up by luck.
    run(['-f','lavfi','-i',"color=black:size=48x80:rate=30000/1001:duration=12,drawbox=c=white:t=fill:enable='between(mod(t\\,1)\\,0.5\\,0.6)'",
      '-f','lavfi','-i',"aevalsrc='if(between(mod(t\\,1)\\,0.5\\,0.6)\\,0.8*sin(2*PI*1000*t)\\,0)':s=44100:d=12",'-c:v','libx264','-c:a','aac','-shortest',input]);
    const keep=[{start:0.21,end:3.13},{start:4.71,end:9.02},{start:9.37,end:11.9}];
    const parts=[];
    for(let i=0;i<8;i++){parts.push(join(dir,`part${i}.mov`));run(partArgs({input,output:parts[i],keep,width:48,height:80}));}
    writeFileSync(join(dir,'parts.txt'),concatList(parts));
    const merged=join(dir,'merged.mp4');
    run(joinArgs({list:join(dir,'parts.txt'),output:merged}));
    const offsets=markerOffsets(run,merged);
    assert.ok(offsets.length>=70,`found ${offsets.length} markers`);
    for(const [i,o] of offsets.entries()) assert.ok(Math.abs(o)<0.045,`marker ${i}: audio off by ${(o*1000).toFixed(0)} ms`);
  } finally {rmSync(dir,{recursive:true,force:true});}
});

// No AAC noise substitution (aac_pns): decoders fill it with random noise, so it never repeats exactly.
test('smart merge picks the same frames and sound whether or not it skips ahead, and when a clip is split at a cut', {skip:!available}, () => {
  const dir=mkdtempSync(join(tmpdir(),'cutline-merge-seek-'));
  const run=(args)=>{const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{encoding:'utf8',timeout:120000,maxBuffer:1<<28});assert.equal(r.status,0,r.stderr);return r.stdout;};
  try {
    const input=join(dir,'clip.mp4'), size={width:96,height:160};
    run(['-f','lavfi','-i','testsrc2=size=96x160:rate=30000/1001:duration=8','-f','lavfi','-i','anoisesrc=r=44100:d=8:seed=3:a=0.3',
      '-c:v','libx264','-bf','3','-g','90','-c:a','aac','-aac_pns','0',input]);
    const keep=[{start:3.217,end:4.9},{start:5.6,end:6.81}];
    const args=partArgs({input,output:join(dir,'seek.mov'),keep,...size});
    assert.deepEqual(args.slice(0,2),['-ss','2']);
    run(args);
    // The same cut with the whole clip decoded from its first frame.
    const whole=[...args.slice(2,-1),join(dir,'whole.mov')];
    const filter=whole.indexOf('-filter_complex')+1;
    whole[filter]=whole[filter].replace(/trim=start=([\d.]+):end=([\d.]+),(a?)setpts=PTS-[\d.]+/g,
      (_,s,e,a)=>`trim=start=${(+s+2).toFixed(3)}:end=${(+e+2).toFixed(3)},${a}setpts=PTS-${(+s+2).toFixed(3)}`);
    run(whole);
    const hash=(file,stream)=>run(['-i',file,'-map','0:'+stream,'-f','md5','-']);
    for(const stream of ['v','a']) assert.equal(hash(join(dir,'seek.mov'),stream),hash(join(dir,'whole.mov'),stream),stream);
    const split=keep.map((k,i)=>{const output=join(dir,`split${i}.mov`);run(partArgs({input,output,keep:[k],...size}));return output;});
    for(const [name,files] of [['one',[join(dir,'seek.mov')]],['two',split]]){
      writeFileSync(join(dir,name+'.txt'),concatList(files));
      run(joinArgs({list:join(dir,name+'.txt'),output:join(dir,name+'.mp4')}));
    }
    assert.equal(hash(join(dir,'one.mp4'),'a'),hash(join(dir,'two.mp4'),'a'));
    assert.deepEqual(partArgs({input:'clip.webm',output:'p.mov',keep,...size}).slice(0,2),['-i','clip.webm']);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
