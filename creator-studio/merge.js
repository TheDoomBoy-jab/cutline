// Smart merge page: bring clips -> transcribe on device -> plan -> review -> export.
import {planSmartMerge, mergeRanges, subtract, naturalCompare, partArgs, concatList, outputSize} from './take-plan.js';
import {parseLinks, driveDownloadUrl, isVideoFile, downloadVideo} from './merge-sources.js';
import {clipExtension, convertedFileName, normalizeArgs, shouldTryTranscodeFallback} from './merge-convert.js';
import {analyzeLevels} from './analyzer.js';

const $ = selector => document.querySelector(selector);
const clips = [];
let plan = null;
let overrides = new Map(); // clipId -> {restored: [], removed: []}
let busy = false;
let nextId = 1;

const fmt = s => `${Math.floor(Math.max(0, s) / 60)}:${(Math.max(0, s) % 60).toFixed(1).padStart(4, '0')}`;
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (value !== undefined && value !== null && value !== false) node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) if (child !== null && child !== undefined) node.append(child instanceof Node ? child : String(child));
  return node;
}
const say = (selector, text) => { $(selector).textContent = text; };

// ---------- 1. Sources ----------
function addFiles(files) {
  const videos = [...files].filter(isVideoFile);
  if (!videos.length) { say('#source-status', 'No videos found there. Cutline reads MP4, MOV, M4V and WebM clips.'); return; }
  for (const file of videos) {
    const name = file.webkitRelativePath || file.name;
    clips.push({id: 'c' + nextId++, file, name, status: 'ready', note: sizeLabel(file.size)});
  }
  clips.sort((a, b) => naturalCompare(a.name, b.name));
  plan = null;
  say('#source-status', `${videos.length} clip${videos.length === 1 ? '' : 's'} added.`);
  renderClips();
}
const sizeLabel = bytes => bytes > 1e9 ? (bytes / 1e9).toFixed(1) + ' GB' : (bytes / 1e6).toFixed(1) + ' MB';

$('#pick-folder').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
$('#pick-files').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
const drop = $('#drop');
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', async e => {
  e.preventDefault();
  drop.classList.remove('over');
  const entries = [...e.dataTransfer.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean);
  if (!entries.length) return addFiles(e.dataTransfer.files);
  const files = [];
  async function walk(entry, path = '') {
    if (entry.isFile) {
      const file = await new Promise((resolve, reject) => entry.file(resolve, reject));
      Object.defineProperty(file, 'webkitRelativePath', {value: path + file.name});
      files.push(file);
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      for (;;) {
        const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
        if (!batch.length) break;
        for (const child of batch) await walk(child, path + entry.name + '/');
      }
    }
  }
  for (const entry of entries) await walk(entry);
  addFiles(files);
});

$('#link-form').addEventListener('submit', async e => {
  e.preventDefault();
  if (busy) return;
  const links = parseLinks($('#link-input').value);
  if (!links.length) return say('#source-status', 'Paste a Google Drive folder or file link, or a direct link to a video file.');
  const unsupported = links.filter(l => l.kind === 'unsupported');
  busy = true;
  $('#link-load').disabled = true;
  try {
    const remote = [];
    for (const link of links) {
      if (link.kind === 'drive-folder') {
        say('#source-status', 'Reading the Drive folder…');
        const res = await fetch('./api/drive-folder?folder=' + encodeURIComponent(link.id), {headers: {Accept: 'application/json'}});
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw Error(body.error || 'Could not read that Drive folder.');
        for (const file of body.files) remote.push({name: file.name, url: driveDownloadUrl(file.id)});
      } else if (link.kind === 'drive-file') {
        remote.push({name: `drive-${link.id.slice(0, 8)}.mp4`, url: driveDownloadUrl(link.id)});
      } else if (link.kind === 'url') {
        remote.push({name: link.name, url: link.url});
      }
    }
    const files = [];
    for (const [i, item] of remote.entries()) {
      say('#source-status', `Downloading ${i + 1} of ${remote.length}: ${item.name}`);
      try {
        files.push(await downloadVideo(item.url, item.name.split('/').pop(), {
          onProgress: (share, bytes) => say('#source-status', `Downloading ${i + 1} of ${remote.length}: ${item.name} · ${share === null ? sizeLabel(bytes) : Math.round(share * 100) + '%'}`),
        }));
      } catch (error) {
        say('#source-status', `Skipped ${item.name}: ${error.message}`);
        await new Promise(r => setTimeout(r, 1200));
      }
    }
    if (files.length) addFiles(files);
    else throw Error('None of the videos could be downloaded. Check the sharing setting, or download the folder and choose it from this device.');
    if (unsupported.length) say('#source-status', `${files.length} clip(s) added. ${unsupported.length} link(s) weren’t a Drive link or video file and were skipped.`);
  } catch (error) {
    say('#source-status', error instanceof TypeError
      ? 'The download was blocked. Some hosts don’t allow browser downloads; download the files and choose them from this device.'
      : error.message);
  } finally {
    busy = false;
    $('#link-load').disabled = false;
  }
});

