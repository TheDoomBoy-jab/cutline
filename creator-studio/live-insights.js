import {listPublishedReels, savePublishedReel} from './published-reels.js';

const form = document.querySelector('#live-insights-form');
const {mediaId, publishedDate, apiKey} = form.elements;
const status = document.querySelector('#live-insights-status');
const result = document.querySelector('#live-insights-result');
const title = document.querySelector('#live-insights-title');
const link = document.querySelector('#live-insights-link');
const stop = document.querySelector('#live-insights-stop');
const refreshButton = document.querySelector('#live-insights-refresh');
const fields = Object.fromEntries(
  [...result.querySelectorAll('[data-metric]')].map(node => [node.dataset.metric, node])
);
const params = new URLSearchParams(location.search);
mediaId.value = params.get('reel') ?? '';
publishedDate.value = params.get('published') ?? '';

let selection;
let timer;
let pending;
let sessionKey;
let saved = [];
const refreshInterval = 60_000;
const library = document.querySelector('#saved-published-reels');

function renderReport(data) {
  title.textContent = data.caption || 'Selected Reel';
  link.hidden = !data.permalink;
  link.href = data.permalink || '#';
  for (const [field, node] of Object.entries(fields)) {
    node.textContent = data.metrics[field]?.toLocaleString() ?? '—';
  }
  result.hidden = false;
}

async function loadLibrary(selected = library.value) {
  saved = await listPublishedReels();
  library.replaceChildren(new Option('Choose a Reel', ''));
  for (const reel of saved.sort((a,b) => b.publishedDate.localeCompare(a.publishedDate))) {
    library.add(new Option((reel.caption || 'Reel ' + reel.mediaId) + ' · ' + reel.publishedDate, reel.mediaId));
  }
  if (selected) library.value = selected;
}

async function remember(reel) {
  await savePublishedReel(reel);
  await loadLibrary(selection?.mediaId ?? reel.mediaId);
}
loadLibrary().then(() => {
  const last = saved.find(reel => reel.mediaId === mediaId.value) || (!mediaId.value && saved[0]);
  if (last) {
    library.value = last.mediaId;
    showSavedReel();
  }
}).catch(() => { status.textContent = 'This browser could not open the saved Reel library.'; });

function pause() {
  clearTimeout(timer);
  pending?.abort();
}

async function refresh() {
  if (!selection || document.hidden || pending && !pending.signal.aborted) return;
  const active = selection;
  const controller = new AbortController();
  pending = controller;
  try {
    const response = await fetch('/api/instagram/live-insights', {
      method:'POST',
      headers:{'Content-Type':'application/json', Authorization:'Bearer ' + active.key},
      body:JSON.stringify({mediaId:active.mediaId, publishedDate:active.publishedDate}),
      signal:controller.signal,
    });
    const data = await response.json();
    if (selection !== active || controller.signal.aborted) return;
    if (!response.ok) {
      if ([400, 401, 403].includes(response.status)) {
        selection = undefined;
        stop.hidden = true;
        refreshButton.disabled = true;
      }
      throw Error(data.error);
    }
    if (data.status === 'ready') {
      renderReport(data);
      status.textContent = 'Fetched at ' + new Date(data.fetchedAt).toLocaleTimeString() + ' · Refreshes every minute while this tab is visible.';
      await remember({mediaId:active.mediaId, publishedDate:active.publishedDate, ...data})
        .catch(() => { if (selection === active) status.textContent += ' Could not save this snapshot.'; });
    } else {
      status.textContent = data.status === 'pending' ? 'Windsor is preparing the report. Checking again in a minute.'
        : 'Windsor has no data for this Reel and date yet. Checking again in a minute.';
    }
  } catch (error) {
    if (!controller.signal.aborted) status.textContent = error.message || 'Could not load insights.';
  } finally {
    if (pending === controller) {
      pending = undefined;
      if (selection === active && !document.hidden) timer = setTimeout(refresh, refreshInterval);
    }
  }
}

function track(reel, key) {
  pause();
  selection = {...reel, key};
  result.hidden = true;
  stop.hidden = false;
  refreshButton.disabled = false;
  status.textContent = 'Fetching insights…';
  refresh();
}

