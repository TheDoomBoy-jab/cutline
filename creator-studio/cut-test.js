// Cut test: a person marks cuts first, then the real Cutline tools cut the same
// videos and cut-score.js compares them. Everything runs on this device, except
// the merger's optional editor pass, which works as it does in the studio.
import {reviewAudio, analyzeFrames} from './analyzer.js';
import {suggestAllCuts, applyCutSuggestions} from './cut-plan.js';
import {mountSmartMerge} from './smart-merge.js';
import {naturalCompare} from './take-plan.js';
import {FORMAT, VERSION, tidyRanges, outside, scoreClip, pool} from './cut-score.js';

const $ = id => document.getElementById(id);
const DRAFT = 'cutline-cut-test:';
const MIN_CUT = 0.1;
const video = $('video');
const clips = []; // {id, file, url, label, name, duration, human, cutline}
let tool = 'trim', current = 0, openAt = null, skipping = false, result = null, merger = null;

const fmt = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const round = s => Math.round(s * 100) / 100;
const percent = v => v === null ? 'n/a' : `${Math.round(v * 100)}%`;

// The same video gets the same id on any device, without storing its name.
async function clipId(file) {
  const head = new Uint8Array(await file.slice(0, 4e6).arrayBuffer());
  const data = new Uint8Array(head.length + 8);
  data.set(head);
  new DataView(data.buffer).setFloat64(head.length, file.size);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash).slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function readDuration(url) {
  return new Promise((resolve, reject) => {
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.muted = true;
    const timer = setTimeout(() => reject(Error('it took too long to open')), 20000);
    probe.onloadedmetadata = () => { clearTimeout(timer); probe.videoWidth > 0 && Number.isFinite(probe.duration) && probe.duration > 0 ? resolve(probe.duration) : reject(Error('this browser can’t show it')); };
    probe.onerror = () => { clearTimeout(timer); reject(Error('this browser can’t open it')); };
    probe.src = url;
  });
}

function loadDraft(clip) {
  try { return tidyRanges(JSON.parse(localStorage.getItem(DRAFT + clip.id)) || [], clip.duration); } catch { return []; }
}
function saveDraft(clip) {
  try { localStorage.setItem(DRAFT + clip.id, JSON.stringify(clip.human)); } catch {}
}

$('files').addEventListener('change', async event => {
  const files = [...event.target.files].sort((a, b) => naturalCompare(a.name, b.name));
  event.target.value = '';
  if (!files.length) return;
  if (!$('marker').value.trim()) { $('setup-status').textContent = 'Add your initials or a nickname first, then choose the videos.'; $('marker').focus(); return; }
  tool = document.querySelector('[name=tool]:checked').value;
  $('files').disabled = true;
  const failed = [];
  for (const [i, file] of files.entries()) {
    $('setup-status').textContent = `Opening video ${i + 1} of ${files.length}…`;
    // A blob: address made by the browser, never file text. encodeURI leaves it unchanged
    // and shows code scanning that no markup can reach video.src.
    const url = encodeURI(URL.createObjectURL(file));
    try {
      const duration = await readDuration(url), id = await clipId(file);
      if (clips.some(c => c.id === id)) { URL.revokeObjectURL(url); continue; }
      const clip = {id, file, url, name: file.name, duration};
      clip.human = loadDraft(clip);
      clips.push(clip);
    } catch (error) { URL.revokeObjectURL(url); failed.push(`${file.name}: ${error.message}`); }
  }
  $('files').disabled = false;
  if (failed.length) {
    for (const c of clips.splice(0)) URL.revokeObjectURL(c.url);
    $('setup-status').textContent = `Could not open ${failed.join('; ')}. Try Safari for iPhone videos, or save them as MP4 (H.264), then choose all the videos again.`;
    return;
  }
  clips.forEach((c, i) => { c.label = `Video ${i + 1}`; });
  $('setup').hidden = true;
  $('mark').hidden = false;
  open(0);
});

