// Frame and audio analysis runs entirely in the current browser. All values are editorial heuristics.
export function analyzeLevels(samples, sampleRate, threshold = 0.018) {
  const windowSize = Math.max(1, Math.floor(sampleRate * 0.05));
  const levels = [];
  let peak = 0, clipped = 0;
  for (let i = 0; i < samples.length; i += windowSize) {
    let sum = 0;
    const end = Math.min(i + windowSize, samples.length);
    for (let j = i; j < end; j++) { const v = samples[j]; sum += v * v; peak = Math.max(peak, Math.abs(v)); if (Math.abs(v) >= 0.999) clipped++; }
    levels.push({at:i / sampleRate, rms:Math.sqrt(sum / (end - i))});
  }
  const silent = []; let start = null;
  for (let i = 0; i <= levels.length; i++) {
    const quiet = i < levels.length && levels[i].rms < threshold;
    if (quiet && start === null) start = levels[i].at;
    if (!quiet && start !== null) { const end = i < levels.length ? levels[i].at : samples.length / sampleRate; if (end - start >= 0.3) silent.push({start,end}); start = null; }
  }
  const peaks = [];
  for(let i=2;i<levels.length-2;i++){const local=levels[i].rms;const prev=(levels[i-1].rms+levels[i-2].rms)/2;if(local>0.06&&local>prev*1.7&&local>=levels[i+1].rms&&(!peaks.length||levels[i].at-peaks.at(-1)>0.18))peaks.push(levels[i].at)}
  // A whole quiet track gives us no audible reference for suggesting individual cuts.
  const status = !levels.length ? 'unverified' : peak === 0 ? 'silent' :
    levels.every(level => level.rms < threshold) ? 'low-level' : 'audible';
  return {status, silent:status === 'audible' ? silent : [], peaks, peak, clipped, levels};
}

export async function analyzeAudio(file) {
  const context = new (window.AudioContext || window.webkitAudioContext)();
  try { const buffer = await context.decodeAudioData(await file.arrayBuffer()); const mono = new Float32Array(buffer.length); for(let c=0;c<buffer.numberOfChannels;c++){const source=buffer.getChannelData(c);for(let i=0;i<mono.length;i++)mono[i]=Math.max(mono[i],Math.abs(source[i]))} return analyzeLevels(mono,buffer.sampleRate); }
  finally { await context.close(); }
}

export async function reviewAudio(file) {
  try {
    const audio = await analyzeAudio(file);
    if (audio.levels.length) return {audio, audioStatus:audio.status};
  } catch { /* Video frames can still be reviewed. */ }
  const {hasOnlyVideoTracks} = await import('./audio-track.js');
  return {audio:null, audioStatus:await hasOnlyVideoTracks(file) ? 'no-track' : 'unverified'};
}

export async function analyzeFrames(video, duration, onProgress = () => {}, signal) {
  const canvas=document.createElement('canvas');canvas.width=48;canvas.height=48;const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const times=[];const step=Math.max(.35,duration/110);for(let t=0;t<duration;t+=step)times.push(t);
  const cuts=[],motion=[];let previous=null,previousRgb=null;for(let i=0;i<times.length;i++){
    signal?.throwIfAborted();await seek(video,times[i]);signal?.throwIfAborted();ctx.drawImage(video,0,0,48,48);const data=ctx.getImageData(0,0,48,48).data;const current=new Uint8Array(48*48),rgb=new Uint8Array(48*48*3);for(let p=0;p<current.length;p++){const j=p*4;current[p]=(data[j]*.21+data[j+1]*.72+data[j+2]*.07)|0;rgb[p*3]=data[j];rgb[p*3+1]=data[j+1];rgb[p*3+2]=data[j+2]}
    if(previous){let difference=0,colour=0;for(let p=0;p<current.length;p++)difference+=Math.abs(current[p]-previous[p]);for(let p=0;p<rgb.length;p++)colour+=Math.abs(rgb[p]-previousRgb[p]);difference/=current.length;colour/=rgb.length;motion.push({at:times[i],difference});/* Colour catches scene changes between shots of similar brightness. */const change=Math.max(difference,colour);if(change>24)cuts.push({at:times[i],difference:Math.round(change)})}previous=current;previousRgb=rgb;onProgress(Math.round((i+1)/times.length*100));
  }return {cuts,motion,sampleInterval:step};
}
// A video that has just loaded can report a ready frame it has not painted yet, which reads as
// black and looks like a scene change. Moving a hair away makes the browser do a real seek.
function seek(video,time){if(Math.abs(video.currentTime-time)<.001)time+=.01;return new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{cleanup();reject(new Error('Video seeking timed out'))},8000);const cleanup=()=>{clearTimeout(timeout);video.removeEventListener('seeked',done);video.removeEventListener('error',failed)};const done=()=>{cleanup();resolve()};const failed=()=>{cleanup();reject(new Error('Video could not be decoded'))};video.addEventListener('seeked',done,{once:true});video.addEventListener('error',failed,{once:true});video.currentTime=Math.min(time,Math.max(0,video.duration-.01))})}

