// Smart merge: bring raw clips -> transcribe on device -> plan -> review -> export.
// Mounted inside the studio ("Many raw clips") and on the standalone /merge.html.
import {runEditorPass, editorLines} from './merge-editor.js';
import {encoderCount, deviceLimits, planJobs, runJobs} from './merge-export.js';
import {planSmartMerge, mergeRanges, subtract, naturalCompare, partArgs, joinArgs, concatList, outputSize} from './take-plan.js';
import {countFinished} from './work-counter.js';
import {parseLinks, driveDownloadUrl, isVideoFile, downloadVideo, parseProbeLog} from './merge-sources.js';
import {analyzeLevels} from './analyzer.js';
import {isFallbackContainer} from './merge-convert.js';
import {packClipsIntoBatches, unpackBatchWords} from './clip-batch.js';
import {isHindiCode} from './speech-language.js';
import {ASR_PROVIDERS, transcribeWithCloud} from './cloud-asr.js';

const LANG_KEY = 'cutline.merge.language';
const ASR_PROVIDER_KEY = 'cutline.merge.asrProvider';
const EXPORT_QUALITY_KEY = 'cutline.merge.exportQuality';
const asrKeyStorage = provider => `cutline.merge.asrKey.${provider}`;

// /merge.html is cross-origin isolated (vercel.json), so Chrome only starts
// workers whose script also carries an embedder policy. The query gives these two
// scripts their own cache entry: a copy cached before that header was added would
// be revalidated with a 304, which does not carry the header, and stay blocked.
export const SPEECH_WORKER_URL = './word-transcribe-worker.js?isolated';
export const FFMPEG_WORKER_URL = './worker.js?isolated'; // relative to vendor/ffmpeg/

let worker = null;
const warmedLangs = new Set();
const pending = new Map();
// Ends the worker and every clip waiting on it; the next run starts a fresh one.
function stopWorker(error) {
  worker?.terminate();
  worker = null;
  warmedLangs.clear();
  const waiting = [...pending.values()];
  pending.clear();
  for (const job of waiting) job.reject(error);
}
// fetch that ends when the run is cancelled or a request takes too long.
export function timedFetch(signal, ms, fetchImpl = globalThis.fetch) {
  return (url, options = {}) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(Error('The service took too long to answer.')), ms);
    timer.unref?.();
    const stop = () => controller.abort(signal.reason);
    if (signal?.aborted) stop(); else signal?.addEventListener('abort', stop, {once: true});
    return fetchImpl(url, {...options, signal: controller.signal});
  };
}
function ensureWorker() {
  if (!worker) {
    worker = new Worker(new URL(SPEECH_WORKER_URL, import.meta.url), {type: 'module'});
    worker.onmessage = ({data}) => {
      if (data.warmed !== undefined) {
        if (data.warmed) warmedLangs.add(isHindiCode(data.language) ? 'hi' : 'base');
        return;
      }
      const job = pending.get(data.id);
      if (!job) return;
      if (data.progress) return job.onProgress(data.progress);
      pending.delete(data.id);
      data.error ? job.reject(Error(data.error)) : job.resolve(data);
    };
    worker.onerror = () => stopWorker(Error('The speech model could not start on this device.'));
  }
  return worker;
}
// Start downloading the right speech model while the first clip is still decoding.
function warmWorker(language = 'auto') {
  const bucket = isHindiCode(language) ? 'hi' : 'base';
  if (warmedLangs.has(bucket)) return;
  try { ensureWorker().postMessage({id: 'warmup-' + bucket, action: 'warmup', language}); } catch {}
}
function transcribe(id, samples, duration, onProgress, language = 'auto') {
  ensureWorker();
  return new Promise((resolve, reject) => {
    pending.set(id, {resolve, reject, onProgress});
    worker.postMessage({id, samples, duration, keepQuiet: true, language});
  });
}
const STAGES = {'loading-model': 'loading speech model', 'detecting-language': 'listening for the language',
  'loading-hindi-model': 'Hindi heard: loading the Hindi speech model (about 760 MB the first time)', transcribing: 'transcribing'};