// ---------- Marking ----------
function open(index) {
  stopSkipping();
  current = index; openAt = null;
  const clip = clips[index], noun = tool === 'merge' ? 'take' : 'video';
  video.src = clip.url;
  $('clip-title').textContent = clip.name;
  $('clip-count').textContent = `${index + 1} of ${clips.length}`;
  $('mark-all').hidden = tool !== 'merge';
  $('previous').hidden = index === 0;
  $('previous').textContent = `Previous ${noun}`;
  $('next').textContent = index === clips.length - 1 ? 'Lock my cuts and run Cutline' : `Next ${noun}`;
  $('mark-status').textContent = '';
  renderMarks();
}

function setMarks(ranges, message = '') {
  const clip = clips[current];
  clip.human = tidyRanges(ranges, clip.duration).map(r => ({start: round(r.start), end: Math.min(clip.duration, round(r.end))})).filter(r => r.end - r.start >= MIN_CUT - 1e-6);
  saveDraft(clip);
  $('mark-status').textContent = message;
  renderMarks();
}

function bar(range, duration, open = false) {
  const node = document.createElement('div');
  node.className = 'ct-mark' + (open ? ' open' : '');
  node.style.left = `${range.start / duration * 100}%`;
  node.style.width = `${(range.end - range.start) / duration * 100}%`;
  return node;
}

function renderTimeline() {
  const clip = clips[current];
  if (!clip) return;
  const now = Math.min(video.currentTime || 0, clip.duration);
  const bars = clip.human.map(r => bar(r, clip.duration));
  if (openAt !== null && now > openAt) bars.push(bar({start: openAt, end: now}, clip.duration, true));
  $('timeline-marks').replaceChildren(...bars);
  $('playhead').style.left = `${now / clip.duration * 100}%`;
}

function renderMarks() {
  const clip = clips[current];
  $('mark-end').disabled = openAt === null;
  $('play-marked').disabled = !clip.human.length;
  $('marks').replaceChildren(...clip.human.map((range, i) => {
    const item = document.createElement('li');
    const field = (key, label) => {
      const input = Object.assign(document.createElement('input'), {type: 'number', step: '0.1', min: '0', max: String(clip.duration), value: String(range[key])});
      input.setAttribute('aria-label', `Cut ${i + 1} ${label}, in seconds`);
      input.addEventListener('change', () => {
        const next = {...range, [key]: Number(input.value)};
        if (input.value === '' || !(next.end - next.start >= MIN_CUT)) { $('mark-status').textContent = 'A cut has to end after it starts.'; input.value = String(range[key]); return; }
        setMarks(clip.human.map((r, j) => j === i ? next : r));
      });
      return input;
    };
    const button = (text, action) => {
      const b = Object.assign(document.createElement('button'), {type: 'button', className: 'button small', textContent: text});
      b.setAttribute('aria-label', `${text} cut ${i + 1}`);
      b.addEventListener('click', action);
      return b;
    };
    item.append('Cut from ', field('start', 'start'), ' to ', field('end', 'end'), ' s',
      button('Go to', () => { stopSkipping(); video.currentTime = range.start; }),
      button('Remove', () => setMarks(clip.human.filter((_, j) => j !== i), 'Cut removed.')));
    return item;
  }));
  renderTimeline();
}

$('mark-start').addEventListener('click', () => {
  stopSkipping();
  openAt = round(video.currentTime);
  $('mark-status').textContent = `Cut starts at ${fmt(openAt)}. Play to where it should end, then press “Cut ends here”.`;
  renderMarks();
});
$('mark-end').addEventListener('click', () => {
  if (openAt === null) return;
  const [start, end] = [openAt, video.currentTime].sort((a, b) => a - b);
  if (end - start < MIN_CUT) { $('mark-status').textContent = 'Move the video to where the cut should end first.'; return; }
  openAt = null;
  setMarks([...clips[current].human, {start, end}], `Cut ${fmt(start)} to ${fmt(end)} added.`);
});
$('mark-all').addEventListener('click', () => { openAt = null; setMarks([{start: 0, end: clips[current].duration}], 'This whole clip will be cut.'); });

