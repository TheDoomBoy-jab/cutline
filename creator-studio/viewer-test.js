import {validateWatchEvent} from './viewer-tests-core.js';
import {loadLocalViewerClips} from './viewer-clips-store.js';
import {retainedSegments, editedTimeFromSource} from './cut-plan.js';

const params = new URLSearchParams(location.search);
const token = params.get('token')?.trim() || '';
const localTestId = params.get('local')?.trim() || '';
const titleEl = document.getElementById('vt-title');
const statusEl = document.getElementById('vt-status');
const wrapEl = document.getElementById('vt-video-wrap');
const video = document.getElementById('vt-video');
const form = document.getElementById('vt-form');
const watchSummary = document.getElementById('vt-watch-summary');
const questionLabel = document.getElementById('vt-question-label');
const doneEl = document.getElementById('vt-done');

let maxWatched = 0;
let completed = false;
let localSegments = null;
let localSpeed = 1;
let localObjectUrl = null;

function readLocalStore() {
  try { return JSON.parse(localStorage.getItem('cutline-viewer-tests-local-v1') || '{}'); }
  catch { return {}; }
}

function writeLocalStore(data) {
  localStorage.setItem('cutline-viewer-tests-local-v1', JSON.stringify(data));
}

video?.addEventListener('timeupdate', () => {
  if (localSegments?.length) {
    const t = video.currentTime || 0;
    const seg = localSegments.find(s => t >= s.start - 0.05 && t < s.end - 0.04);
    if (!seg) {
      const next = localSegments.find(s => s.start > t);
      if (next) {
        video.currentTime = next.start;
      } else {
        completed = true;
        video.pause();
      }
    }
    const elapsed = editedTimeFromSource(video.currentTime || 0, localSegments, localSpeed);
    const totalEdited = localSegments.reduce((s, x) => s + (x.end - x.start), 0) / localSpeed;
    if (elapsed > maxWatched) maxWatched = elapsed;
    if (totalEdited > 0 && elapsed >= totalEdited * 0.92) completed = true;
  } else {
    if (video.currentTime > maxWatched) maxWatched = video.currentTime;
    if (Number.isFinite(video.duration) && video.duration > 0 && video.currentTime >= video.duration * 0.92) {
      completed = true;
    }
  }
  const held = maxWatched >= 3;
  watchSummary.textContent = `Watched ${maxWatched.toFixed(1)}s · ${held ? 'Held past 3s' : 'Play at least 3s to measure opening hold'}${completed ? ' · Completed' : ''}`;
});

video?.addEventListener('ended', () => {
  completed = true;
  if (localSegments?.length) {
    const totalEdited = localSegments.reduce((s, x) => s + (x.end - x.start), 0) / localSpeed;
    maxWatched = Math.max(maxWatched, totalEdited);
  } else if (Number.isFinite(video.duration)) {
    maxWatched = Math.max(maxWatched, video.duration);
  }
});

async function init() {
  if (!token) {
    titleEl.textContent = 'Invalid invite link';
    statusEl.textContent = 'Missing invite token in the link.';
    return;
  }
  if (localTestId) {
    const store = readLocalStore();
    const test = store[localTestId];
    const invite = test?.invites?.find(i => i.token === token);
    if (!test || test.revoked || !invite) {
      titleEl.textContent = 'Invite unavailable';
      statusEl.textContent = 'This local viewer test was closed or not found.';
      return;
    }
    if (invite.used) {
      titleEl.textContent = test.title || 'Already submitted';
      statusEl.textContent = 'Feedback was already submitted for this invite token.';
      return;
    }
    titleEl.textContent = `${test.title} (${invite.variant === 'B' ? 'Clip B' : 'Clip A'})`;
    if (test.question) questionLabel.textContent = test.question;
    statusEl.textContent = 'Local blind preview mode (device storage only). Watch at least 3 seconds, then share your reaction.';
    if (invite.localClipUrl) {
      video.src = invite.localClipUrl;
    } else {
      const clipData = await loadLocalViewerClips(localTestId).catch(() => null);
      const spec = invite.variant === 'B' ? clipData?.variantB : clipData?.variantA;
      if (clipData?.blob) {
        localObjectUrl = URL.createObjectURL(clipData.blob);
        video.src = localObjectUrl;
        const speed = Number(spec?.speed || 1);
        localSpeed = Number.isFinite(speed) && speed >= 0.5 && speed <= 2 ? speed : 1;
        video.playbackRate = localSpeed;
        const dur = Number(clipData.duration) || 0;
        if (dur > 0 && Array.isArray(spec?.cuts)) {
          localSegments = retainedSegments(dur, spec.cuts);
          video.addEventListener('loadedmetadata', () => {
            if (localSegments?.length && video.currentTime < localSegments[0].start) {
              video.currentTime = localSegments[0].start;
            }
          }, {once: true});
        }
      } else {
        statusEl.textContent = 'Local test clip expired in browser storage. Recreate the local test from the editor.';
      }
    }
    wrapEl.hidden = false;
    form.hidden = false;
    return;
  }

  try {
    const res = await fetch(`/api/viewer-tests?token=${encodeURIComponent(token)}`, {cache: 'no-store'});
    const data = await res.json();
    if (!res.ok) throw Error(data.error || 'Invite unavailable.');
    titleEl.textContent = `${data.title} (${data.variantLabel})`;
    if (data.question) questionLabel.textContent = data.question;
    statusEl.textContent = 'Private invite verified. Watch the clip and submit your one-time reaction below.';
    if (data.clipUrl) video.src = data.clipUrl;
    wrapEl.hidden = false;
    form.hidden = false;
  } catch (err) {
    titleEl.textContent = 'Invite unavailable';
    statusEl.textContent = err?.message || 'Could not open this viewer invite.';
  }
}

form?.addEventListener('submit', async e => {
  e.preventDefault();
  const submitBtn = document.getElementById('vt-submit');
  submitBtn.disabled = true;
  try {
    const payload = validateWatchEvent({
      token,
      watchedSeconds: maxWatched,
      held3s: maxWatched >= 3,
      completed,
      understood: document.getElementById('vt-understood').value,
      clarityNote: document.getElementById('vt-note').value,
    });
    if (localTestId) {
      const store = readLocalStore();
      const test = store[localTestId];
      const invite = test?.invites?.find(i => i.token === token);
      if (!test || !invite || invite.used) throw Error('This invite link has already been used.');
      invite.used = true;
      invite.watchedSeconds = payload.watchedSeconds;
      invite.held3s = payload.held3s;
      invite.completed = payload.completed;
      invite.understood = payload.understood;
      invite.clarityNote = payload.clarityNote;
      invite.submittedAt = new Date().toISOString();
      writeLocalStore(store);
    } else {
      const res = await fetch('/api/viewer-tests', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({subAction: 'submitVote', ...payload}),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error || 'Could not submit feedback.');
    }
    form.hidden = true;
    doneEl.hidden = false;
    doneEl.textContent = 'Thank you — your one-time feedback was recorded cleanly.';
  } catch (err) {
    statusEl.textContent = err?.message || 'Could not submit feedback.';
    submitBtn.disabled = false;
  }
});

init();