// When the browser can't open a clip (HEVC .mov, .mkv, odd audio codecs),
// FFmpeg.wasm reads it instead: it extracts 16 kHz mono audio for the speech
// model and, if needed, makes a small H.264 copy for the preview player.
// Export always encodes from the original file.
let decoder = null;
async function openFFmpeg() {
  const {FFmpeg} = await import('./vendor/ffmpeg/index.js');
  const ffmpeg = new FFmpeg();
  try {
    await ffmpeg.load({classWorkerURL: FFMPEG_WORKER_URL,
      coreURL: new URL('./vendor/core/ffmpeg-core.js', import.meta.url).href,
      wasmURL: new URL('./vendor/core/ffmpeg-core.wasm', import.meta.url).href});
  } catch (error) { ffmpeg.terminate(); throw error; }
  return ffmpeg;
}
async function getDecoder() {
  decoder ||= openFFmpeg().catch(error => { decoder = null; throw error; });
  return decoder;
}
export function releaseDecoder() {
  if (!decoder) return;
  decoder.then(f => f.terminate()).catch(() => {});
  decoder = null;
}
async function decodeWithFFmpeg(file, {needPreview}) {
  const ffmpeg = await getDecoder();
  const ext = (file.name.split('.').pop() || 'mov').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mov';
  const input = 'probe.' + ext;
  let log = '';
  const onLog = ({message}) => { log += message + '\n'; };
  ffmpeg.on('log', onLog);
  try {
    await ffmpeg.writeFile(input, new Uint8Array(await file.arrayBuffer()));
    await ffmpeg.exec(['-hide_banner', '-i', input]);
    const info = parseProbeLog(log);
    if (!info.hasVideo || !(info.duration > 0)) throw Error('This file has no readable video.');
    let samples = null;
    if (info.hasAudio && await ffmpeg.exec(['-i', input, '-vn', '-map', '0:a:0', '-ac', '1', '-ar', '16000', '-f', 'f32le', 'audio.raw']) === 0) {
      const raw = await ffmpeg.readFile('audio.raw');
      samples = new Float32Array(raw.slice(0, raw.byteLength - (raw.byteLength % 4)).buffer);
      await ffmpeg.deleteFile('audio.raw');
    }
    let preview = null;
    if (needPreview) {
      const code = await ffmpeg.exec(['-i', input, '-map', '0:v:0', ...(info.hasAudio ? ['-map', '0:a:0?', '-c:a', 'aac', '-ac', '2'] : []),
        '-vf', 'scale=-2:min(720\\,ih)', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'preview.mp4']);
      if (code !== 0) throw Error('Could not convert this file for preview.');
      preview = new File([await ffmpeg.readFile('preview.mp4')], 'preview.mp4', {type: 'video/mp4'});
      await ffmpeg.deleteFile('preview.mp4');
    }
    return {info, samples, preview};
  } finally {
    ffmpeg.off('log', onLog);
    await ffmpeg.deleteFile(input).catch(() => {});
  }
}

let counter = 0;
export function smartMergeMarkup({standalone = false} = {}) {
  const n = ++counter;
  return `
  <section class="sm-panel" aria-labelledby="sm-sources-${n}">
    <h3 id="sm-sources-${n}">1. Bring the clips</h3>
    <div class="sm-sources">
      <div class="sm-drop" data-m="drop" tabindex="0">
        <p><strong>Drop videos or a folder here</strong></p>
        <div class="sm-row">
          <label class="button">Choose a folder<input data-m="pick-folder" type="file" webkitdirectory multiple hidden></label>
          <label class="button">Choose files<input data-m="pick-files" type="file" accept="video/*,.mov,.mp4,.m4v,.webm,.mkv" multiple hidden></label>
        </div>
        <p class="sm-small">Works with Google Drive, Dropbox or iCloud folders synced to this computer.</p>
      </div>
      <form class="sm-link" data-m="link-form">
        <label for="sm-link-${n}"><strong>Or paste a link</strong></label>
        <textarea id="sm-link-${n}" data-m="link-input" rows="3" placeholder="https://drive.google.com/drive/folders/…&#10;One link per line: Drive folders, Drive files or direct .mp4 links"></textarea>
        <button class="button primary" data-m="link-load">Load from link</button>
        <p class="sm-small">Drive links must be shared as “Anyone with the link”. Cutline streams Drive videos through its Edge relay without storing them.</p>
      </form>
    </div>
    <p data-m="source-status" role="status" class="sm-status"></p>
  </section>
  <section class="sm-panel" data-m="clips-panel" aria-labelledby="sm-clips-${n}" hidden>
    <div class="sm-head">
      <h3 id="sm-clips-${n}">2. Clips, in order</h3>
      <button class="button" data-m="clear-clips" type="button">Clear all</button>
    </div>
    <p class="sm-small">Sorted by file name (IMG_0002 before IMG_0010). Move clips to change the story order.</p>
    <ol data-m="clip-list" class="sm-clip-list"></ol>
    <label class="sm-small sm-editor-opt">Spoken language <select data-m="language"><option value="auto">Detect automatically</option><option value="hi">Hindi / Hinglish (देवनागरी)</option><option value="en">English</option></select></label>
    <label class="sm-small sm-editor-opt">Speech engine <select data-m="asr-provider">${ASR_PROVIDERS.map(p => `<option value="${p.id}">${p.label}</option>`).join('')}</select></label>
    <label class="sm-small sm-editor-opt" data-m="asr-key-wrap" hidden><span data-m="asr-key-label">API key</span> <input data-m="asr-key" type="password" autocomplete="off" placeholder="API key"> <button class="button small" data-m="asr-key-clear" type="button">Clear</button> <span data-m="asr-key-saved" class="sm-small" role="status"></span> <span class="sm-small">Saved only in this browser. Audio and key go straight to the provider you chose, never to Cutline.</span></label>
    <label class="sm-small sm-editor-opt"><input type="checkbox" data-m="editor-on" checked> Editor pass: an AI editor reads the script and removes only whole repeated, abandoned or off-script lines. Sends the words (never the audio or video) to Cutline's AI.</label>
    <button class="button primary" data-m="analyze" type="button" disabled>Find the best takes</button>
    <button class="button" data-m="cancel-analyze" type="button" hidden>Cancel</button>
    <p data-m="analyze-status" role="status" class="sm-status"></p>
  </section>
  <section class="sm-panel" data-m="plan-panel" aria-labelledby="sm-plan-${n}" hidden>
    <div class="sm-head">
      <h3 id="sm-plan-${n}">3. Review the cuts</h3>
      <div class="sm-row">
        <label class="sm-small">Quality <select data-m="export-quality"><option value="720">Fast 720p (~3× faster)</option><option value="1080">Full 1080p</option></select></label>
        <button class="button" data-m="preview-play" type="button">Play merged preview</button>
        ${standalone ? '' : '<button class="button primary" data-m="use-in-studio" type="button">Open merged video in the studio</button>'}
        <button class="button${standalone ? ' primary' : ''}" data-m="export" type="button">Export MP4</button>
      </div>
    </div>
    <div data-m="summary" class="sm-summary"></div>
    <div class="sm-preview-wrap">
      <video data-m="preview" playsinline controls></video>
      <p data-m="preview-status" class="sm-small" role="status"></p>
    </div>
    <p class="sm-small sm-note">Delivery cues are audio measurements only: pace against this speaker’s own average, pauses inside a line, filler words, volume and trailing off. They help pick between takes. They can’t tell how confident someone feels, so listen before you publish.</p>
    <div data-m="plan"></div>
    <div class="sm-row">
      <button class="button" data-m="download-plan" type="button">Download edit list (JSON)</button>
    </div>
    <p data-m="export-status" role="status" class="sm-status"></p>
  </section>`;
}

