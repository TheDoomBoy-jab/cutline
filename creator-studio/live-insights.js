import {listPublishedReels, savePublishedReel, clearPublishedReels} from './published-reels.js';
import {vault, startVault, showSignInError} from './reel-vault.js';
import {bindBenchmark, renderDashboard, resetDashboard} from './reel-dashboard.js';
import {accumulateHistory} from './reel-metrics.js';
import {readAccountKeys, writeAccountKeys} from './account-cache.js';

bindBenchmark(() => {
  if (!vault) throw Error('Sign in to find public Reels.');
  return vault.auth();
});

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
  const permalink = /^https:\/\/(www\.)?instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(data.permalink) ? data.permalink : '';
  link.hidden = !permalink;
  link.href = permalink || '#';
  for (const [field, node] of Object.entries(fields)) {
    node.textContent = data.metrics[field]?.toLocaleString() ?? '—';
  }
  const history = saved.find(reel => reel.mediaId === data.mediaId)?.history;
  renderDashboard(data, accumulateHistory(history,data));
  result.hidden = false;
}

async function loadLibrary(selected = library.value) {
  const activeVault = vault;
  const local = await listPublishedReels(activeVault?.owner).catch(error => {
    if (!activeVault) throw error;
    return [];
  });
  const remote = await activeVault?.list().catch(() => null);
  if (activeVault !== vault) return;
  const records = new Map(local.map(reel => [reel.mediaId,reel]));
  if (remote) {
    for (const reel of remote) {
      const localReel = records.get(reel.mediaId);
      if ((localReel?.fetchedAt || '') >= (reel.fetchedAt || '') && localReel) continue;
      records.set(reel.mediaId,{...reel, history:accumulateHistory(localReel?.history,localReel)});
      savePublishedReel(reel,activeVault.owner).catch(() => {});
    }
  }
  saved = [...records.values()];
  library.replaceChildren(new Option('Choose a Reel', ''));
  for (const reel of saved.sort((a,b) => b.publishedDate.localeCompare(a.publishedDate))) {
    library.add(new Option((reel.caption || 'Reel ' + reel.mediaId) + ' · ' + reel.publishedDate, reel.mediaId));
  }
  if (selected) library.value = selected;
}

async function remember(reel) {
  const activeVault = vault;
  const local = savePublishedReel(reel,activeVault?.owner);
  if (activeVault) await Promise.all([local.catch(() => {}), activeVault.save(reel)]);
  else await local;
  if (activeVault !== vault) return;
  await loadLibrary(selection?.mediaId ?? reel.mediaId);
}

const currentAuth = () => vault ? (vault.connected ? vault.auth : undefined) : (apiKey.value.trim() || sessionKey);
const authHeader = credential => typeof credential === 'function' ? credential() : 'Bearer ' + credential;

async function restoreLibrary() {
  const activeVault = vault;
  await loadLibrary();
  if (vault !== activeVault || document.querySelector('#vault-content').hidden) return;
  const last = saved.find(reel => reel.mediaId === mediaId.value) || (!mediaId.value && saved[0]);
  if (last) {
    library.value = last.mediaId;
    showSavedReel();
  } else if (vault?.connected && mediaId.value && publishedDate.value) {
    track({mediaId:mediaId.value, publishedDate:publishedDate.value},vault.auth);
  }
}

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
      headers:{'Content-Type':'application/json', Authorization:await authHeader(active.key)},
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
      renderReport({...data, mediaId:active.mediaId});
      status.textContent = 'Fetched at ' + new Date(data.fetchedAt).toLocaleTimeString() + ' · Refreshes every minute while this tab is visible.';
      const {key,...snapshot} = active;
      await remember({...snapshot,...data})
        .catch(() => { if (selection === active) status.textContent += ' Could not save this snapshot.'; });
    } else {
      const showing = !result.hidden;
      status.textContent = data.status === 'pending' ? 'Windsor is preparing the report. Checking again in a minute.'
        : showing ? 'Showing the latest numbers from your account. Windsor has no extra detail for this Reel yet; checking again in a minute.'
        : 'Windsor has no data for this Reel yet. Checking again in a minute.';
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
  if (selection?.mediaId !== reel.mediaId) resetDashboard();
  selection = {...reel, key};
  result.hidden = true;
  stop.hidden = false;
  refreshButton.disabled = false;
  status.textContent = 'Fetching insights…';
  refresh();
}

function rememberKey(key) {
  if (typeof key !== 'string') return;
  sessionKey = key;
  writeAccountKeys(vault?.owner || 'local', {windsorKey: key});
  apiKey.value = '';
  apiKey.required = false;
  apiKey.placeholder = 'Using cached key';
}
const cachedLocalWindsor = readAccountKeys('local').windsorKey;
if (cachedLocalWindsor) rememberKey(cachedLocalWindsor);

