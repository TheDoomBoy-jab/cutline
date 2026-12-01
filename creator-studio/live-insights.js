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
const refreshInterval = 60_000;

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
      title.textContent = data.caption || 'Selected Reel';
      link.hidden = !data.permalink;
      link.href = data.permalink || '#';
      for (const [field, node] of Object.entries(fields)) {
        node.textContent = data.metrics[field]?.toLocaleString() ?? '—';
      }
      result.hidden = false;
      status.textContent = 'Fetched at ' + new Date(data.fetchedAt).toLocaleTimeString() + ' · Refreshes every minute while this tab is visible.';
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

form.addEventListener('submit', event => {
  event.preventDefault();
  pause();
  selection = {mediaId:mediaId.value.trim(), publishedDate:publishedDate.value, key:apiKey.value.trim()};
  apiKey.value = '';
  result.hidden = true;
  stop.hidden = false;
  refreshButton.disabled = false;
  status.textContent = 'Fetching insights…';
  refresh();
});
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