// ---------- 2. Clip list ----------
function renderClips() {
  $('#clips-panel').hidden = !clips.length;
  const list = $('#clip-list');
  list.replaceChildren(...clips.map((clip, i) => el('li', {},
    el('span', {class: 'num'}, i + 1),
    el('span', {class: 'name'}, clip.name, el('span', {class: 'state' + (clip.error ? ' error' : '')}, ' · ', clip.error || clip.note || clip.status)),
    el('span', {class: 'row'},
      el('button', {class: 'button small', type: 'button', 'aria-label': `Move ${clip.name} up`, disabled: i === 0 || busy, onclick: () => move(i, -1)}, '↑'),
      el('button', {class: 'button small', type: 'button', 'aria-label': `Move ${clip.name} down`, disabled: i === clips.length - 1 || busy, onclick: () => move(i, 1)}, '↓')),
    el('button', {class: 'button small', type: 'button', disabled: busy, onclick: () => remove(i)}, 'Remove'))));
  $('#analyze').disabled = busy || !clips.length;
}
function move(i, step) {
  [clips[i], clips[i + step]] = [clips[i + step], clips[i]];
  if (plan) buildPlan(); renderClips();
}
function remove(i) {
  const [gone] = clips.splice(i, 1);
  if (gone.url) URL.revokeObjectURL(gone.url);
  if (plan) buildPlan(); renderClips();
  if (!clips.length) $('#plan-panel').hidden = true;
}
$('#clear-clips').addEventListener('click', () => {
  if (busy) return;
  for (const clip of clips) if (clip.url) URL.revokeObjectURL(clip.url);
  clips.length = 0; plan = null; overrides = new Map();
  $('#plan-panel').hidden = true;
  renderClips();
});

// ---------- 3. Analyze on device ----------
function metadata(clip) {
  clip.url ||= URL.createObjectURL(clip.file);
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.onloadedmetadata = () => resolve({duration: video.duration, width: video.videoWidth, height: video.videoHeight});
    video.onerror = () => reject(Error('This browser can’t play this file.'));
    video.src = clip.url;
  });
}

async function audio16k(file) {
  const context = new (window.AudioContext || window.webkitAudioContext)({sampleRate: 16000});
  try {
    const buffer = await context.decodeAudioData(await file.arrayBuffer());
    const mono = new Float32Array(buffer.length);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < mono.length; i++) mono[i] += data[i] / buffer.numberOfChannels;
    }
    return mono;
  } finally { context.close(); }
}

let worker = null;
let warmed = false;
const pending = new Map();
function ensureWorker() {
  if (!worker) {
    worker = new Worker(new URL('./word-transcribe-worker.js', import.meta.url), {type: 'module'});
    worker.onmessage = ({data}) => {
      if (data.warmed !== undefined) { warmed = Boolean(data.warmed); return; }
      const job = pending.get(data.id);
      if (!job) return;
      if (data.progress) return job.onProgress(data.progress);
      pending.delete(data.id);
      data.error ? job.reject(Error(data.error)) : job.resolve(data);
    };
  }
  return worker;
}
function warmWorker() {
  if (warmed) return;
  try { ensureWorker().postMessage({id: 'warmup', action: 'warmup'}); } catch {}
}
function transcribe(id, samples, duration, onProgress) {
  ensureWorker();
  return new Promise((resolve, reject) => {
    pending.set(id, {resolve, reject, onProgress});
    worker.postMessage({id, samples, duration});
  });
}

let sharedEncoder = null;
let sharedEncoderPromise = null;
let ffmpegChain = Promise.resolve();
function runWithFFmpeg(task) {
  const next = ffmpegChain.then(async () => {
    if (!sharedEncoder) {
      sharedEncoderPromise ||= (async () => {
        const {FFmpeg} = await import('./vendor/ffmpeg/index.js');
        const inst = new FFmpeg();
        await inst.load({
          coreURL: new URL('./vendor/core/ffmpeg-core.js', import.meta.url).href,
          wasmURL: new URL('./vendor/core/ffmpeg-core.wasm', import.meta.url).href,
        });
        sharedEncoder = inst;
        return inst;
      })().catch(error => { sharedEncoderPromise = null; throw error; });
      await sharedEncoderPromise;
    }
    return task(sharedEncoder);
  });
  ffmpegChain = next.catch(() => {});
  return next;
}

