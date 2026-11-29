import {suggestCuts, retainedSegments, exportFilter} from './cut-plan.js';
import {summarizeTelemetry} from './analyzer.js';

export function setupEditor(state, video) {
  const root = document.createElement('section');
  root.className = 'editor panel';
  root.innerHTML = `<h2>Read the rhythm. Shape the cut.</h2>
    <p>Measured audio energy, sampled frame changes, and cut cadence. Click any graph to seek; shaded band marks the first 3 seconds.</p>
    <div class="telemetry-strip"></div>
    <label>Playhead <input class="scrub" type="range" min="0" step=".05" value="0"><output class="position">0.00s</output></label>
    <h3>Audio energy · RMS amplitude &amp; peak transients</h3><canvas class="audio-chart" width="1000" height="140" aria-label="Audio energy timeline"></canvas>
    <h3>Visual change · mean pixel difference &amp; scene cuts</h3><canvas class="motion-chart" width="1000" height="140" aria-label="Sampled visual change timeline"></canvas>
    <h3>Cut cadence · detected transitions per window</h3><canvas class="cadence-chart" width="1000" height="110" aria-label="Cut cadence timeline"></canvas>
    <p class="measurement-note"></p>
    <h3>Suggested quiet-interval cuts</h3>
    <p>Review each interval before enabling it. Quiet moments can be intentional.</p>
    <label>Minimum quiet interval (seconds) <input class="minimum" type="number" min=".3" max="30" step=".1" value="1"></label>
    <label>Keep padding at each edge (seconds) <input class="padding" type="number" min="0" max="2" step=".05" value=".15"></label>
    <button class="button suggest">Refresh suggestions</button>
    <div class="cuts"></div><p class="summary"></p>
    <div class="edit-actions"><button class="button preview">Preview selected cuts</button>
    <button class="button stop">Stop preview</button><button class="button reset">Undo all cuts</button>
    <button class="button primary encode">Export edited MP4</button><button class="button cancel" disabled>Cancel export</button></div>
    <p class="editor-status" role="status">Analyze a video to begin.</p>`;
  document.querySelector('#metrics').after(root);
  const $ = selector => root.querySelector(selector);
  let cuts = [], previewing = false, previewFrame = null, ffmpeg = null, exporting = false, generation = 0, hoverAt = null;
  const message = text => $('.editor-status').textContent = text;
  const real = () => Boolean(state.file && state.frames && !state.sample && !state.analyzing);
  function stop() { previewing = false; if(previewFrame!==null)cancelAnimationFrame(previewFrame);previewFrame=null;video.pause(); }
  function followCuts() {
    if(!previewing)return;
    const next=retainedSegments(state.duration,cuts).find(segment=>segment.end>video.currentTime+.015);
    if(!next)stop();else if(video.currentTime<next.start)video.currentTime=next.start;
    if(previewing)previewFrame=requestAnimationFrame(followCuts);
  }
  function paint(selector, values, max, color, markers = [], markerColor = '#111') {
    const canvas = $(selector), ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(0,0,1000,140);
    if (state.duration > 0) {
      const openingW = Math.min(3, state.duration) / state.duration * 1000;
      ctx.fillStyle = '#c9ee6944';
      ctx.fillRect(0, 0, openingW, 120);
    }
    ctx.strokeStyle = '#ccc'; ctx.beginPath();ctx.moveTo(0,120);ctx.lineTo(1000,120);ctx.stroke();
    for (const cut of cuts.filter(c => c.enabled)) {
      ctx.fillStyle = '#ff795a88';
      ctx.fillRect(cut.start/state.duration*1000,0,(cut.end-cut.start)/state.duration*1000,120);
    }
    if (state.duration > 0 && markers.length) {
      ctx.strokeStyle = markerColor;
      ctx.lineWidth = 1.5;
      for (const at of markers) {
        const mx = at / state.duration * 1000;
        ctx.beginPath(); ctx.moveTo(mx, 4); ctx.lineTo(mx, 120); ctx.stroke();
      }
      ctx.lineWidth = 1;
    }
    if (values.length) {
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
      values.forEach((point,i) => {const x=point.at/state.duration*1000,y=120-Math.min(1,point.value/max)*110;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
      ctx.stroke();
      ctx.lineWidth = 1;
    } else { ctx.fillStyle='#555';ctx.font='18px sans-serif';ctx.fillText('No measurements available',18,55); }
    if (hoverAt !== null && state.duration > 0) {
      const hx = hoverAt / state.duration * 1000;
      ctx.strokeStyle = '#666'; ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(hx,0); ctx.lineTo(hx,140); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#111'; ctx.font = 'bold 12px monospace'; ctx.fillText(`${hoverAt.toFixed(2)}s`, Math.min(935, hx + 6), 16);
    }
    ctx.strokeStyle='#111';ctx.beginPath();const x=state.duration>0?video.currentTime/state.duration*1000:0;ctx.moveTo(x,0);ctx.lineTo(x,140);ctx.stroke();
  }
  function paintCadence(telemetry) {
    const canvas = $('.cadence-chart'), ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, 1000, 110);
    ctx.strokeStyle = '#ccc'; ctx.beginPath(); ctx.moveTo(0, 92); ctx.lineTo(1000, 92); ctx.stroke();
    const bins = telemetry?.cadence ?? [];
    if (!bins.length || !state.duration) {
      ctx.fillStyle = '#555'; ctx.font = '18px sans-serif'; ctx.fillText('No cadence measurements available', 18, 52);
      return;
    }
    const maxCount = Math.max(1, ...bins.map(b => b.count));
    for (const bin of bins) {
      const x = bin.at / state.duration * 1000;
      const w = Math.max(4, (bin.end - bin.at) / state.duration * 1000 - 4);
      const h = (bin.count / maxCount) * 76;
      ctx.fillStyle = bin.count >= 3 ? '#183fc4' : bin.count > 0 ? '#747dff' : '#e6dfd0';
      ctx.fillRect(x + 2, 92 - h, w, h);
      if (bin.count > 0) {
        ctx.fillStyle = '#111'; ctx.font = 'bold 12px monospace';
        ctx.fillText(String(bin.count), x + 6, Math.max(14, 88 - h));
      }
    }
    ctx.strokeStyle = '#111'; ctx.beginPath(); const x = video.currentTime / state.duration * 1000; ctx.moveTo(x, 0); ctx.lineTo(x, 110); ctx.stroke();
  }
  function renderTelemetry(telemetry) {
    const strip = $('.telemetry-strip');
    strip.replaceChildren();
    if (!telemetry) return;
    const items = [
      ['Median shot', `${telemetry.medianShotSeconds.toFixed(2)}s`],
      ['Longest static span', `${telemetry.maxStaticSeconds.toFixed(2)}s`],
      ['Cuts / 10s', `${telemetry.cutsPer10s.toFixed(1)}`],
      ['Peak level', telemetry.peakDbfs === null ? '—' : `${telemetry.peakDbfs} dBFS`],
    ];
    for (const [label, value] of items) {
      const box = document.createElement('div');
      box.className = 'telemetry-chip';
      const strong = document.createElement('strong');
      strong.textContent = value;
      const span = document.createElement('span');
      span.textContent = label;
      box.append(span, strong);
      strip.append(box);
    }
  }
  function charts() {
    paint('.audio-chart',(state.audio?.levels||[]).map(p=>({at:p.at,value:p.rms})),1,'#183fc4',state.audio?.peaks||[],'#183fc444');
    paint('.motion-chart',(state.frames?.motion||[]).map(p=>({at:p.at,value:p.difference})),255,'#a51e69',(state.frames?.cuts||[]).map(c=>c.at),'#a51e6955');
    const telemetry = summarizeTelemetry(state);
    paintCadence(telemetry);
    renderTelemetry(telemetry);
  }
  function summary() {
    const segments=retainedSegments(state.duration,cuts);
    const duration=segments.reduce((sum,s)=>sum+s.end-s.start,0);
    $('.summary').textContent=state.duration ? `${state.duration.toFixed(2)}s original · ${duration.toFixed(2)}s edited · ${(state.duration-duration).toFixed(2)}s removed` : 'No video analyzed.';
    $('.scrub').disabled=!real();
    const hasCuts = state.duration - duration > .001;
    $('.encode').disabled=exporting||!real()||duration<.1||!hasCuts;
    $('.encode').title=hasCuts?'Export the selected edit':'Select at least one cut to export an edited MP4';
    $('.preview').disabled=exporting||!real()||duration<.1;
    charts();
  }
  function render() {
    $('.cuts').replaceChildren();
    cuts.forEach((cut,index) => {
      const row=document.createElement('div');row.className='cut-row';
      const toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=cut.enabled;
      toggle.setAttribute('aria-label',`Enable quiet-interval cut ${index+1}`);
      toggle.onchange=()=>{stop();cut.enabled=toggle.checked;summary()};
      row.append(toggle);
      for(const edge of ['start','end']) {
        const label=document.createElement('label');label.textContent=edge+' (s)';
        const input=document.createElement('input');input.type='number';input.min='0';input.max=String(state.duration);input.step='.05';input.value=cut[edge].toFixed(2);
        input.onchange=()=>{const value=Number(input.value);if(!Number.isFinite(value)||value<0||value>state.duration||(edge==='start'?value>=cut.end:value<=cut.start)){input.value=cut[edge].toFixed(2);return}stop();cut[edge]=value;summary()};
        label.append(input);row.append(label);
      }
      const reason=document.createElement('span');reason.textContent='Low audio energy; inspect the visual context.';row.append(reason);$('.cuts').append(row);
    });
    summary();
  }
  function refresh() {
    document.dispatchEvent(new Event('cutline-analysis-updated'));
    stop();generation++;
    if(exporting) {ffmpeg?.terminate();ffmpeg=null;exporting=false;$('.cancel').disabled=true}
    cuts=[];render();
    const minimum=Number($('.minimum').value),padding=Number($('.padding').value);
    if(!Number.isFinite(minimum)||minimum<.3||minimum>30||!Number.isFinite(padding)||padding<0||padding>2){message('Enter a minimum between 0.3 and 30 seconds and padding between 0 and 2 seconds.');return}
    cuts=suggestCuts(state.audio?.silent||[],state.duration,minimum,padding);
    $('.scrub').max=String(state.duration||0);$('.scrub').disabled=!real();
    $('.measurement-note').textContent=state.sample?'Illustrative fixture data. Export requires your own analyzed video.':`Frame sampling interval: ${state.frames?.sampleInterval?.toFixed(2)??'—'}s. Visual changes include camera movement. Audio energy is not a speech detector.`;
    message(real()?'Select and preview cuts before exporting.':'Analyze a video to enable playback and export.');
    render();
  }
  $('.suggest').onclick=refresh;
  $('.reset').onclick=()=>{stop();cuts.forEach(c=>c.enabled=false);render()};
  $('.stop').onclick=stop;
  $('.preview').onclick=async()=>{const segments=retainedSegments(state.duration,cuts);if(!real()||!segments.length)return;video.currentTime=segments[0].start;previewing=true;try{await video.play();followCuts();message('Previewing enabled cuts on the original video.')}catch(error){stop();message(error.message)}};
  $('.scrub').oninput=event=>{if(!real())return;stop();video.currentTime=Number(event.target.value)};
  for(const selector of ['.audio-chart','.motion-chart','.cadence-chart']){
    $(selector).onclick=event=>{if(!real())return;stop();const rect=event.currentTarget.getBoundingClientRect();video.currentTime=Math.max(0,Math.min(state.duration,(event.clientX-rect.left)/rect.width*state.duration))};
    $(selector).onmousemove=event=>{if(!state.duration)return;const rect=event.currentTarget.getBoundingClientRect();hoverAt=Math.max(0,Math.min(state.duration,(event.clientX-rect.left)/rect.width*state.duration));charts()};
    $(selector).onmouseleave=()=>{if(hoverAt!==null){hoverAt=null;charts()}};
  }
  video.addEventListener('timeupdate',()=>{
    $('.scrub').value=String(video.currentTime);$('.position').textContent=video.currentTime.toFixed(2)+'s';charts();
  });
  $('.cancel').onclick=()=>{generation++;ffmpeg?.terminate();ffmpeg=null;exporting=false;$('.cancel').disabled=true;message('Export cancelled.');summary()};
  $('.encode').onclick=async()=>{
    if(!real()||exporting)return;
    if(!state.audio&&!confirm('Audio could not be decoded. Export a silent MP4?'))return;
    stop();const segments=retainedSegments(state.duration,cuts);if(!segments.length)return;
    const file=state.file, version=++generation;exporting=true;summary();$('.cancel').disabled=false;
    try {
      message('Loading local video encoder…');
      const {FFmpeg}=await import('./vendor/ffmpeg/index.js');
      if(version!==generation)return;
      const encoder=new FFmpeg();ffmpeg=encoder;
      encoder.on('progress',({progress})=>{if(version===generation)message(`Encoding MP4 locally… ${Math.min(99,Math.max(0,Math.round(progress*100)))}%`)});
      let startupTimer;
      try {
        await Promise.race([
          encoder.load({coreURL:new URL('./vendor/core/ffmpeg-core.js',import.meta.url).href,wasmURL:new URL('./vendor/core/ffmpeg-core.wasm',import.meta.url).href}),
          new Promise((_,reject)=>{startupTimer=setTimeout(()=>reject(new Error('Encoder startup timed out. Retry export.')),30000)})
        ]);
      } finally {clearTimeout(startupTimer)}
      await encoder.writeFile('input',new Uint8Array(await file.arrayBuffer()));
      const audio=segments.map((s,i)=>`[0:a]atrim=start=${s.start}:end=${s.end},asetpts=PTS-STARTPTS[a${i}]`).join(';')+';'+segments.map((_,i)=>`[a${i}]`).join('')+`concat=n=${segments.length}:v=0:a=1[outa]`;
      const base=['-i','input','-filter_complex',exportFilter(segments)+(state.audio?';'+audio:''),'-map','[outv]'];
      if(state.audio)base.push('-map','[outa]','-c:a','aac');
      const result=await encoder.exec([...base,'-c:v','libx264','-preset','ultrafast','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart','output.mp4']);
      if(result!==0)throw Error('The encoder could not export this file.');
      const data=await encoder.readFile('output.mp4');if(version!==generation)return;
      const url=URL.createObjectURL(new Blob([data],{type:'video/mp4'}));const link=document.createElement('a');link.href=url;link.download='cutline-edited.mp4';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
      message(state.audio?'Edited MP4 exported. Review it before publishing.':'Edited MP4 exported without audio because audio decoding was unavailable.');
    } catch(error) {if(version===generation)message('Export failed: '+error.message)}
    finally {if(version===generation){ffmpeg?.terminate();ffmpeg=null;exporting=false;$('.cancel').disabled=true;summary()}}
  };
  refresh();
  return {refresh, getPlan:()=>({cuts:cuts.map(c=>({...c})),retainedSegments:retainedSegments(state.duration,cuts)})};
}
