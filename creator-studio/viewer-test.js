import {validateWatchEvent} from './viewer-tests-core.js';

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

function readLocalStore() {
  try { return JSON.parse(localStorage.getItem('cutline-viewer-tests-local-v1') || '{}'); }
  catch { return {}; }
}

function writeLocalStore(data) {
  localStorage.setItem('cutline-viewer-tests-local-v1', JSON.stringify(data));
}

video?.addEventListener('timeupdate', () => {
  if (video.currentTime > maxWatched) maxWatched = video.currentTime;
  if (Number.isFinite(video.duration) && video.duration > 0 && video.currentTime >= video.duration * 0.92) {
    completed = true;
  }
  const held = maxWatched >= 3;
  watchSummary.textContent = `Watched ${maxWatched.toFixed(1)}s · ${held ? 'Held past 3s' : 'Play at least 3s to measure opening hold'}${completed ? ' · Completed' : ''}`;
});

video?.addEventListener('ended', () => {
  completed = true;
  if (Number.isFinite(video.duration)) maxWatched = Math.max(maxWatched, video.duration);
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
    wrapEl.hidden = false;
    form.hidden = false;
    if (invite.localClipUrl) video.src = invite.localClipUrl;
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