async function convertClipToMp4(clip, onStatus) {
  const ext = clipExtension(clip.name);
  const input = `conv_${clip.id}.${ext}`;
  const output = `conv_${clip.id}.mp4`;
  return runWithFFmpeg(async encoder => {
    onStatus?.(`converting .${ext} to MP4 on this device`);
    await encoder.writeFile(input, new Uint8Array(await clip.file.arrayBuffer()));
    try {
      const code = await encoder.exec(normalizeArgs({input, output}));
      if (code !== 0) throw Error(`Could not convert ${clip.name} (${ext.toUpperCase()}) in this browser.`);
      const data = await encoder.readFile(output);
      return new File([data], convertedFileName(clip.name), {type: 'video/mp4'});
    } finally {
      try { await encoder.deleteFile(input); } catch {}
      try { await encoder.deleteFile(output); } catch {}
    }
  });
}

async function prepareClip(clip) {
  let meta = null;
  let metaError = null;
  let samples = null;
  try { meta = await metadata(clip); } catch (err) { metaError = err; }
  if (!metaError) {
    try { samples = await audio16k(clip.file); } catch { samples = null; }
  }
  const needsFallback = shouldTryTranscodeFallback(clip.file, metaError, Boolean(samples?.length));
  return {meta, samples, metaError, needsFallback};
}

$('#analyze').addEventListener('click', async () => {
  if (busy) return;
  busy = true; renderClips();
  // Start downloading/compiling the speech model immediately while decoding clip 1.
  warmWorker();
  try {
    const todo = clips.filter(c => c.status !== 'done');
    const prepared = new Map();
    const startPrepare = clip => {
      if (!clip || prepared.has(clip.id)) return;
      prepared.set(clip.id, prepareClip(clip));
    };
    if (todo.length) startPrepare(todo[0]);

    for (const [idx, clip] of todo.entries()) {
      const i = clips.indexOf(clip);
      const step = text => { clip.note = text; renderClips(); say('#analyze-status', `Clip ${i + 1} of ${clips.length}: ${text}`); };
      try {
        clip.error = null;
        step('reading video and audio');
        let {meta, samples, metaError, needsFallback} = await prepared.get(clip.id);
        if (needsFallback && !clip.converted) {
          try {
            const convertedFile = await convertClipToMp4(clip, step);
            if (clip.url) { URL.revokeObjectURL(clip.url); clip.url = null; }
            clip.sourceFile = clip.file;
            clip.file = convertedFile;
            clip.converted = true;
            meta = await metadata(clip);
            metaError = null;
            try { samples = await audio16k(clip.file); } catch { samples = null; }
          } catch (convErr) {
            if (metaError) throw convErr;
          }
        }
        if (metaError) throw metaError;
        Object.assign(clip, meta);
        // Overlap decoding the next clip while Whisper transcribes the current one.
        if (idx + 1 < todo.length) startPrepare(todo[idx + 1]);
        clip.hasAudio = Boolean(samples?.length);
        if (clip.hasAudio) {
          const levels = analyzeLevels(samples, 16000);
          clip.envelope = {rate: 20, values: levels.levels.map(l => l.rms)};
          clip.silent = levels.silent;
          step('listening (first run downloads a ~80 MB speech model)');
          const result = await transcribe(clip.id, samples, clip.duration, p => step(p === 'loading-model' ? 'loading speech model' : 'transcribing'));
          clip.words = result.words;
          clip.status = 'done';
          clip.note = `${fmt(clip.duration)} · ${result.words.length} words${clip.converted ? ' · converted to MP4' : ''}`;
        } else {
          clip.words = [];
          clip.status = 'done';
          clip.note = `${fmt(clip.duration)} · no audio track, kept whole${clip.converted ? ' · converted to MP4' : ''}`;
        }
      } catch (error) {
        clip.error = error.message;
        clip.status = 'failed';
        if (idx + 1 < todo.length) startPrepare(todo[idx + 1]);
      }
      renderClips();
    }
    const ready = clips.filter(c => c.status === 'done');
    if (!ready.length) throw Error('No clip could be analysed.');
    overrides = new Map();
    buildPlan();
    say('#analyze-status', ready.length === clips.length ? 'Done. Review the cuts below.' : `Done with ${ready.length} of ${clips.length} clips. Failed clips are left out.`);
  } catch (error) {
    say('#analyze-status', error.message);
  } finally {
    busy = false; renderClips();
  }
});