// What the studio's agents can read: counts, timings, reasons and delivery
// labels only. No transcript text, file contents or footage.
let latest = null;
export function getSmartMergeSnapshot() {
  return latest ? structuredClone(latest) : {active: false, note: 'No raw clips have been merged in this session. The visitor can choose "Many raw clips" at the top of the studio.'};
}

// onPlan receives the finished edit list each time clips are analysed (used by cut-test.html).
export function mountSmartMerge(root, {onUse = null, onPlan = null} = {}) {
  root.innerHTML = smartMergeMarkup({standalone: !onUse});
  const $ = name => root.querySelector(`[data-m="${name}"]`);
  const clips = [];
  let plan = null;
  let overrides = new Map(); // clipId -> {restored: [], removed: []}
  // Editor pass decisions keyed by line (clip id + start), so they survive
  // reordering clips. null = the built-in rules decide.
  let editorCuts = null;
  let editorNote = '';
  let busy = false;
  let activeRun = null;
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
  const probeDurations = added => {
    // Load lightweight duration metadata in the background so downloaded clips
    // visibly populate instead of sitting as bare file sizes.
    (async () => {
      for (const clip of added) {
        if (!clips.includes(clip) || clip.duration) continue;
        try {
          const meta = await metadata(clip);
          if (!clips.includes(clip)) continue;
          Object.assign(clip, meta);
          clip.note = `${sizeLabel(clip.file.size)} · ${fmt(clip.duration)}`;
        } catch {
          if (!clips.includes(clip)) continue;
          clip.note = `${sizeLabel(clip.file.size)} · will convert on analyze`;
        }
        renderClips();
      }
    })();
  };

  function addFiles(files) {
    const videos = [...files].filter(isVideoFile);
    if (!videos.length) { say('source-status', 'No videos found there. Cutline reads MP4, MOV, M4V and WebM clips.'); return; }
    const added = [];
    for (const file of videos) {
      const name = file.webkitRelativePath || file.name;
      const clip = {id: 'c' + nextId++, file, name, status: 'ready', note: sizeLabel(file.size)};
      clips.push(clip);
      added.push(clip);
    }
    clips.sort((a, b) => naturalCompare(a.name, b.name));
    plan = null;
    say('source-status', `${videos.length} clip${videos.length === 1 ? '' : 's'} ready below — click Find the best takes.`);
    renderClips();
    probeDurations(added);
    $('clips-panel').scrollIntoView?.({behavior: 'smooth', block: 'nearest'});
  }
  const sizeLabel = bytes => bytes > 1e9 ? (bytes / 1e9).toFixed(1) + ' GB' : (bytes / 1e6).toFixed(1) + ' MB';

  try {
    const savedQuality = localStorage.getItem(EXPORT_QUALITY_KEY);
    if (savedQuality === '720' || savedQuality === '1080') $('export-quality').value = savedQuality;
  } catch {}
  $('export-quality')?.addEventListener('change', () => {
    try { localStorage.setItem(EXPORT_QUALITY_KEY, $('export-quality').value); } catch {}
  });
  $('pick-folder').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
  $('pick-files').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
  try {
    const savedLang = localStorage.getItem(LANG_KEY);
    if (savedLang && [...$('language').options].some(o => o.value === savedLang)) $('language').value = savedLang;
  } catch {}
  $('language').addEventListener('change', () => {
    try { localStorage.setItem(LANG_KEY, $('language').value); } catch {}
    if ($('asr-provider').value === 'local' && $('language').value !== 'auto') warmWorker($('language').value);
  });
  const syncSavedBadge = () => {
    const saved = $('asr-key')?.value?.trim();
    if ($('asr-key-saved')) $('asr-key-saved').textContent = saved ? 'Saved ✓' : '';
  };
  const notifyAsrSync = () => {
    try { window.dispatchEvent(new CustomEvent('cutline-asr-settings-changed')); } catch {}
  };
  const loadSavedKey = provider => {
    try { return localStorage.getItem(asrKeyStorage(provider)) || ''; } catch { return ''; }
  };
  const saveKey = (provider, value) => {
    if (!provider || provider === 'local') return;
    try {
      const trimmed = String(value || '').trim();
      if (trimmed) localStorage.setItem(asrKeyStorage(provider), trimmed);
      else localStorage.removeItem(asrKeyStorage(provider));
    } catch {}
    syncSavedBadge();
    notifyAsrSync();
  };
  const applyStoredAsr = () => {
    try {
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang && [...$('language').options].some(o => o.value === savedLang)) $('language').value = savedLang;
      const savedProvider = localStorage.getItem(ASR_PROVIDER_KEY);
      if (savedProvider && [...$('asr-provider').options].some(o => o.value === savedProvider)) $('asr-provider').value = savedProvider;
    } catch {}
    syncAsrProvider();
  };
  const syncAsrProvider = () => {
    const picked = ASR_PROVIDERS.find(p => p.id === $('asr-provider').value) || ASR_PROVIDERS[0];
    const isCloud = picked.id !== 'local';
    $('asr-key-wrap').hidden = !isCloud;
    if (isCloud) {
      $('asr-key-label').textContent = picked.keyLabel;
      $('asr-key').placeholder = picked.placeholder;
      $('asr-key').value = loadSavedKey(picked.id);
    }
    syncSavedBadge();
  };
  $('asr-provider').addEventListener('change', () => {
    try { localStorage.setItem(ASR_PROVIDER_KEY, $('asr-provider').value); } catch {}
    syncAsrProvider();
    notifyAsrSync();
  });
  for (const evt of ['input', 'change']) {
    $('asr-key').addEventListener(evt, () => saveKey($('asr-provider').value, $('asr-key').value));
  }
  $('asr-key-clear')?.addEventListener('click', () => {
    $('asr-key').value = '';
    saveKey($('asr-provider').value, '');
  });
  window.addEventListener('cutline-asr-settings-changed', () => {
    if (document.activeElement === $('asr-key')) return;
    applyStoredAsr();
  });
  window.addEventListener('storage', e => {
    if (e.key === LANG_KEY || e.key === ASR_PROVIDER_KEY || (e.key && e.key.startsWith('cutline.merge.asrKey.'))) applyStoredAsr();
  });
  applyStoredAsr();
  const drop = $('drop');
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

  $('link-form').addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    const links = parseLinks($('link-input').value);
    if (!links.length) return say('source-status', 'Paste a Google Drive folder or file link, or a direct link to a video file.');
    const unsupported = links.filter(l => l.kind === 'unsupported');
    busy = true;
    $('link-load').disabled = true;
    try {
      const remote = [];
      for (const link of links) {
        if (link.kind === 'drive-folder') {
          say('source-status', 'Reading the Drive folder…');
          const res = await fetch('./api/drive-folder?folder=' + encodeURIComponent(link.id), {headers: {Accept: 'application/json'}});
          const body = await res.json().catch(() => ({}));
          if (!res.ok) throw Error(body.error || 'Could not read that Drive folder.');
          for (const file of body.files) remote.push({name: file.name, url: driveDownloadUrl(file.id), driveId: file.id});
        } else if (link.kind === 'drive-file') {
          remote.push({name: `drive-${link.id.slice(0, 8)}.mp4`, url: driveDownloadUrl(link.id), driveId: link.id});
        } else if (link.kind === 'url') {
          remote.push({name: link.name, url: link.url});
        }
      }
      const files = [];
      const failed = [];
      const active = new Map();
      let completed = 0;
      let limitMessage = '';
      const updateStatus = () => {
        const current = [...active.values()].slice(0, 2).join(', ');
        say('source-status', `Downloading ${completed}/${remote.length} via Cutline relay${current ? ` (${current})` : ''}…`);
      };
      const downloadOne = async item => {
        const name = item.name.split('/').pop();
        const isDrive = Boolean(item.driveId);
        const fetchUrl = isDrive
          ? './api/drive-file?id=' + encodeURIComponent(item.driveId)
          : item.url;
        const controller = new AbortController();
        let timer = setTimeout(() => controller.abort(Error('timed out waiting for Drive')), 45_000);
        const resetTimer = () => {
          clearTimeout(timer);
          timer = setTimeout(() => controller.abort(Error('download stalled')), 45_000);
        };
        active.set(item.name, name);
        updateStatus();
        try {
          const file = await downloadVideo(fetchUrl, name, {
            signal: controller.signal,
            onProgress: (share, bytes) => {
              resetTimer();
              active.set(item.name, `${name} · ${share === null ? sizeLabel(bytes) : Math.round(share * 100) + '%'}`);
              updateStatus();
            },
          });
          files.push(file);
        } catch (error) {
          const reason = controller.signal.aborted
            ? (controller.signal.reason?.message || 'download timed out')
            : error instanceof TypeError
              ? `download blocked (${error.message})`
              : error.message;
          // Once Cutline's download limit is reached, the rest would be refused too.
          if (error.limited) { limitMessage = error.message; queue.length = 0; return; }
          failed.push({name: item.name, reason});
        } finally {
          clearTimeout(timer);
          active.delete(item.name);
          completed++;
          updateStatus();
        }
      };
      // Download up to 3 clips concurrently through the Edge relay (~3x faster on 10+ clips).
      const queue = [...remote];
      const workers = Array.from({length: Math.min(3, queue.length)}, async () => {
        while (queue.length) await downloadOne(queue.shift());
      });
      await Promise.all(workers);

      busy = false;
      $('link-load').disabled = false;
      if (files.length) {
        addFiles(files);
        const notes = [];
        if (limitMessage) notes.push(`${remote.length - files.length - failed.length} not downloaded: ${limitMessage.replace(/\.$/, '')}`);
        if (failed.length) notes.push(`Skipped ${failed.length}: ${failed.slice(0, 3).map(f => `${f.name} (${f.reason})`).join('; ')}${failed.length > 3 ? ` +${failed.length - 3} more` : ''}`);
        if (unsupported.length) notes.push(`${unsupported.length} unsupported link(s) skipped`);
        if (notes.length) say('source-status', `${files.length} clip(s) added. ${notes.join(' · ')}.`);
      } else if (limitMessage) {
        throw Error(limitMessage);
      } else {
        const detail = failed.length
          ? failed.slice(0, 3).map(f => `${f.name}: ${f.reason}`).join(' | ')
          : 'No video links found.';
        throw Error(`Could not download from link — ${detail}. Check "Anyone with the link" sharing, or download the folder and choose it from this device.`);
      }
    } catch (error) {
      say('source-status', error instanceof TypeError
        ? 'The download was blocked. Some hosts don’t allow browser downloads; download the files and choose them from this device.'
        : error.message);
    } finally {
      busy = false;
      $('link-load').disabled = false;
      renderClips();
    }
  });

  // ---------- 2. Clip list ----------
  function renderClips() {
    $('clips-panel').hidden = !clips.length;
    const list = $('clip-list');
    list.replaceChildren(...clips.map((clip, i) => el('li', {},
      el('span', {class: 'num'}, i + 1),
      el('span', {class: 'name'}, clip.name, el('span', {class: 'state' + (clip.error ? ' error' : '')}, ' · ', clip.error || clip.note || clip.status)),
      el('span', {class: 'row'},
        el('button', {class: 'button small', type: 'button', 'aria-label': `Move ${clip.name} up`, disabled: i === 0 || busy, onclick: () => move(i, -1)}, '↑'),
        el('button', {class: 'button small', type: 'button', 'aria-label': `Move ${clip.name} down`, disabled: i === clips.length - 1 || busy, onclick: () => move(i, 1)}, '↓')),
      el('button', {class: 'button small', type: 'button', disabled: busy, onclick: () => remove(i)}, 'Remove'))));
    $('analyze').disabled = busy || !clips.length;
  }
  function move(i, step) {
    [clips[i], clips[i + step]] = [clips[i + step], clips[i]];
    if (plan) buildPlan(); renderClips();
  }
  function remove(i) {
    const [gone] = clips.splice(i, 1);
    if (gone.url) URL.revokeObjectURL(gone.url);
    if (plan) buildPlan(); renderClips();
    if (!clips.length) { $('plan-panel').hidden = true; latest = null; }
  }
  $('clear-clips').addEventListener('click', () => {
    if (busy) return;
    for (const clip of clips) if (clip.url) URL.revokeObjectURL(clip.url);
    clips.length = 0; plan = null; overrides = new Map(); latest = null;
    $('plan-panel').hidden = true;
    renderClips();
  });

  // ---------- 3. Analyze on device ----------
  function metadata(clip) {
    clip.url ||= URL.createObjectURL(clip.file);
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      // A browser that can't decode the picture (ProRes, some HEVC) still reports
        // audio metadata with a 0×0 frame, so treat that as "can't play".
        video.onloadedmetadata = () => video.videoWidth > 0 && Number.isFinite(video.duration)
          ? resolve({duration: video.duration, width: video.videoWidth, height: video.videoHeight})
          : reject(Error('This browser can’t show this video.'));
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

  $('analyze').addEventListener('click', async () => {
    if (busy) return;
    const run = new AbortController();
    run.signal.addEventListener('abort', () => { stopWorker(run.signal.reason); releaseDecoder(); }, {once: true});
    activeRun = run;
    $('cancel-analyze').hidden = false;
    busy = true; renderClips();
    try {
      const choice = $('language').value;
      const cloudProvider = $('asr-provider').value;
      const cloudApiKey = $('asr-key').value.trim();
      const useCloud = cloudProvider === 'groq' || cloudProvider === 'sarvam';
      if (useCloud && !cloudApiKey) throw Error(`Enter your ${cloudProvider === 'groq' ? 'Groq' : 'Sarvam'} API key, or switch Speech engine back to On-device.`);
      try { localStorage.setItem(LANG_KEY, choice); } catch {}
      // A clip transcribed in another language than the one chosen now is heard again.
      for (const c of clips) if (c.status === 'done' && choice !== 'auto' && c.hasAudio && c.language !== choice) c.status = 'ready';
      // Once Hindi is heard in one clip, the rest are read as Hindi too: a short
      // clip ("एक बार और") is too little audio to guess its language alone.
      let heardLanguage = choice !== 'auto' ? choice : (clips.some(c => c.language === 'hi') ? 'hi' : 'auto');
      if (!useCloud) warmWorker(heardLanguage);
      const todo = clips.filter(c => c.status !== 'done');
      const audible = [];
      for (const [idx, clip] of todo.entries()) {
        const i = clips.indexOf(clip);
        const step = text => { clip.note = text; renderClips(); say('analyze-status', `Clip ${i + 1} of ${clips.length}: ${text}`); };
        try {
          clip.error = null;
          step('reading video and audio');
          let meta = null, samples = null;
          try { meta = await metadata(clip); } catch { meta = null; }
          if (meta) { try { samples = await audio16k(clip.file); } catch { samples = null; } }
          if (meta) Object.assign(clip, meta);
          // FFmpeg reads what the browser can't: the picture (HEVC, ProRes) or,
          // for phone containers, the audio. A plain MP4 with no sound is just silent.
          if (!meta || (!samples?.length && isFallbackContainer(clip.file))) {
            step(meta ? 'reading audio with the built-in converter' : 'converting this format for the browser (first time loads a ~30 MB converter)');
            const decoded = await decodeWithFFmpeg(clip.file, {needPreview: !meta});
            if (!meta) {
              Object.assign(clip, {duration: decoded.info.duration, width: decoded.info.width, height: decoded.info.height});
              if (clip.url) URL.revokeObjectURL(clip.url);
              clip.url = URL.createObjectURL(decoded.preview);
              clip.converted = true;
            }
            samples = decoded.samples;
          }
          clip.hasAudio = Boolean(samples?.length);
          if (clip.converted) clip.duration = Math.max(clip.duration, samples ? samples.length / 16000 : 0);
          if (clip.hasAudio) {
            const levels = analyzeLevels(samples, 16000);
            clip.envelope = {rate: 20, values: levels.levels.map(l => l.rms)};
            clip.silent = levels.silent;
            audible.push({clip, samples, index: i});
            clip.note = `${fmt(clip.duration)} · ready to transcribe`;
          } else {
            clip.words = [];
            clip.status = 'done';
            clip.note = `${fmt(clip.duration)} · no audio track, kept whole`;
          }
        } catch (error) {
          run.signal.throwIfAborted();
          clip.error = error.message;
          clip.status = 'failed';
        }
        renderClips();
        run.signal.throwIfAborted();
        void idx;
      }

      const finishClip = (item, words, language) => {
        item.clip.words = words;
        item.clip.language = language || '';
        if (item.clip.language === 'hi') heardLanguage = 'hi';
        item.clip.status = 'done';
        item.clip.note = `${fmt(item.clip.duration)} · ${words.length} words${item.clip.language === 'hi' ? ' · Hindi' : ''}${item.clip.converted ? ' · converted for preview' : ''}`;
      };

      const runTranscribe = (id, samples, duration, onProgress, language) => useCloud
        ? transcribeWithCloud({provider: cloudProvider, samples, apiKey: cloudApiKey, language, duration, fetchImpl: timedFetch(run.signal, 180000)})
        : transcribe(id, samples, duration, onProgress, language);

      // When language is 'auto' and multiple clips exist, run the first clip solo
      // so the detected language (e.g. Hindi) propagates before batching the rest.
      let queue = audible;
      if (!useCloud && heardLanguage === 'auto' && queue.length > 1) {
        const first = queue[0];
        queue = queue.slice(1);
        const step = text => { first.clip.note = text; renderClips(); say('analyze-status', `Clip ${first.index + 1} of ${clips.length}: ${text}`); };
        try {
          step('listening (first run downloads the speech model)');
          const result = await runTranscribe(first.clip.id, first.samples, first.clip.duration, p => step(STAGES[p] || 'transcribing'), heardLanguage);
          finishClip(first, result.words, result.language);
        } catch (error) {
          run.signal.throwIfAborted();
          first.clip.error = error.message;
          first.clip.status = 'failed';
        }
        renderClips();
      }

      // Pack short clips into <=29 s Whisper windows separated by silence so
      // multiple short UGC takes share one encoder pass.
      const batches = packClipsIntoBatches(queue.map(q => ({id: q.clip.id, samples: q.samples, duration: q.clip.duration})));
      for (const [bIdx, batch] of batches.entries()) {
        const members = batch.entries.map(e => queue.find(q => q.clip.id === e.id)).filter(Boolean);
        const label = members.length === 1
          ? `Clip ${members[0].index + 1} of ${clips.length}`
          : `Batch ${bIdx + 1}/${batches.length} (${members.length} clips)`;
        const step = text => {
          for (const m of members) m.clip.note = text;
          renderClips();
          say('analyze-status', `${label}: ${text}`);
        };
        try {
          step(useCloud
            ? `transcribing via ${cloudProvider === 'groq' ? 'Groq' : 'Sarvam'}`
            : (members.length === 1 ? 'listening (first run downloads the speech model)' : `listening to ${members.length} clips together`));
          const result = await runTranscribe(`batch-${bIdx}-${members.map(m => m.clip.id).join('_')}`, batch.samples, batch.duration, p => step(STAGES[p] || 'transcribing'), heardLanguage);
          const mapped = unpackBatchWords(result.words, batch);
          for (const m of members) finishClip(m, mapped.get(m.clip.id) || [], result.language);
        } catch (error) {
          run.signal.throwIfAborted();
          for (const m of members) {
            m.clip.error = error.message;
            m.clip.status = 'failed';
          }
        }
        renderClips();
      }
      // Keep the shared FFmpeg instance warm so exporting reuses it without reloading WASM.
      const ready = clips.filter(c => c.status === 'done');
      if (!ready.length) throw Error('No clip could be analysed.');
      overrides = new Map();
      editorCuts = null; editorNote = '';
      buildPlan();
      if ($('editor-on').checked) {
        say('analyze-status', 'Editor pass: reading every line like an editor…');
        const {decisions, reason} = await runEditorPass(plan, {fetchImpl: timedFetch(run.signal, 60000)});
        run.signal.throwIfAborted();
        if (decisions) {
          const flat = editorLines(plan);
          const key = i => `${flat[i].clipId}@${flat[i].line.start.toFixed(3)}`;
          editorCuts = new Map(decisions.map(d => [key(d.i), {...d, keepKey: Number.isInteger(d.keep) ? key(d.keep) : null}]));
          editorNote = `Editor pass removed ${decisions.length} whole line${decisions.length === 1 ? '' : 's'}. No word inside a kept line is cut.`;
          buildPlan();
        } else {
          editorNote = {limit: 'Editor pass skipped: today\'s free AI allowance is used up. Used the built-in rules.',
            'too-many-lines': 'Editor pass skipped: too many lines for one pass. Used the built-in rules.'}[reason]
            || 'Editor pass unavailable just now. Used the built-in rules.';
        }
      }
      onPlan?.({engine: cloudProvider, language: heardLanguage, decidedBy: plan.summary.decidedBy,
        clips: plan.clips.map(c => ({file: clips.find(x => x.id === c.id).file, duration: c.duration, keep: finalKeep(c), cuts: c.cuts}))});
      say('analyze-status', (ready.length === clips.length ? 'Done. Review the cuts below.' : `Done with ${ready.length} of ${clips.length} clips. Failed clips are left out.`) + (editorNote ? ` ${editorNote}` : ''));
    } catch (error) {
      if (run.signal.aborted) for (const c of clips) if (c.status !== 'done' && !c.error) c.note = 'stopped before this clip was read';
      say('analyze-status', error.message);
    } finally {
      activeRun = null;
      $('cancel-analyze').hidden = true;
      busy = false; renderClips();
    }
  });
  $('cancel-analyze').addEventListener('click', () => activeRun?.abort(Error('Stopped. Clips already heard are kept, so you can start again from here.')));

  // ---------- 4. Plan + review ----------
  function buildPlan() {
    const ready = clips.filter(c => c.status === 'done');
    if (!ready.length) { plan = null; $('plan-panel').hidden = true; return; }
    const input = ready.map(c => ({id: c.id, name: c.name, duration: c.duration, words: c.words, envelope: c.envelope, silent: c.silent}));
    plan = planSmartMerge(input, {keepOrder: true});
    if (editorCuts) {
      const flat = editorLines(plan);
      const index = new Map(flat.map((x, i) => [`${x.clipId}@${x.line.start.toFixed(3)}`, i]));
      const editor = [...editorCuts.entries()].filter(([k]) => index.has(k))
        .map(([k, d]) => ({i: index.get(k), kind: d.kind, why: d.why, ...(d.keepKey && index.has(d.keepKey) ? {keep: index.get(d.keepKey)} : {})}))
        .filter(d => !(d.kind === 'repeat' || d.kind === 'flub') || Number.isInteger(d.keep));
      plan = planSmartMerge(input, {keepOrder: true, editor});
    }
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

  const KIND = {repeat: 'repeated lines', 'false-start': 'false starts', 'out-of-place': 'off-script lines', flub: 'fumbled takes', stutter: 'stutters', filler: 'fillers', 'dead-air': 'pauses and dead air'};
  function renderPlan() {
    $('plan-panel').hidden = false;
    const segments = timeline();
    const merged = segments.reduce((s, r) => s + r.end - r.start, 0);
    latest = {active: true,
      clips: plan.summary.clips, rawSeconds: plan.summary.sourceSeconds, mergedSeconds: +merged.toFixed(2),
      cuts: plan.summary.counts, decidedBy: plan.summary.decidedBy,
      perClip: plan.clips.map(c => ({name: c.name, seconds: c.duration, keptSeconds: +finalKeep(c).reduce((s, r) => s + r.end - r.start, 0).toFixed(2),
        lines: c.lines.length, linesCut: c.lines.filter(l => keptShare(l, finalKeep(c)) <= 0.5).length,
        cutReasons: [...new Set(c.lines.filter(l => l.cut).map(l => l.cut.kind))],
        delivery: c.lines.map(l => l.delivery.label)})),
    };
    const stats = [['Clips', plan.summary.clips], ['Raw footage', fmt(plan.summary.sourceSeconds)], ['Merged video', fmt(merged)],
      ...Object.entries(plan.summary.counts).map(([k, n]) => [KIND[k] || k, n])];
    $('summary').replaceChildren(...stats.map(([label, value]) => el('div', {class: 'stat'}, el('b', {}, value), label)));
    $('plan').replaceChildren(...plan.clips.map(clipPlan => {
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
            line.cut ? el('span', {class: 'why'}, (line.cut.by === 'editor' ? 'Editor: ' : '') + line.cut.reason) : null,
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
  const preview = $('preview');
  let playing = null;
  function playSegment(list, index) {
    if (index >= list.length) { playing = null; say('preview-status', 'End of merged preview.'); return; }
    const seg = list[index];
    playing = {list, index};
    const start = () => { preview.currentTime = seg.start; preview.play().catch(() => {}); };
    if (preview.dataset.clip !== seg.clip.id) {
      preview.dataset.clip = seg.clip.id;
      preview.src = seg.clip.url;
      preview.addEventListener('loadedmetadata', start, {once: true});
    } else start();
    say('preview-status', `Part ${index + 1} of ${list.length} · ${seg.clip.name} ${fmt(seg.start)}–${fmt(seg.end)}`);
  }
  preview.addEventListener('timeupdate', () => {
    if (!playing) return;
    const seg = playing.list[playing.index];
    if (preview.currentTime >= seg.end - 0.03) playSegment(playing.list, playing.index + 1);
  });
  preview.addEventListener('pause', () => { if (playing && !preview.ended && preview.currentTime < playing.list[playing.index].end - 0.05) playing = null; });
  $('preview-play').addEventListener('click', () => { if (plan) playSegment(timeline(), 0); });

  // ---------- 6. Export ----------
  $('download-plan').addEventListener('click', () => {
    if (!plan) return;
    const edit = {schema: 'cutline-smart-merge/v1', createdAt: new Date().toISOString(),
      clips: plan.clips.map(c => ({name: c.name, duration: c.duration, keep: finalKeep(c), cuts: c.cuts, lines: c.lines})), takes: plan.takes};
    save(new Blob([JSON.stringify(edit, null, 2)], {type: 'application/json'}), 'cutline-merge-plan.json');
  });
  function save(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = el('a', {href: url, download: name});
    root.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  async function renderMerged(label) {
    let encoder = null;
    const parts = [];
    try {
      say('export-status', 'Loading the video encoder on this device…');
      // Reuse the shared FFmpeg.wasm instance so decoding + export compile WASM once.
      encoder = await getDecoder();
      const used = plan.clips.map(c => ({plan: c, clip: clips.find(x => x.id === c.id), keep: finalKeep(c)})).filter(x => x.keep.length);
      if (!used.length) throw Error('Every part is cut. Keep at least one line.');
      const fast = $('export-quality')?.value === '720';
      const {width, height} = outputSize(used.map(x => x.clip), {shortSide: fast ? 720 : 1080});
      const crf = fast ? 26 : 23;
      const limits = deviceLimits();
      const jobs = planJobs(used, {encoders: encoderCount({...limits, jobs: Infinity})});
      const total = jobs.reduce((sum, job) => sum + job.seconds, 0);
      const done = jobs.map(() => 0); // seconds of finished video per job
      let shown = 0;
      const showProgress = () => {
        shown = Math.max(shown, Math.min(99, Math.round(done.reduce((sum, s) => sum + s, 0) / total * 100)));
        say('export-status', `${label} ${used.length} clip${used.length === 1 ? '' : 's'} (${fast ? '720p fast' : '1080p'})… ${shown}%`);
      };
      const encode = async (ffmpeg, job) => {
        const {clip} = job;
        const ext = (clip.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
        const input = `in${job.index}.${ext}`, output = `part${job.index}.mov`;
        const onProgress = ({time}) => { // microseconds of this part written so far
          if (!(time > 0)) return;
          done[job.index] = Math.min(job.seconds, time / 1e6);
          showProgress();
        };
        ffmpeg.on('progress', onProgress);
        try {
          await ffmpeg.writeFile(input, new Uint8Array(await clip.file.arrayBuffer()));
          const code = await ffmpeg.exec(partArgs({input, output, keep: job.keep, width, height, hasAudio: clip.hasAudio, crf}));
          if (code !== 0) throw Error(`Could not encode ${clip.name}.`);
          const bytes = ffmpeg === encoder ? null : await ffmpeg.readFile(output);
          done[job.index] = job.seconds;
          showProgress();
          return {output, bytes};
        } finally {
          ffmpeg.off('progress', onProgress);
          await ffmpeg.deleteFile(input).catch(() => {});
          if (ffmpeg !== encoder) await ffmpeg.deleteFile(output).catch(() => {});
        }
      };
      parts.push(...jobs.map(job => `part${job.index}.mov`));
      showProgress();
      const encoded = await runJobs(jobs, {first: encoder, encode, count: encoderCount({...limits, jobs: jobs.length}),
        openEncoder: openFFmpeg, closeEncoder: ffmpeg => ffmpeg.terminate()});
      for (const {output, bytes} of encoded) if (bytes) await encoder.writeFile(output, bytes);
      say('export-status', 'Joining the parts…');
      await encoder.writeFile('parts.txt', new TextEncoder().encode(concatList(parts)));
      const code = await encoder.exec(joinArgs({list: 'parts.txt', output: 'merged.mp4'}));
      if (code !== 0) throw Error('Could not join the parts.');
      const merged = new File([await encoder.readFile('merged.mp4')], 'cutline-merged.mp4', {type: 'video/mp4'});
      const raw = plan.clips.reduce((sum, c) => sum + c.duration, 0);
      const kept = used.reduce((sum, x) => sum + x.keep.reduce((s, r) => s + r.end - r.start, 0), 0);
      countFinished('merge', {files: used.map(x => x.clip.file), secondsTrimmed: raw - kept > 0.05 ? raw - kept : 0});
      return merged;
    } finally {
      if (encoder) {
        for (const f of [...parts, 'parts.txt', 'merged.mp4']) {
          try { await encoder.deleteFile(f); } catch {}
        }
      }
    }
  }

  async function exportWith(label, deliver) {
    if (!plan || busy) return;
    busy = true;
    for (const b of ['export', 'use-in-studio']) if ($(b)) $(b).disabled = true;
    try {
      await deliver(await renderMerged(label));
    } catch (error) {
      say('export-status', 'Export failed: ' + error.message);
    } finally {
      busy = false;
      for (const b of ['export', 'use-in-studio']) if ($(b)) $(b).disabled = false;
    }
  }
  $('export').addEventListener('click', () => exportWith('Encoding', async file => {
    save(file, 'cutline-merged.mp4');
    say('export-status', 'Merged MP4 exported. Watch it once before you post it.');
  }));
  $('use-in-studio')?.addEventListener('click', () => exportWith('Building the merged video', async file => {
    say('export-status', 'Merged video opened in the studio below.');
    onUse(file);
  }));

  renderClips();
  return {addFiles};
}