export function findingsFrom({audio,frames,duration}){const out=[];if(audio){const opening=audio.silent.find(s=>s.start<.1);if(opening&&opening.end>=.5)out.push({at:0,title:'Opening audio gap',detail:`Audio remains quiet for ${opening.end.toFixed(2)}s. Consider beginning closer to the first sound.`,source:'WebAudio'});for(const gap of audio.silent.filter(s=>s.start>.1&&s.end-s.start>=1).slice(0,5))out.push({at:gap.start,title:'Long quiet interval',detail:`A ${(gap.end-gap.start).toFixed(2)}s quiet interval may be intentional; review its visual context.`,source:'WebAudio'});if(audio.clipped>0)out.push({at:0,title:'Possible clipped audio',detail:`${audio.clipped} samples reached full scale. Listen for distortion.`,source:'WebAudio'})}if(frames){const points=[0,...frames.cuts.map(c=>c.at),duration];for(let i=1;i<points.length;i++){const gap=points[i]-points[i-1];if(gap>=4)out.push({at:points[i-1],title:'Long stretch without a detected cut',detail:`No strong frame change detected for ${gap.toFixed(1)}s. Camera movement may still be present.`,source:'Frame sampling'})}if(frames.cuts.length===0)out.push({at:0,title:'No detected scene changes',detail:'The sampled frames showed no strong scene boundary. This is a heuristic, not a judgment of quality.',source:'Frame sampling'})}return out.sort((a,b)=>a.at-b.at)}

export function summarizeTelemetry({audio,frames,duration}){
  if(!Number.isFinite(duration)||duration<=0)return null;
  const cuts=frames?.cuts??[];
  const points=[0,...cuts.map(c=>c.at).filter(t=>t>0&&t<duration),duration];
  const shots=[];
  for(let i=1;i<points.length;i++)shots.push(points[i]-points[i-1]);
  shots.sort((a,b)=>a-b);
  const medianShotSeconds=shots.length?shots[Math.floor(shots.length/2)]:duration;
  const maxStaticSeconds=shots.length?shots[shots.length-1]:duration;
  const peakDbfs=audio&&audio.peak>0?Number((20*Math.log10(audio.peak)).toFixed(1)):null;
  const cutsPer10s=Number(((cuts.length/duration)*10).toFixed(2));
  const bucketSeconds=Math.max(2,Math.min(5,duration/6));
  const cadence=[];
  for(let start=0;start<duration;start+=bucketSeconds){
    const end=Math.min(duration,start+bucketSeconds);
    const count=cuts.filter(c=>c.at>=start&&c.at<end).length;
    cadence.push({at:start,end,count});
  }
  return {medianShotSeconds:Number(medianShotSeconds.toFixed(2)),maxStaticSeconds:Number(maxStaticSeconds.toFixed(2)),peakDbfs,cutsPer10s,cadence};
}