// ---------- 4. Plan + review ----------
function buildPlan() {
  const ready = clips.filter(c => c.status === 'done');
  if (!ready.length) { plan = null; $('#plan-panel').hidden = true; return; }
  plan = planSmartMerge(ready.map(c => ({id: c.id, name: c.name, duration: c.duration, words: c.words, envelope: c.envelope, silent: c.silent})), {keepOrder: true});
  renderPlan();
}

function finalKeep(clipPlan) {
  const o = overrides.get(clipPlan.id) || {restored: [], removed: []};
  return subtract(mergeRanges([...clipPlan.keep, ...o.restored]), o.removed).filter(r => r.end - r.start >= 0.1);
}
function keptShare(range, keep) {
  let inside = 0;
  for (const r of keep) inside += Math.max(0, Math.min(r.end, range.end) - Math.max(r.start, range.start));
  return inside / Math.max(0.01, range.end - range.start);
}
function toggle(clipId, range, keepIt) {
  const o = overrides.get(clipId) || {restored: [], removed: []};
  const same = r => Math.abs(r.start - range.start) < 1e-3 && Math.abs(r.end - range.end) < 1e-3;
  o.restored = o.restored.filter(r => !same(r));
  o.removed = o.removed.filter(r => !same(r));
  (keepIt ? o.restored : o.removed).push({start: range.start, end: range.end});
  overrides.set(clipId, o);
  renderPlan();
}
function timeline() {
  return plan.clips.flatMap(c => finalKeep(c).map(r => ({clip: clips.find(x => x.id === c.id), ...r})));
}

const KIND = {repeat: 'repeated lines', 'false-start': 'false starts', stutter: 'stutters', filler: 'fillers', 'dead-air': 'pauses and dead air'};
function renderPlan() {
  $('#plan-panel').hidden = false;
  const segments = timeline();
  const merged = segments.reduce((s, r) => s + r.end - r.start, 0);
  const stats = [['Clips', plan.summary.clips], ['Raw footage', fmt(plan.summary.sourceSeconds)], ['Merged video', fmt(merged)],
    ...Object.entries(plan.summary.counts).map(([k, n]) => [KIND[k] || k, n])];
  $('#summary').replaceChildren(...stats.map(([label, value]) => el('div', {class: 'stat'}, el('b', {}, value), label)));
  $('#plan').replaceChildren(...plan.clips.map(clipPlan => {
    const keep = finalKeep(clipPlan);
    const lineRanges = clipPlan.lines.map(l => ({start: l.start, end: l.end}));
    const lines = clipPlan.lines.map(line => {
      const kept = keptShare(line, keep) > 0.5;
      const cue = line.delivery;
      const chipClass = cue.label === 'steady' ? 'steady' : cue.label === 'hesitant' ? 'hesitant' : 'some';
      const box = el('input', {type: 'checkbox', checked: kept, 'aria-label': `Keep “${line.text}”`,
        onchange: e => toggle(clipPlan.id, line, e.target.checked)});
      return el('li', {class: 'line' + (kept ? '' : ' cut')}, box,
        el('span', {class: 'time'}, fmt(line.start)),
        el('span', {},
          el('span', {class: 'text'}, line.text),
          el('span', {class: 'chip ' + chipClass, title: 'Delivery cues: audio measurements, not a read on feelings'}, cue.label),
          line.cut ? el('span', {class: 'why'}, line.cut.reason) : null,
          line.review ? el('span', {class: 'why review'}, line.review) : null,
          cue.notes.length ? el('span', {class: 'cues'}, cue.notes.join(' · ')) : null));
    });
    const smallCuts = clipPlan.cuts.filter(c => !lineRanges.some(l => Math.abs(l.start - c.start) < 1e-3 && Math.abs(l.end - c.end) < 1e-3));
    const others = smallCuts.length ? el('details', {class: 'other-cuts'},
      el('summary', {}, `${smallCuts.length} small cut${smallCuts.length === 1 ? '' : 's'} (fillers, stutters, pauses)`),
      ...smallCuts.map(cut => el('label', {},
        el('input', {type: 'checkbox', checked: keptShare(cut, keep) < 0.5, onchange: e => toggle(clipPlan.id, cut, !e.target.checked)}),
        ` Cut ${fmt(cut.start)}–${fmt(cut.end)}: ${cut.reason}`))) : null;
    const keptSeconds = keep.reduce((s, r) => s + r.end - r.start, 0);
    return el('section', {class: 'clip-plan'},
      el('h3', {}, `${clipPlan.name} · ${fmt(clipPlan.duration)} → ${fmt(keptSeconds)}`),
      clipPlan.lines.length ? el('ol', {class: 'lines'}, ...lines) : el('p', {class: 'small'}, 'No speech found in this clip.'),
      others);
  }));
}