function stopSkipping() { skipping = false; }
$('play-marked').addEventListener('click', () => {
  skipping = true;
  video.currentTime = 0;
  video.play().catch(() => { $('mark-status').textContent = 'Press play on the video.'; });
});
function follow() {
  if (!$('mark').hidden) {
    if (skipping && !video.paused) {
      const cut = clips[current].human.find(r => video.currentTime >= r.start - 0.02 && video.currentTime < r.end - 0.02);
      if (cut && cut.end >= clips[current].duration - 0.05) { video.pause(); stopSkipping(); } else if (cut) video.currentTime = cut.end;
    }
    renderTimeline();
  }
  requestAnimationFrame(follow);
}
requestAnimationFrame(follow);
video.addEventListener('ended', stopSkipping);

function seekTo(event) {
  const box = $('timeline').getBoundingClientRect();
  stopSkipping();
  video.currentTime = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)) * clips[current].duration;
}
$('timeline').addEventListener('pointerdown', event => { $('timeline').setPointerCapture(event.pointerId); seekTo(event); });
$('timeline').addEventListener('pointermove', event => { if (event.buttons) seekTo(event); });

document.addEventListener('keydown', event => {
  if ($('mark').hidden || event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input, button, video, a')) return;
  const step = {ArrowLeft: -0.1, ArrowRight: 0.1}[event.key];
  if (step) { stopSkipping(); video.currentTime = Math.max(0, Math.min(clips[current].duration, video.currentTime + step)); }
  else if (event.key === ' ') video.paused ? video.play().catch(() => {}) : video.pause();
  else if (event.key.toLowerCase() === 'i') $('mark-start').click();
  else if (event.key.toLowerCase() === 'o') $('mark-end').click();
  else return;
  event.preventDefault();
});

$('previous').addEventListener('click', () => open(current - 1));
$('next').addEventListener('click', () => {
  if (openAt !== null) { $('mark-status').textContent = 'You started a cut but did not end it. Press “Cut ends here” first.'; return; }
  if (current < clips.length - 1) return open(current + 1);
  if (!confirmLock()) return;
  video.pause();
  video.removeAttribute('src');
  $('mark').hidden = true;
  $('run').hidden = false;
  run();
});

// Locking can't be undone, so the last button asks for a second press.
let armed = false;
function confirmLock() {
  if (armed) return true;
  const marked = clips.reduce((n, c) => n + c.human.length, 0);
  armed = true;
  $('mark-status').textContent = `You marked ${marked} cut${marked === 1 ? '' : 's'} in ${clips.length} video${clips.length === 1 ? '' : 's'}. You can't change them after this. Press again to lock them.`;
  setTimeout(() => { armed = false; }, 15000);
  return false;
}

// ---------- Cutline's turn ----------
// The studio's own path: analyse, suggest with the default settings, then "Apply all".
async function trim(clip, onProgress) {
  const probe = document.createElement('video');
  probe.muted = true; probe.playsInline = true; probe.preload = 'auto';
  await new Promise((resolve, reject) => { probe.onloadeddata = resolve; probe.onerror = () => reject(Error('could not be read')); probe.src = clip.url; });
  const {audio, audioStatus} = await reviewAudio(clip.file);
  const frames = await analyzeFrames(probe, clip.duration, onProgress);
  probe.removeAttribute('src'); probe.load();
  const cuts = suggestAllCuts({silent: audio?.silent || [], frames, duration: clip.duration});
  applyCutSuggestions(cuts, clip.duration);
  clip.audioStatus = audioStatus;
  return cuts.filter(c => c.enabled).map(c => ({start: c.start, end: c.end, kind: c.reason}));
}

async function run() {
  $('run-again').hidden = true;
  if (tool === 'merge') return runMerger();
  try {
    for (const [i, clip] of clips.entries()) {
      if (clip.cutline) continue;
      const say = p => { $('run-status').textContent = `Cutline is on video ${i + 1} of ${clips.length}: ${p}%`; };
      say(0);
      try { clip.cutline = await trim(clip, say); } catch (error) { throw Error(`${clip.name}: ${error.message}`); }
    }
    finish({minimum: 1, padding: 0.15, maxFraction: 0.35});
  } catch (error) {
    $('run-status').textContent = `Stopped at ${error.message}. Your cuts are safe.`;
    $('run-again').hidden = false;
  }
}
$('run-again').addEventListener('click', run);

function runMerger() {
  $('run-note').textContent = 'Your cuts are now locked. Below is Cutline’s clip merger with your takes loaded. Pick the spoken language if you know it, then press “Find the best takes”. The first run downloads a speech model.';
  $('merger').hidden = false;
  if (merger) return;
  merger = mountSmartMerge($('merger'), {onPlan(plan) {
    for (const clip of clips) {
      const found = plan.clips.find(c => c.file === clip.file);
      // Cutline's own list of reasons can hold spoken words, so only the kind is kept.
      clip.cutline = found && outside(found.keep, found.duration).map(range => ({...range, kind: kindOf(range, found.cuts)}));
    }
    const unread = clips.filter(c => !c.cutline);
    if (unread.length) { $('run-status').textContent = `Cutline could not read ${unread.map(c => c.name).join(', ')}. Press “Find the best takes” to try again.`; return; }
    $('merger').hidden = true;
    finish({engine: plan.engine, language: plan.language, decidedBy: plan.decidedBy});
  }});
  merger.addFiles(clips.map(c => c.file));
}
function kindOf(range, cuts) {
  const inside = c => Math.min(c.end, range.end) - Math.max(c.start, range.start);
  return [...new Set(cuts.filter(c => inside(c) > 0.05).sort((a, b) => inside(b) - inside(a)).map(c => c.kind))].join(' + ') || 'dead-air';
}

// ---------- Result ----------
function finish(settings) {
  const exact = r => ({...r, start: +r.start.toFixed(3), end: +r.end.toFixed(3)});
  result = {format: FORMAT, version: VERSION, tool, marker: $('marker').value.trim(), independent: $('independent').checked,
    createdAt: new Date().toISOString(), settings,
    clips: clips.map(({id, label, duration, human, cutline, audioStatus}) => ({id, label, duration: +duration.toFixed(3),
      ...(audioStatus ? {audioStatus} : {}), human: human.map(exact), cutline: tidyRanges(cutline, duration).map(exact)}))};
  const scores = result.clips.map(c => scoreClip(c));
  const all = pool(scores);
  $('run').hidden = true;
  $('result').hidden = false;
  const stat = (label, value) => { const box = document.createElement('div'), b = document.createElement('b'); box.className = 'stat'; b.textContent = value; box.append(b, label); return box; };
  $('scores').replaceChildren(
    stat('of the time you cut, Cutline cut too', percent(all.recall)),
    stat('of the time Cutline cut, you cut too', percent(all.precision)),
    stat('of your cuts found', `${all.cuts.found} of ${all.cuts.human}`));
  $('result-note').textContent = (result.independent ? '' : 'Saved as practice, because the box about not having seen Cutline’s cuts was not ticked. ')
    + `Time within a quarter of a second of the edges you marked is not scored.`;
  const list = scores.flatMap((s, i) => [...s.wrong.map(r => ({...r, i, text: 'Cutline cut this and you kept it'})), ...s.missed.map(r => ({...r, i, text: 'you cut this and Cutline kept it'}))]);
  $('mistakes').replaceChildren(...(list.length ? list.map(m => Object.assign(document.createElement('li'), {textContent: `${clips[m.i].name}, ${fmt(m.start)} to ${fmt(m.end)}: ${m.text}.`}))
    : [Object.assign(document.createElement('li'), {textContent: 'No cut was missed or wrong.'})]));
  $('result').scrollIntoView({block: 'start'});
}
$('download').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], {type: 'application/json'}));
  link.download = `cut-test-${tool}-${result.marker.replace(/[^\p{L}\p{N}]+/gu, '-') || 'marker'}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
});