form.addEventListener('submit', event => {
  event.preventDefault();
  const key = currentAuth();
  if (!key) {
    status.textContent = 'Save your Windsor connection first.';
    return;
  }
  rememberKey(key);
  track({mediaId:mediaId.value.trim(), publishedDate:publishedDate.value}, key);
});
function showSavedReel() {
  const reel = saved.find(item => item.mediaId === library.value);
  if (!reel) return;
  mediaId.value = reel.mediaId;
  publishedDate.value = reel.publishedDate;
  if(reel.source === 'instagram'){
    showDirectReport(reel);
    return;
  }
  if (currentAuth()) {
    track(reel, currentAuth());
    if (reel.metrics) renderReport(reel);
  }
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
function showDirectReport(reel) {
  selection = undefined;
  pause();
  resetDashboard();
  stop.hidden = true;
  refreshButton.disabled = true;
  mediaId.value = reel.mediaId;
  publishedDate.value = reel.publishedDate;
  result.hidden = !reel.metrics;
  const source = reel.source === 'instagram' ? 'Instagram' : 'Saved';
  status.textContent = reel.fetchedAt ? source + ' snapshot from ' + new Date(reel.fetchedAt).toLocaleString() + '. Refresh it from your account folder.' :
    'Metrics are unavailable for this Reel.';
  if (reel.metrics) renderReport(reel);
}

document.addEventListener('cutline-view-reel',({detail:reel})=>{
  if (!vault) return;
  showDirectReport(reel);
  loadLibrary(reel.mediaId).catch(()=>{});
});
// Opening a Reel folder in the explorer: show what the account library already has,
// then keep it fresh through Windsor while the folder is open.
document.addEventListener('cutline-open-reel',({detail:reel})=>{
  if (!vault || !reel?.mediaId) return;
  if (!saved.some(item => item.mediaId === reel.mediaId)) saved.push(reel);
  mediaId.value = reel.mediaId;
  publishedDate.value = reel.publishedDate || '';
  const key = currentAuth();
  if (key && /^\d{4}-\d{2}-\d{2}$/.test(reel.publishedDate || '')) {
    track(reel, key);
    if (reel.metrics) renderReport(reel);
  } else showDirectReport(reel);
});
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
  const key = currentAuth();
  if (!key || (typeof key === 'string' && key.length < 8)) {
    publishStatus.textContent = vault ? 'Save your Windsor connection first.' : 'Enter your Windsor API key above.';
    apiKey.focus();
    return;
  }
  const publishingOwner = vault?.owner;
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
      method:'POST', headers:{'Content-Type':'application/json', Authorization:await authHeader(key)},
      body:JSON.stringify({...draft, videoUrl:url}),
    });
    const reel = await response.json();
    if (!response.ok) throw Error(reel.error || 'Check Instagram before submitting again.');
    if (publishingOwner !== vault?.owner) {
      publishStatus.textContent = 'Instagram confirmed publication. Sign in to the original vault to save Reel ' + reel.mediaId + '.';
      return;
    }
    mediaId.value = reel.mediaId;
    publishedDate.value = reel.publishedDate;
    selection = undefined;
    pause();
    let savedMessage = '';
    let exportHash = useExport.checked ? (latestExport?.outputHash || '') : '';
    if (!exportHash && file && crypto?.subtle) {
      try {
        const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
        exportHash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
      } catch {}
    }
    const uploaded = {...reel, accountId:draft.account, uploadedByCutline:true, source:'windsor', ...(exportHash ? {outputHash: exportHash} : {})};
    await remember(uploaded).catch(() => { savedMessage = ' This browser could not save the Reel.'; });
    document.dispatchEvent(new CustomEvent('cutline-reel-published',{detail:uploaded}));
    publishStatus.textContent = 'Published Reel ' + reel.mediaId + '. Tracking insights below.' + savedMessage;
    videoUrl.value = '';
    caption.value = '';
    shareToFeed.checked = false;
    track(uploaded, key);
  } catch (error) {
    publishStatus.textContent = error.message + ' Check Instagram before retrying a submission.';
  } finally {
    button.disabled = false;
  }
});

let lastOwner;
document.addEventListener('cutline-vault-change', ({detail}) => {
  if (!detail) {
    selection = undefined;
    pause();
    sessionKey = undefined;
    resetDashboard();
    apiKey.value = '';
    saved = [];
    library.replaceChildren(new Option('Choose a Reel',''));
    result.hidden = true;
    title.textContent = '';
    link.removeAttribute('href');
    for (const node of Object.values(fields)) node.textContent = '';
    document.querySelector('#windsor-publish-status').textContent = '';
    stop.hidden = true;
    status.textContent = '';
    if (lastOwner && document.querySelector('#vault-signout').hidden) {
      clearPublishedReels(lastOwner).catch(() => {});
      mediaId.value = '';
      publishedDate.value = '';
      lastOwner = undefined;
    }
  } else {
    lastOwner = detail.owner;
    queueMicrotask(() => restoreLibrary().catch(() => {}));
  }
});
startVault().then(() => {
  if (!document.querySelector('#vault-content').hidden && !vault) return restoreLibrary();
}).catch(showSignInError);