// ---------- 5. Preview ----------
const preview = $('#preview');
let playing = null;
function playSegment(list, index) {
  if (index >= list.length) { playing = null; say('#preview-status', 'End of merged preview.'); return; }
  const seg = list[index];
  playing = {list, index};
  const start = () => { preview.currentTime = seg.start; preview.play().catch(() => {}); };
  if (preview.dataset.clip !== seg.clip.id) {
    preview.dataset.clip = seg.clip.id;
    preview.src = seg.clip.url;
    preview.addEventListener('loadedmetadata', start, {once: true});
  } else start();
  say('#preview-status', `Part ${index + 1} of ${list.length} · ${seg.clip.name} ${fmt(seg.start)}–${fmt(seg.end)}`);
}
preview.addEventListener('timeupdate', () => {
  if (!playing) return;
  const seg = playing.list[playing.index];
  if (preview.currentTime >= seg.end - 0.03) playSegment(playing.list, playing.index + 1);
});
preview.addEventListener('pause', () => { if (playing && !preview.ended && preview.currentTime < playing.list[playing.index].end - 0.05) playing = null; });
$('#preview-play').addEventListener('click', () => { if (plan) playSegment(timeline(), 0); });

// ---------- 6. Export ----------
$('#download-plan').addEventListener('click', () => {
  if (!plan) return;
  const edit = {schema: 'cutline-smart-merge/v1', createdAt: new Date().toISOString(),
    clips: plan.clips.map(c => ({name: c.name, duration: c.duration, keep: finalKeep(c), cuts: c.cuts, lines: c.lines})), takes: plan.takes};
  save(new Blob([JSON.stringify(edit, null, 2)], {type: 'application/json'}), 'cutline-merge-plan.json');
});
function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = el('a', {href: url, download: name});
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

$('#export').addEventListener('click', async () => {
  if (!plan || busy) return;
  busy = true;
  $('#export').disabled = true;
  let encoder = null;
  try {
    say('#export-status', 'Loading the video encoder on this device…');
    await runWithFFmpeg(async loaded => {
      encoder = loaded;
      const used = plan.clips.map(c => ({plan: c, clip: clips.find(x => x.id === c.id), keep: finalKeep(c)})).filter(x => x.keep.length);
      if (!used.length) throw Error('Every part is cut. Keep at least one line.');
      const {width, height} = outputSize(used.map(x => x.clip));
      const parts = [];
      let current = 0;
      const onProgress = ({progress}) => say('#export-status', `Encoding clip ${current + 1} of ${used.length}… ${Math.max(0, Math.min(99, Math.round(progress * 100)))}%`);
      encoder.on('progress', onProgress);
      try {
        for (const [i, item] of used.entries()) {
          current = i;
          const ext = clipExtension(item.clip.file?.name || item.clip.name);
          const input = `in${i}.${ext}`, output = `part${i}.mp4`;
          say('#export-status', `Encoding clip ${i + 1} of ${used.length}…`);
          await encoder.writeFile(input, new Uint8Array(await item.clip.file.arrayBuffer()));
          const code = await encoder.exec(partArgs({input, output, keep: item.keep, width, height, hasAudio: item.clip.hasAudio}));
          await encoder.deleteFile(input);
          if (code !== 0) throw Error(`Could not encode ${item.clip.name}.`);
          parts.push(output);
        }
        say('#export-status', 'Joining the parts…');
        await encoder.writeFile('parts.txt', new TextEncoder().encode(concatList(parts)));
        const code = await encoder.exec(['-f', 'concat', '-safe', '0', '-i', 'parts.txt', '-c', 'copy', '-movflags', '+faststart', 'merged.mp4']);
        if (code !== 0) throw Error('Could not join the parts.');
        const data = await encoder.readFile('merged.mp4');
        save(new Blob([data], {type: 'video/mp4'}), 'cutline-merged.mp4');
        say('#export-status', 'Merged MP4 exported. Watch it once before you post it.');
      } finally {
        encoder.off?.('progress', onProgress);
        for (const f of [...parts, 'parts.txt', 'merged.mp4']) {
          try { await encoder.deleteFile(f); } catch {}
        }
      }
    });
  } catch (error) {
    say('#export-status', 'Export failed: ' + error.message);
  } finally {
    busy = false;
    $('#export').disabled = false;
  }
});

renderClips();
