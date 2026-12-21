import {getAccountReelsSnapshot} from './account-reels.js';
import {setupBatchReview} from './batch-ui.js';
import {videoFileAllowed} from './batch-review.js';
import {setupEditor} from './editor.js';
import {assessOpening} from './opening-analysis.js';
import {createOutcomeRecord} from './outcome-record.js';
import {setupLearning} from './learning-ui.js';
import {creatorVerdict} from './creator-verdict.js';
import {patterns} from './catalog.js';
import {mountStoryStructure} from './story-structure.js';
import {reviewAudio,analyzeFrames,findingsFrom,summarizeTelemetry} from './analyzer.js';
import {inspectMediaProvenance,classifyPacingStyle} from './provenance.js';
import {setupHistory} from './history-ui.js';
import {setupProject} from './project.js';
import {readEditorialState} from './editorial-state.js';
import {getReceipts} from './receipts.js';
import {buildLlmExportMarkdown} from './llm-export.js';
import {readAccountPrefs, writeAccountPrefs} from './account-cache.js';
import {setupAudienceSim, getAudienceSimReport} from './audience-sim-ui.js';
import {saveSessionVideo, loadSessionVideo, clearSessionVideo, saveSessionMeta, loadSessionMeta, clearSessionMeta, describeActiveSource} from './session-store.js';
const $=s=>document.querySelector(s);
const state={file:null,objectURL:null,duration:0,audio:null,frames:null,findings:[],sample:false,cover:null,provenance:null};
export function getEditorialState(){return readEditorialState({niche:$('#niche').value,goal:$('#goal').value,canon:$('#canon-input').value,shareCanon:$('#share-canon').checked,title:$('#cover-title').value,cover:state.cover?{width:state.cover.width,height:state.cover.height}:null,safeInset:Number($('#inset').value),story:state.story?{pattern:state.story.patternName,arc:state.story.arc,fitPercent:state.story.fit,gaps:state.story.gaps,beats:state.story.beats}:null})}
export function getAgentTimelineState(){return {analysedRealVideo:Boolean(state.file&&state.frames),illustrativeSample:Boolean(state.sample&&!state.file),durationSeconds:state.duration,audioStatus:state.audioStatus??null,findings:state.findings.map(({at,title,detail,source})=>({at,title,detail,source})),audio:state.audio?{silent:state.audio.silent,peaks:state.audio.peaks,clipped:state.audio.clipped}:null,detectedCuts:state.frames?.cuts??[],telemetry:summarizeTelemetry(state),pacingStyle:classifyPacingStyle(state),provenance:state.provenance}}
const video=$('#video'),status=$('#status');
setupHistory(state,$);
setupLearning();
setupProject($);
const editor=setupEditor(state,video);
setupAudienceSim(state,editor);
setupBatchReview(file => {
  if (state.analyzing || $('#video-file').disabled) return false;
  loadVideo(file);
  $('[data-stage="timeline"]').click();
  return true;
});
const verdictPanel=document.createElement('section');
verdictPanel.className='panel verdict-panel';
verdictPanel.innerHTML='<p class="eyebrow">EDITORIAL REVIEW</p><h2></h2><p class="verdict-detail"></p><p class="verdict-action"></p><button class="button verdict-seek" hidden>Watch this moment</button>';
document.querySelector('#timeline > .grid').before(verdictPanel);
function renderVerdict(){
  const verdict=creatorVerdict(state);
  verdictPanel.querySelector('h2').textContent=verdict.headline;
  verdictPanel.querySelector('.verdict-detail').textContent=verdict.detail;
  verdictPanel.querySelector('.verdict-action').textContent=verdict.action;
  const seek=verdictPanel.querySelector('.verdict-seek');seek.hidden=!state.file||verdict.at===undefined;
  seek.onclick=()=>{video.currentTime=verdict.at;video.scrollIntoView({block:'center'})};
}
renderVerdict();
document.addEventListener('cutline-analysis-updated',renderVerdict);
const openingPanel=document.createElement('section');
openingPanel.className='panel opening-panel';
openingPanel.innerHTML='<h2>First three seconds</h2><p class="opening-verdict">Analyze a video to see the measured opening signals.</p><div class="opening-signals"></div><p class="muted">Editorial observations only. Retention probability needs measured viewer outcomes.</p>';
document.querySelector('.editor').after(openingPanel);
function renderOpening(){
  const result=assessOpening(state);
  openingPanel.querySelector('.opening-verdict').textContent=result?.assessment??'Analyze a video to see the measured opening signals.';
  const signals=openingPanel.querySelector('.opening-signals');signals.replaceChildren();
  for(const signal of result?.signals??[]){const row=document.createElement('div');row.className='opening-signal';const label=document.createElement('strong');label.textContent=signal.label;const value=document.createElement('span');value.textContent=signal.value;const note=document.createElement('small');note.textContent=signal.observation;row.append(label,value,note);signals.append(row)}
}
renderOpening();
document.addEventListener('cutline-analysis-updated',renderOpening);
const provenancePanel=document.createElement('section');
provenancePanel.className='panel provenance-panel';
provenancePanel.innerHTML='<h2>Pacing archetype &amp; container provenance</h2><div class="provenance-grid"><div class="provenance-card"><strong>Measured pacing style</strong><span class="style-value">Analyze a video to classify pacing.</span><small class="style-note muted"></small></div><div class="provenance-card"><strong>Container metadata / AI tags</strong><span class="prov-status">Load a local video to inspect headers.</span><small class="prov-detail muted"></small></div></div><p class="small muted">Cutline samples bytes near the start and end of the file. A hint cannot verify Content Credentials or identify who made the footage.</p>';
openingPanel.after(provenancePanel);
function renderProvenance(){
  const style=classifyPacingStyle(state);
  provenancePanel.querySelector('.style-value').textContent=style?style.style:'Analyze a video to classify pacing.';
  provenancePanel.querySelector('.style-note').textContent=style?style.rationale:'';
  const prov=state.provenance;
  provenancePanel.querySelector('.prov-status').textContent=prov?(prov.status==='unverified-hints'?'Unverified hints found':'No hints found in sampled bytes'):state.sample?'Illustrative sample (no file container)':'Load a local video to inspect headers.';
  provenancePanel.querySelector('.prov-detail').textContent=prov?prov.summary:'';
}
renderProvenance();
document.addEventListener('cutline-analysis-updated',renderProvenance);
const evidence = document.createElement('details');
evidence.className = 'studio-disclosure';
const evidenceLabel = document.createElement('summary');
evidenceLabel.textContent = 'Why this verdict?';
evidence.append(evidenceLabel);
const timelineGrid = $('#timeline > .grid');
const editorPanel = $('.editor');
editorPanel.after(evidence);
evidence.append($('#findings').closest('.panel'), $('#metrics'), openingPanel, provenancePanel);
function updateReviewLayout() {
  const measured = Boolean(state.frames || state.audio);
  timelineGrid.hidden = !state.file;
  editorPanel.hidden = !measured;
  evidence.hidden = !measured;
}
updateReviewLayout();
document.addEventListener('cutline-analysis-updated', updateReviewLayout);
const historyDetails = document.createElement('details');
historyDetails.className = 'studio-disclosure';
const historyLabel = document.createElement('summary');
historyLabel.textContent = 'Compare with past posts';
historyDetails.append(historyLabel);
$('#history').before(historyDetails);
historyDetails.append($('#history'));
$('#export').addEventListener('click',event=>{event.stopImmediatePropagation();const createdAt=new Date().toISOString();const editPlan=editor.getPlan();const opening=assessOpening(state);const report={schema:'cutline-preflight/v0.5',editPlan,createdAt,opening,telemetry:summarizeTelemetry(state),pacingStyle:classifyPacingStyle(state),provenance:state.provenance,learningRecord:state.file&&opening?createOutcomeRecord({sourceId:state.file.name+':'+state.file.size,analyzedAt:createdAt,editPlan,opening}):null,editorial:getEditorialState(),timeline:getAgentTimelineState(),pattern:patterns.find(p=>p.id===$('#format-select').value),privacy:{receipts:getReceipts(),videoUploaded:false,peerRequestsApproved:getReceipts().filter(r=>r.decision==='allow').length}};const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='cutline-preflight.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)},true);
function collectLlmExportMarkdown(){
  const accountReels=getAccountReelsSnapshot().map(reel=>({
    title:reel.caption || '',
    meta:[reel.username ? '@'+reel.username : '', reel.publishedDate || ''].filter(Boolean).join(' · '),
    metrics:Object.entries(reel.metrics || {}).map(([key,value])=>`${key}: ${value ?? '—'}`).join(', '),
  }));
  const liveResult=$('#live-insights-result');
  const liveInsight=liveResult&&!liveResult.hidden?{
    caption:$('#live-insights-title')?.textContent||'',
    metrics:Object.fromEntries([...liveResult.querySelectorAll('[data-metric]')].map(n=>[n.dataset.metric,n.textContent])),
  }:null;
  return buildLlmExportMarkdown({
    studioName:$('#studio-name')?.textContent||'',
    editorial:getEditorialState(),
    timeline:getAgentTimelineState(),
    opening:assessOpening(state),
    editPlan:editor.getPlan(),
    pattern:patterns.find(p=>p.id===$('#format-select').value),
    verdict:{headline:$('#verdict-headline')?.textContent||'',summary:$('#verdict-summary')?.textContent||''},
    historySummary:$('#history-result')?.textContent||'',
    accountReels,
    liveInsight,
    audienceSim:getAudienceSimReport(),
  });
}
$('#export-llm-copy')?.addEventListener('click',async()=>{
  const button=$('#export-llm-copy');
  const markdown=collectLlmExportMarkdown();
  try{
    await navigator.clipboard.writeText(markdown);
    button.textContent='Copied for LLM!';
    setTimeout(()=>{button.textContent='Copy for Codex / LLM';},2000);
  }catch{
    const url=URL.createObjectURL(new Blob([markdown],{type:'text/markdown;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='cutline-llm-brief.md';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
});
$('#export-llm-md')?.addEventListener('click',()=>{
  const url=URL.createObjectURL(new Blob([collectLlmExportMarkdown()],{type:'text/markdown;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='cutline-llm-brief.md';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
function setStatus(message){status.textContent=message}
function formatTime(seconds){const m=Math.floor(seconds/60),s=(seconds%60).toFixed(1).padStart(4,'0');return `${m}:${s}`}
const stageButtons = document.querySelectorAll('[data-stage]');
const sprintToggle = $('#sprint-mode-toggle');
function setSprintMode(enabled) {
  document.body.classList.toggle('sprint-mode', enabled);
  if (sprintToggle) {
    sprintToggle.setAttribute('aria-pressed', String(enabled));
  }
  try { localStorage.setItem('cutline-sprint-mode', enabled ? '1' : '0'); } catch {}
}
if (sprintToggle) {
  try { if (localStorage.getItem('cutline-sprint-mode') === '1') setSprintMode(true); } catch {}
  sprintToggle.addEventListener('click', () => {
    setSprintMode(!document.body.classList.contains('sprint-mode'));
    saveActiveAccountPrefs();
  });
}
const focusToggle = $('#focus-mode-toggle');
function setFocusMode(enabled) {
  document.body.classList.toggle('focus-mode', enabled);
  if (focusToggle) {
    focusToggle.setAttribute('aria-pressed', String(enabled));
  }
  try { localStorage.setItem('cutline-focus-mode', enabled ? '1' : '0'); } catch {}
}
if (focusToggle) {
  try { if (localStorage.getItem('cutline-focus-mode') === '1') setFocusMode(true); } catch {}
  focusToggle.addEventListener('click', () => setFocusMode(!document.body.classList.contains('focus-mode')));
}
document.querySelectorAll('#studio-flow-bar .flow-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('#studio-flow-bar .flow-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    const step = pill.dataset.flow;
    if (step === 'analyze') {
      document.querySelector('[data-stage="timeline"]')?.click();
      document.getElementById('timeline')?.scrollIntoView({behavior: 'smooth', block: 'start'});
    } else if (step === 'cuts-music') {
      document.querySelector('[data-stage="timeline"]')?.click();
      const music = document.querySelector('.editor .music-panel');
      if (music) music.open = true;
      (document.querySelector('.editor') || document.getElementById('timeline'))?.scrollIntoView({behavior: 'smooth', block: 'start'});
    } else if (step === 'viewer-test') {
      document.querySelector('[data-stage="timeline"]')?.click();
      const versionsPanel = document.querySelector('.edit-versions > details');
      const vtPanel = document.querySelector('.viewer-tests-panel');
      if (versionsPanel) versionsPanel.open = true;
      if (vtPanel) vtPanel.open = true;
      (vtPanel || versionsPanel)?.scrollIntoView({behavior: 'smooth', block: 'center'});
    } else if (step === 'reconcile') {
      setFocusMode(false);
      document.getElementById('live-insights')?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  });
});
let activeAccountOwner;
function saveActiveAccountPrefs() {
  if (!activeAccountOwner) return;
  writeAccountPrefs(activeAccountOwner, {
    niche: $('#niche')?.value ?? '',
    goal: $('#goal')?.value ?? '',
    coverTitle: $('#cover-title')?.value ?? '',
    formatId: $('#format-select')?.value ?? '',
    inset: $('#inset')?.value ?? '12',
    speed: document.querySelector('.editor .speed')?.value ?? '1',
    sprintMode: document.body.classList.contains('sprint-mode'),
  });
}
for (const selector of ['#niche', '#goal', '#cover-title', '#format-select', '#inset']) {
  $(selector)?.addEventListener('change', saveActiveAccountPrefs);
}
document.querySelector('.editor .speed')?.addEventListener('change', saveActiveAccountPrefs);
document.addEventListener('cutline-vault-change', ({detail}) => {
  activeAccountOwner = detail?.owner;
  if (!activeAccountOwner) return;
  const prefs = readAccountPrefs(activeAccountOwner);
  if (!prefs) return;
  if (typeof prefs.niche === 'string' && $('#niche')) $('#niche').value = prefs.niche;
  if (typeof prefs.goal === 'string' && $('#goal')) $('#goal').value = prefs.goal;
  if (typeof prefs.coverTitle === 'string' && $('#cover-title')) $('#cover-title').value = prefs.coverTitle;
  if (typeof prefs.formatId === 'string' && $('#format-select')) $('#format-select').value = prefs.formatId;
  if (typeof prefs.inset === 'string' && $('#inset')) { $('#inset').value = prefs.inset; $('#inset').dispatchEvent(new Event('input')); }
  const speedEl = document.querySelector('.editor .speed');
  if (typeof prefs.speed === 'string' && speedEl) { speedEl.value = prefs.speed; speedEl.dispatchEvent(new Event('change')); }
  if (typeof prefs.sprintMode === 'boolean') setSprintMode(prefs.sprintMode);
});
const activeSource = {
  sourceType: 'none',
  windsorReel: null,
  cachedReels: (() => { try { return JSON.parse(localStorage.getItem('cutline-windsor-reels-cache') || '[]'); } catch { return []; } })(),
};

function syncActiveReelUI() {
  const badge = $('#active-reel-badge');
  const label = $('#active-reel-label');
  const selectEl = $('#active-source-select');
  const clearBtn = $('#clear-session-btn');
  const simBanner = $('#sim-working-on');
  const info = describeActiveSource({
    sourceType: activeSource.sourceType,
    fileName: state.file?.name,
    duration: state.duration,
    windsorReel: activeSource.windsorReel,
  });
  if (badge) {
    badge.textContent = info.badge;
    badge.dataset.source = activeSource.sourceType;
  }
  if (label) label.textContent = info.label;
  if (clearBtn) clearBtn.hidden = activeSource.sourceType === 'none' && !state.file && !state.sample;
  if (simBanner) simBanner.textContent = `Working on: ${info.badge} — ${info.label}`;
  if (selectEl) {
    selectEl.replaceChildren();
    const addOpt = (val, text) => {
      const o = document.createElement('option');
      o.value = val;
      o.textContent = text;
      selectEl.append(o);
    };
    addOpt('none', 'Select source…');
    if (state.file) addOpt('uploaded', `Uploaded: ${state.file.name}`);
    addOpt('sample', 'Sample project');
    for (const r of activeSource.cachedReels || []) {
      const cap = (r.caption || `Reel ${r.mediaId}`).trim().slice(0, 36);
      const acct = r.username ? `@${r.username}` : 'Windsor';
      addOpt(`windsor:${r.mediaId}`, `Windsor: ${cap} (${acct})`);
    }
    if (activeSource.sourceType === 'windsor' && activeSource.windsorReel?.mediaId) {
      const val = `windsor:${activeSource.windsorReel.mediaId}`;
      if (![...selectEl.options].some(o => o.value === val)) {
        addOpt(val, `Windsor: ${(activeSource.windsorReel.caption || activeSource.windsorReel.mediaId).slice(0, 36)}`);
      }
      selectEl.value = val;
    } else if (activeSource.sourceType === 'uploaded' && state.file) {
      selectEl.value = 'uploaded';
    } else if (activeSource.sourceType === 'sample') {
      selectEl.value = 'sample';
    } else {
      selectEl.value = 'none';
    }
  }
}

$('#active-source-select')?.addEventListener('change', (e) => {
  const val = e.target.value;
  if (val === 'sample') {
    $('#load-sample')?.click();
  } else if (val === 'uploaded' && state.file) {
    activeSource.sourceType = 'uploaded';
    saveSessionMeta({sourceType: 'uploaded', fileName: state.file.name});
    syncActiveReelUI();
  } else if (val.startsWith('windsor:')) {
    const id = val.slice('windsor:'.length);
    const reel = (activeSource.cachedReels || []).find(r => String(r.mediaId) === id);
    if (reel) {
      activeSource.sourceType = 'windsor';
      activeSource.windsorReel = reel;
      saveSessionMeta({sourceType: 'windsor', windsorReel: reel});
      const form = $('#live-insights-form');
      if (form?.elements?.mediaId) form.elements.mediaId.value = reel.mediaId || '';
      if (form?.elements?.publishedDate && reel.publishedDate) form.elements.publishedDate.value = reel.publishedDate;
      syncActiveReelUI();
    }
  }
});

$('#clear-session-btn')?.addEventListener('click', async () => {
  await clearSessionVideo();
  clearSessionMeta();
  video.pause();
  video.removeAttribute('src');
  video.load();
  if (state.objectURL) URL.revokeObjectURL(state.objectURL);
  state.file = null;
  state.objectURL = null;
  state.sample = false;
  state.duration = 0;
  state.audio = null;
  state.frames = null;
  state.findings = [];
  state.provenance = null;
  activeSource.sourceType = 'none';
  activeSource.windsorReel = null;
  renderFindings();
  syncActiveReelUI();
  setStatus('Session cleared. Load a video or select a saved Windsor Reel.');
});

document.addEventListener('cutline-reels-updated', ({detail}) => {
  if (Array.isArray(detail?.reels)) {
    activeSource.cachedReels = detail.reels;
    syncActiveReelUI();
  }
});

document.addEventListener('cutline-windsor-reel-selected', ({detail}) => {
  if (detail?.reel) {
    activeSource.sourceType = 'windsor';
    activeSource.windsorReel = detail.reel;
    saveSessionMeta({sourceType: 'windsor', windsorReel: detail.reel});
    syncActiveReelUI();
  }
});

for (const button of stageButtons) {
  button.addEventListener('click', () => {
    for (const other of stageButtons) {
      other.classList.toggle('active', other === button);
      other.setAttribute('aria-pressed', String(other === button));
    }
    const target = document.getElementById(button.dataset.stage);
    for (const panel of document.querySelectorAll('.stage')) {
      panel.classList.toggle('active', panel === target);
    }
    saveSessionMeta({activeStage: button.dataset.stage});
    if (target.id === 'cover') drawCovers();
    const heading = target.querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
    button.closest('nav').scrollIntoView({block: 'nearest'});
  });
}
async function loadVideo(file, {restore = false} = {}){if(!videoFileAllowed(file)){setStatus('Choose a supported video up to 250 MB.');return}if(state.objectURL)URL.revokeObjectURL(state.objectURL);state.sample=false;state.duration=0;state.file=file;state.objectURL=URL.createObjectURL(file);video.src=state.objectURL;state.audioStatus=null;state.audio=state.frames=null;state.findings=[];state.provenance=null;activeSource.sourceType='uploaded';renderFindings();$('#analyze').disabled=false;$('#capture').disabled=false;syncActiveReelUI();setStatus(`Loaded ${file.name}. The file remains on this device.`);if(!restore){saveSessionVideo(file).catch(()=>{});saveSessionMeta({sourceType:'uploaded',fileName:file.name,analysis:null});}try{const provenance=await inspectMediaProvenance(file);if(state.file===file){state.provenance=provenance;renderProvenance()}}catch{}}
$('#video-file').addEventListener('change',e=>{if(e.target.files[0])loadVideo(e.target.files[0])});
// Tools such as Smart merge hand their finished video to the studio with this event.
document.addEventListener('cutline-load-video',e=>{const file=e.detail?.file;if(!(file instanceof File)||state.analyzing||$('#video-file').disabled)return;loadVideo(file);$('[data-stage="timeline"]')?.click()});
video.addEventListener('loadedmetadata',()=>{state.duration=video.duration;syncActiveReelUI();setStatus(`Ready: ${formatTime(state.duration)}. Video stays in this browser.`)});
// The studio sample is a real bundled Reel: it is loaded like any upload and measured by the same analyzers.
const SAMPLE_REEL={url:new URL('./judge-sample.mp4',import.meta.url),name:'cutline-sample-desk-makeover.mp4',notes:'Episode 1: the cluttered desk is the recurring “before”. Open thread: what goes in the one small tray? Recurring line: “one place for everything.”'};
$('#load-sample').addEventListener('click',async()=>{const button=$('#load-sample');if(button.dataset.loading)return;button.dataset.loading='1';button.disabled=true;setStatus('Loading the sample Reel…');try{const response=await fetch(SAMPLE_REEL.url,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('The sample Reel could not be downloaded.');const file=new File([await response.blob()],SAMPLE_REEL.name,{type:'video/mp4'});await loadVideo(file);activeSource.sourceType='sample';if(!$('#canon-input').value.trim()){$('#canon-input').value=SAMPLE_REEL.notes;renderCanon()}syncActiveReelUI();if(!(video.readyState>=1))await new Promise((resolve,reject)=>{video.addEventListener('loadedmetadata',resolve,{once:true});video.addEventListener('error',()=>reject(Error('The sample Reel could not be decoded.')),{once:true})});await analyzeCurrent()}catch(error){setStatus(error.message||'The sample Reel could not be loaded.')}finally{delete button.dataset.loading;button.disabled=false}});
$('#analyze').addEventListener('click',analyzeCurrent);
async function analyzeCurrent(){if(!state.file)return;const button=$('#analyze');$('#video-file').disabled=true;$('#load-sample').disabled=true;button.disabled=true;state.analyzing=true;state.audioStatus=null;state.audio=null;state.frames=null;state.findings=[];renderFindings();setStatus('Reading video locally…');try{if(!Number.isFinite(video.duration)||video.duration<=0)throw Error('Video duration is unavailable');state.duration=video.duration;Object.assign(state,await reviewAudio(state.file));video.pause();const position=video.currentTime;state.frames=await analyzeFrames(video,state.duration,p=>setStatus(`Sampling frames locally: ${p}%`));video.currentTime=position;state.findings=findingsFrom(state);renderFindings();saveSessionMeta({sourceType:'uploaded',fileName:state.file.name,analysis:{duration:state.duration,audioStatus:state.audioStatus,audio:state.audio,frames:state.frames,findings:state.findings}});setStatus(`Analysis complete: ${state.findings.length} review points. The video was not uploaded.`)}catch(error){setStatus(`Analysis stopped: ${error.message}`)}finally{state.analyzing=false;editor.refresh();button.disabled=false;$('#video-file').disabled=false;$('#load-sample').disabled=false}}
document.addEventListener('cutline-edit-plan-updated', ({detail}) => {
  const firstMetric = $('#metrics .metric strong');
  if (!firstMetric || !detail?.originalDuration) return;
  const changed = Math.abs(detail.editedDuration - detail.originalDuration) > 0.05;
  firstMetric.textContent = changed
    ? `${formatTime(detail.originalDuration)} → ${formatTime(detail.editedDuration)}`
    : formatTime(detail.originalDuration);
});
function renderFindings(){editor.refresh();const root=$('#findings');root.replaceChildren();root.classList.toggle('empty',!state.findings.length);$('#finding-count').textContent=`${state.findings.length} signals`;if(!state.findings.length){root.textContent='Measurements appear here after analysis.'}for(const f of state.findings){const item=document.createElement('article');item.className='finding';const time=document.createElement('time');time.textContent=formatTime(f.at)+' · '+f.source;const title=document.createElement('b');title.textContent=f.title;const detail=document.createElement('p');detail.textContent=f.detail;item.append(time,title,detail);root.append(item)}const metrics=$('#metrics');metrics.replaceChildren();if(state.duration){const values=[['Duration',formatTime(state.duration)],['Detected cuts',state.frames?.cuts.length??'—'],['Audio peaks',state.audio?.peaks.length??'—'],['Review points',state.findings.length]];for(const[label,value]of values){const card=document.createElement('div');card.className='metric';const strong=document.createElement('strong');strong.textContent=value;const span=document.createElement('span');span.textContent=label;card.append(strong,span);metrics.append(card)}}}
$('#inset').addEventListener('input',e=>{$('.safe-overlay').style.inset=e.target.value+'%';$('#inset-value').textContent=e.target.value+'%'});
const select=$('#format-select');for(const p of patterns){const option=document.createElement('option');option.value=p.id;option.textContent=p.name;select.append(option)}select.addEventListener('change',renderPattern);function renderPattern(){const p=patterns.find(x=>x.id===select.value);if(!p)return;const root=$('#format-details');root.replaceChildren();const desc=document.createElement('p');desc.textContent=p.description;root.append(desc);for(const b of p.beats){const row=document.createElement('div');row.className='beat';const at=document.createElement('span');at.textContent=`${Math.round(b.at*100)}%`;const label=document.createElement('strong');label.textContent=b.label;row.append(at,label);root.append(row)}}renderPattern();
mountStoryStructure({state,editor});
function renderCanon(){const notes=$('#canon-input').value.trim(),root=$('#canon-checks');root.replaceChildren();for(const s of [notes?'Private notes present; review which details may be published.':'Add a past episode or recurring element.',notes.toLowerCase().includes('open thread')?'An unresolved thread is noted.':'Mark an unresolved question for a future episode.', 'A new viewer should understand the video without prior episodes.']){const div=document.createElement('div');div.textContent=s;root.append(div)}}$('#canon-input').addEventListener('input',renderCanon);renderCanon();
$('#capture').addEventListener('click',()=>{if(!state.file)return;const c=document.createElement('canvas');c.width=video.videoWidth;c.height=video.videoHeight;c.getContext('2d').drawImage(video,0,0);const img=new Image();img.onload=()=>{state.cover=img;drawCovers();dispatchEvent(new CustomEvent('cutline-cover-ready',{detail:{image:img,source:'frame'}}))};img.src=c.toDataURL('image/png')});$('#cover-file').addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{state.cover=img;drawCovers();dispatchEvent(new CustomEvent('cutline-cover-ready',{detail:{image:img,source:'upload'}}));URL.revokeObjectURL(url)};img.src=url});$('#cover-title').addEventListener('input',drawCovers);
function drawCovers(){for(const id of ['reel','grid','square']){const canvas=$(`#${id}-canvas`),ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;ctx.fillStyle='#273834';ctx.fillRect(0,0,w,h);if(state.cover){const iw=state.cover.width,ih=state.cover.height,scale=Math.max(w/iw,h/ih);ctx.drawImage(state.cover,(w-iw*scale)/2,(h-ih*scale)/2,iw*scale,ih*scale)}else{ctx.fillStyle='#455951';ctx.font='15px system-ui';ctx.fillText('LOAD A COVER IMAGE',26,h/2)}ctx.fillStyle='rgba(0,0,0,.53)';ctx.fillRect(0,h*.72,w,h*.23);ctx.fillStyle='#fff';ctx.font='bold 22px system-ui';const title=$('#cover-title').value||'Cover title';const words=title.split(' ');let line='',y=h*.79;for(const word of words){if(ctx.measureText(line+' '+word).width>w-35){ctx.fillText(line.trim(),16,y);line='';y+=25}line+=' '+word}ctx.fillText(line.trim(),16,y);ctx.strokeStyle='#d5ff70';ctx.setLineDash([5,5]);ctx.strokeRect(w*.12,h*.12,w*.76,h*.76);ctx.setLineDash([])}}drawCovers();

export async function makeBatchPack(file) {
  if (!videoFileAllowed(file)) throw Error('Unsupported video');
  await loadVideo(file);
  if (video.readyState < 2) {
    await new Promise((resolve,reject)=>{
      const done=error=>{ clearTimeout(timer); video.removeEventListener('loadeddata',ready); video.removeEventListener('error',fail); error?reject(error):resolve(); };
      const ready=()=>done(), fail=()=>done(Error('Video could not be opened'));
      const timer=setTimeout(fail,12000);
      video.addEventListener('loadeddata',ready); video.addEventListener('error',fail);
    });
  }
  if (!(video.duration>0 && video.duration<=180)) throw Error('Choose a clip up to 3 minutes.');
  await analyzeCurrent();
  if (!state.frames) throw Error('Could not review the clip.');
  await editor.restoreDraft();
  const bytes=await editor.encodePack();
  if(!bytes)throw Error('Check the saved captions and cuts for this clip.');
  return bytes;
}

(async function restoreSession() {
  const meta = loadSessionMeta();
  if (meta.activeStage) {
    const stageBtn = document.querySelector(`.steps button[data-stage="${meta.activeStage}"]`);
    if (stageBtn) {
      for (const other of stageButtons) {
        other.classList.toggle('active', other === stageBtn);
        other.setAttribute('aria-pressed', String(other === stageBtn));
      }
      const target = document.getElementById(meta.activeStage);
      for (const panel of document.querySelectorAll('.stage')) {
        panel.classList.toggle('active', panel === target);
      }
    }
  }
  if (meta.sourceType === 'windsor' && meta.windsorReel) {
    activeSource.sourceType = 'windsor';
    activeSource.windsorReel = meta.windsorReel;
  }
  const savedFile = await loadSessionVideo();
  if (savedFile) {
    await loadVideo(savedFile, {restore: true});
    if (meta.analysis && (!meta.fileName || meta.fileName === savedFile.name)) {
      state.duration = meta.analysis.duration || state.duration;
      state.audioStatus = meta.analysis.audioStatus || null;
      state.audio = meta.analysis.audio || null;
      state.frames = meta.analysis.frames || null;
      state.findings = Array.isArray(meta.analysis.findings) ? meta.analysis.findings : [];
      renderFindings();
      editor.refresh();
      editor.restoreDraft();
      setStatus(`Restored previous session: ${savedFile.name}.`);
    }
    if (meta.sourceType === 'windsor' && meta.windsorReel) {
      activeSource.sourceType = 'windsor';
      activeSource.windsorReel = meta.windsorReel;
    }
  } else if (meta.sourceType === 'sample') {
    $('#load-sample')?.click();
  }
  syncActiveReelUI();
})();