function rememberKey(key) {
  sessionKey = key;
  apiKey.value = '';
  apiKey.required = false;
  apiKey.placeholder = 'Using key for this tab';
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const key = apiKey.value.trim() || sessionKey;
  if (!key) return;
  rememberKey(key);
  track({mediaId:mediaId.value.trim(), publishedDate:publishedDate.value}, key);
});
function showSavedReel() {
  const reel = saved.find(item => item.mediaId === library.value);
  if (!reel) return;
  mediaId.value = reel.mediaId;
  publishedDate.value = reel.publishedDate;
  if (sessionKey) track(reel, sessionKey);
  else {
    refreshButton.disabled = true;
    status.textContent = 'Enter your Windsor key to resume live tracking.';
    result.hidden = !reel.metrics;
    if (reel.metrics) {
      renderReport(reel);
      status.textContent += ' Saved snapshot from ' + new Date(reel.fetchedAt).toLocaleString() + '.';
    }
  }
}
library.addEventListener('change', showSavedReel);
stop.addEventListener('click', () => {
  selection = undefined;
  pause();
  stop.hidden = true;
  refreshButton.disabled = true;
  status.textContent = 'Refresh stopped.';
});
refreshButton.addEventListener('click', () => {
  if (!selection) return;
  clearTimeout(timer);
  refresh();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else refresh();
});
const publish = document.querySelector('#windsor-publish-form');
const publishStatus = document.querySelector('#windsor-publish-status');
let latestExport;
try {
  const settings = JSON.parse(localStorage.getItem('cutline-windsor-publish') || '{}');
  for (const field of ['account', 'cloud', 'preset']) publish.elements[field].value = settings[field] || '';
} catch {}

document.addEventListener('cutline-publish-export', ({detail}) => {
  latestExport = detail;
  publish.elements.useExport.disabled = false;
});
publish.elements.useExport.addEventListener('change', () => {
  if (publish.elements.useExport.checked && !publish.elements.caption.value) {
    publish.elements.caption.value = latestExport?.caption ?? '';
  }
});

publish.addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.submitter;
  if (!button || button.disabled) return;
  const {account, videoUrl, videoFile, useExport, cloud, preset, caption, shareToFeed} = publish.elements;
  const file = useExport.checked ? latestExport?.file : videoFile.files[0];
  const key = apiKey.value.trim() || sessionKey;
  if (!key || key.length < 8) {
    publishStatus.textContent = 'Enter your Windsor API key above.';
    apiKey.focus();
    return;
  }
  let url = videoUrl.value.trim();
  if (Boolean(url) === Boolean(file)) {
    publishStatus.textContent = 'Choose either an MP4 file or a public video URL.';
    return;
  }
  if (file && (!/\.mp4$/i.test(file.name) || file.size > 100_000_000 || !cloud.value || !preset.value)) {
    publishStatus.textContent = 'Choose an MP4 up to 100 MB and provide the Cloudinary cloud name and preset.';
    return;
  }
  if (url && !url.startsWith('https://')) {
    publishStatus.textContent = 'Use a public HTTPS video URL.';
    return;
  }
  const draft = {confirmed:true, account:account.value, caption:caption.value, shareToFeed:shareToFeed.checked};
  if (!confirm('Publish one Reel to Instagram account ' + draft.account +
      '\nVideo: ' + (file?.name || url) +
      '\nCaption: ' + (draft.caption || '(empty)') +
      '\nShare to main feed: ' + (draft.shareToFeed ? 'Yes' : 'No') +
      (file ? '\nCloudinary will host the MP4 at a public URL.' : ''))) return;
  button.disabled = true;
  rememberKey(key);
  try {
    localStorage.setItem('cutline-windsor-publish', JSON.stringify({
      account:account.value, cloud:cloud.value, preset:preset.value,
    }));
  } catch {}
  try {
    if (file) {
      publishStatus.textContent = 'Uploading MP4 to Cloudinary…';
      const upload = new FormData();
      upload.set('file', file);
      upload.set('upload_preset', preset.value);
      const response = await fetch('https://api.cloudinary.com/v1_1/' + encodeURIComponent(cloud.value) + '/video/upload',
        {method:'POST', body:upload, signal:AbortSignal.timeout(120000)});
      const data = await response.json();
      if (!response.ok || data.format !== 'mp4' || !data.secure_url?.startsWith('https://')) throw Error('Could not host the MP4. Check the Cloudinary preset and try again.');
      url = data.secure_url;
      videoFile.value = '';
      useExport.checked = false;
      videoUrl.value = url;
    }
    publishStatus.textContent = 'Waiting for Instagram to confirm the Reel…';
    const response = await fetch('/api/instagram/windsor-publish', {
      method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + key},
      body:JSON.stringify({...draft, videoUrl:url}),
    });
    const reel = await response.json();
    if (!response.ok) throw Error(reel.error || 'Check Instagram before submitting again.');
    mediaId.value = reel.mediaId;
    publishedDate.value = reel.publishedDate;
    selection = undefined;
    pause();
    let savedMessage = '';
    await remember(reel).catch(() => { savedMessage = ' This browser could not save the Reel.'; });
    publishStatus.textContent = 'Published Reel ' + reel.mediaId + '. Tracking insights below.' + savedMessage;
    videoUrl.value = '';
    caption.value = '';
    shareToFeed.checked = false;
    track(reel, key);
  } catch (error) {
    publishStatus.textContent = error.message + ' Check Instagram before retrying a submission.';
  } finally {
    button.disabled = false;
  }
});
