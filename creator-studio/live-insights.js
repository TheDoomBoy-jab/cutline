import {listPublishedReels, savePublishedReel, clearPublishedReels} from './published-reels.js';
import {vault, startVault, showSignInError} from './reel-vault.js';
import {bindBenchmark, renderDashboard, resetDashboard} from './reel-dashboard.js';
import {openReel, refreshReel} from './account-reels.js';
import {accumulateHistory} from './reel-metrics.js';
import {SAMPLE_NOTE} from './sample-insights.js';

bindBenchmark(() => {
  if (!vault) throw Error('Sign in to find public Reels.');
  return vault.auth();
});

const status = document.querySelector('#live-insights-status');
const result = document.querySelector('#live-insights-result');
const title = document.querySelector('#live-insights-title');
const link = document.querySelector('#live-insights-link');
const refreshButton = document.querySelector('#live-insights-refresh');
const fields = Object.fromEntries(
  [...result.querySelectorAll('[data-metric]')].map(node => [node.dataset.metric, node])
);
let selected = '';
let saved = [];
const library = document.querySelector('#saved-published-reels');

function renderReport(data) {
  title.textContent = data.caption || 'Selected Reel';
  const permalink = /^https:\/\/(www\.)?instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(data.permalink) ? data.permalink : '';
  link.hidden = !permalink;
  link.href = permalink || '#';
  for (const [field, node] of Object.entries(fields)) {
    node.textContent = data.metrics[field]?.toLocaleString() ?? '—';
  }
  const history = data.sample ? data.history : saved.find(reel => reel.mediaId === data.mediaId)?.history;
  renderDashboard(data, accumulateHistory(history,data));
  result.hidden = false;
}

async function loadLibrary(current = library.value) {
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
  if (current) library.value = current;
}

async function restoreLibrary() {
  const activeVault = vault;
  await loadLibrary();
  if (vault !== activeVault || document.querySelector('#vault-content').hidden) return;
  const last = saved.find(reel => reel.mediaId === selected) || saved[0];
  if (last) {
    library.value = last.mediaId;
    showReel(last);
  }
}

/** Shows a made-up Reel without saving it or telling the rest of the studio about it. */
export function showSampleReel(reel) {
  showReel(reel);
  result.dataset.sample = 'true';
  refreshButton.hidden = true;
  status.textContent = SAMPLE_NOTE;
}

function showReel(reel) {
  delete result.dataset.sample;
  refreshButton.hidden = false;
  if (selected !== reel.mediaId) resetDashboard();
  selected = reel.mediaId;
  refreshButton.disabled = false;
  result.hidden = !reel.metrics;
  status.textContent = !reel.metrics ? 'No numbers for this Reel yet.'
    : 'Numbers from ' + (reel.fetchedAt ? new Date(reel.fetchedAt).toLocaleString() : 'an earlier visit') + '.';
  if (reel.metrics) renderReport(reel);
}

// Sent when a Reel folder opens, and again when Instagram returns newer numbers for it.
document.addEventListener('cutline-view-reel', ({detail:reel}) => {
  if (!vault || !reel?.mediaId) return;
  // Keep the copy in the creator's vault current, so another device can read it.
  if (reel.fetchedAt && saved.find(item => item.mediaId === reel.mediaId)?.fetchedAt !== reel.fetchedAt) vault.save(reel).catch(() => {});
  showReel(reel);
  loadLibrary(reel.mediaId).catch(() => {});
});
library.addEventListener('change', () => {
  const reel = saved.find(item => item.mediaId === library.value);
  if (!reel) return;
  showReel(reel);
  openReel(reel.mediaId);
});
refreshButton.addEventListener('click', async () => {
  refreshButton.disabled = true;
  status.textContent = 'Asking Instagram for the latest numbers…';
  const problem = await refreshReel(selected);
  if (problem) status.textContent = problem;
  refreshButton.disabled = false;
});

let lastOwner;
document.addEventListener('cutline-vault-change', ({detail}) => {
  if (!detail) {
    selected = '';
    resetDashboard();
    saved = [];
    library.replaceChildren(new Option('Choose a Reel',''));
    result.hidden = true;
    title.textContent = '';
    link.removeAttribute('href');
    for (const node of Object.values(fields)) node.textContent = '';
    status.textContent = '';
    if (lastOwner && document.querySelector('#vault-signout').hidden) {
      clearPublishedReels(lastOwner).catch(() => {});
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
