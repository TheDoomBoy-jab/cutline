import {MAX_BATCH_FILES, MAX_FILE_BYTES, runReviewQueue, videoFileAllowed} from '/batch-queue.mjs';

const $ = selector => document.querySelector(selector);
const token = $('#secret');
const files = $('#files');
const start = $('#upload');
const stop = $('#stop');
const progress = $('#progress');
const status = $('#catalog-status');
let controller;
let nextPage;
let revision = 0;
let poll;

function api(path, options = {}) {
  return fetch('/v1/jobs' + path, {cache:'no-store', ...options, headers:{
    Authorization:'Bearer ' + token.value.trim(), ...options.headers,
  }});
}
async function json(response) {
  const data = await response.json();
  if (!response.ok) throw Error(data.error || 'Request failed.');
  return data;
}
function waitForSlot(seconds, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const abort = () => {clearTimeout(timer); reject(signal.reason);};
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, seconds * 1000);
    signal.addEventListener('abort', abort, {once:true});
  });
}
async function enqueue(file, row, signal) {
  for (let attempt = 0; ; attempt++) {
    const response = await api('', {method:'POST', headers:{'X-Cutline-File-Name':encodeURIComponent(file.name)}, body:file, signal});
    if (response.status !== 429 || attempt >= 11) return json(response);
    const seconds = Math.min(10, Math.max(1, Number(response.headers.get('retry-after')) || 5));
    await response.body?.cancel();
    row.textContent = file.name + ' · waiting for a queue slot';
    await waitForSlot(seconds, signal);
  }
}
async function download(id) {
  const result = await json(await api('/' + id));
  if (!result.report) throw Error('The review is not ready yet.');
  const url = URL.createObjectURL(new Blob([JSON.stringify(result.report, null, 2)], {type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cutline-review-' + id + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function refresh(before = null) {
  clearTimeout(poll);
  const now = ++revision;
  try {
    const result = await json(await api(before ? '?before=' + before : ''));
    if (now !== revision) return;
    const rows = $('#catalog');
    if (!before) rows.replaceChildren();
    for (const job of result.jobs) {
      const row = document.createElement('li');
      row.textContent = job.name + ' · ' + job.state + (job.error ? ' · ' + job.error : '');
      if (job.state === 'done') {
        const exportButton = document.createElement('button');
        exportButton.textContent = 'Download report';
        exportButton.onclick = () => download(job.id).catch(error => {status.textContent = error.message;});
        row.append(' ', exportButton);
      }
      rows.append(row);
    }
    nextPage = result.next;
    $('#older').hidden = !nextPage;
    status.textContent = rows.children.length ? '' : 'No jobs yet.';
    if (!before && result.jobs.some(job => ['queued','processing'].includes(job.state))) poll = setTimeout(refresh, 4000);
  } catch (error) {
    if (now === revision) status.textContent = error.message;
  }
}

$('#refresh').onclick = () => refresh();
$('#older').onclick = () => {if (nextPage) refresh(nextPage);};
token.onchange = () => refresh();
stop.onclick = () => controller?.abort();

start.onclick = async () => {
  if (controller) return;
  if (!token.value.trim()) {progress.textContent = 'Enter your batch API token.';return;}
  const selected = Array.from(files.files);
  const valid = selected.filter(videoFileAllowed).slice(0, MAX_BATCH_FILES);
  if (!valid.length) {progress.textContent = 'Choose supported videos up to ' + MAX_FILE_BYTES / 1024 / 1024 + ' MB each.';return;}
  controller = new AbortController();
  const {signal} = controller;
  start.disabled = files.disabled = token.disabled = true;
  stop.disabled = false;
  const queue = $('#queue');
  queue.replaceChildren();
  const items = valid.map(file => {
    const row = document.createElement('li');
    row.textContent = file.name + ' · waiting';
    queue.append(row);
    return {file, row};
  });
  let accepted = 0;
  try {
    await runReviewQueue(items, async ({file, row}) => {
      row.textContent = file.name + ' · uploading';
      try {
        const job = await enqueue(file, row, signal);
        accepted++;
        row.textContent = file.name + (job.duplicate ? ' · already in catalog' : ' · queued for review');
      } catch (error) {
        row.textContent = file.name + ' · ' + (signal.aborted ? 'upload stopped' : error.message);
      }
    }, {limit:4, signal});
  } finally {
    for (const item of items) {
      if (item.row.textContent === item.file.name + ' · waiting') item.row.textContent = item.file.name + ' · upload stopped';
    }
    progress.textContent = accepted + ' accepted · ' + (valid.length-accepted) + ' failed or stopped · ' + (selected.length-valid.length) + ' skipped.';
    controller = null;
    start.disabled = files.disabled = token.disabled = false;
    stop.disabled = true;
    refresh();
  }
};
