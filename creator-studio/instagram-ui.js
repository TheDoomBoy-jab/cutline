// "Publish a Reel" in the Insights explorer: one form that posts through the connected
// Instagram account, adds a song from Instagram's library, and follows the post to the end.
import {getExplorerState} from './account-reels.js';
import {listPosts, publishReel} from './instagram-client.js';
import {chosenSong, chooseSong, renderSongs, searchSongs, songName, songsAvailable} from './instagram-songs.js';
import {savePublishedReel} from './published-reels.js';
import {vault} from './reel-vault.js';

const form = document.querySelector('#instagram-publish-form');
const {account, useExport, videoFile, videoUrl, cloud, preset, caption, shareToFeed, songQuery, songType, songVolume, videoVolume, track} = form.elements;
const $ = id => document.getElementById(id);
const status = $('instagram-publish-status');
const submit = $('instagram-publish-review');
const dialog = $('instagram-confirm');
const PENDING = ['creating', 'processing', 'publishing', 'confirming'];

let latestExport;      // {file, caption, outputHash} of the last MP4 exported in this tab
let latestEdit;        // the cuts behind that MP4, for 24-hour results
let hosted;            // {file, url}: a retry must not upload the same file twice
let reviewed;
let background = false;
let jobsTimer;

try {
  const saved = JSON.parse(localStorage.getItem('cutline-video-host') || '{}');
  cloud.value = saved.cloud || '';
  preset.value = saved.preset || '';
} catch {}

const publishable = () => getExplorerState().accounts.filter(item => item.canPublish);

function syncAccounts() {
  const accounts = publishable();
  const chosen = account.value;
  account.replaceChildren(...accounts.map(item => new Option(item.name, item.id)));
  if (accounts.some(item => item.id === chosen)) account.value = chosen;
  form.hidden = !accounts.length;
  $('instagram-publish-empty').hidden = Boolean(accounts.length);
  $('instagram-song').hidden = !songsAvailable();
  if (account.value !== chosen) loadJobs();
}

function syncTracking() {
  const ready = background && useExport.checked && latestEdit && latestEdit.outputHash === latestExport?.outputHash;
  track.disabled = !ready;
  if (!ready) track.checked = false;
  $('instagram-track').hidden = !background;
}

function syncSong(song = chosenSong()) {
  $('instagram-song-chosen').textContent = song ? 'Song: ' + songName(song) : 'No song chosen. The Reel keeps its own audio.';
  $('instagram-song-mix').hidden = !song;
}

async function loadJobs() {
  clearTimeout(jobsTimer);
  const list = $('instagram-jobs');
  const accountId = account.value;
  if (!vault || !accountId) { list.replaceChildren(); background = false; syncTracking(); return; }
  try {
    const result = await listPosts(vault, accountId);
    if (account.value !== accountId) return;
    background = result.background;
    syncTracking();
    list.replaceChildren(...result.jobs.map(job => {
      const row = document.createElement('li');
      const age = job.outcome?.measuredAtHours.toFixed(1);
      row.textContent = job.message + (age ? ` Reach: ${job.outcome.reach} at ${age}h.` : '');
      return row;
    }));
    $('instagram-jobs-wrap').hidden = !result.jobs.length;
    const records = result.jobs.flatMap(job => job.outcome?.eligible ? [job.outcome] : []);
    if (records.length) document.dispatchEvent(new CustomEvent('cutline-import-outcomes', {detail:{records, finish() {}}}));
    if (result.jobs.some(job => PENDING.includes(job.state))) jobsTimer = setTimeout(loadJobs, 15000);
  } catch {
    if (account.value === accountId) { background = false; syncTracking(); }
  }
}

async function hostVideo(file) {
  if (hosted?.file === file) return hosted.url;
  status.textContent = 'Uploading your MP4 to Cloudinary…';
  const upload = new FormData();
  upload.set('file', file);
  upload.set('upload_preset', preset.value.trim());
  const response = await fetch('https://api.cloudinary.com/v1_1/' + encodeURIComponent(cloud.value.trim()) + '/video/upload',
    {method:'POST', body:upload, signal:AbortSignal.timeout(300000)});
  const data = await response.json();
  if (!response.ok || data.format !== 'mp4' || !data.secure_url?.startsWith('https://')) {
    throw Error('Could not host the MP4. Check the Cloudinary name and preset, then try again.');
  }
  hosted = {file, url:data.secure_url};
  try { localStorage.setItem('cutline-video-host', JSON.stringify({cloud:cloud.value.trim(), preset:preset.value.trim()})); } catch {}
  return hosted.url;
}

/** Without a background worker this tab asks until Instagram has processed the video. */
async function finishPost(session, accountId, ticket) {
  const deadline = Date.now() + 15 * 60000;
  let failures = 0;
  for (let wait = 4000; Date.now() < deadline; wait = Math.min(wait * 1.3, 15000)) {
    await new Promise(resolve => setTimeout(resolve, wait));
    if (vault !== session) throw Error('You signed out before Instagram finished. Check Instagram before posting again.');
    try {
      const result = await publishReel(session, {accountId, ticket});
      failures = 0;
      status.textContent = result.message;
      if (result.state !== 'processing') return result;
    } catch (error) {
      if (++failures >= 4) throw Error(error.message + ' Check Instagram before posting again.');
    }
  }
  throw Error('Instagram is taking longer than usual. Check Instagram before posting again.');
}

async function post({file, url, accountId, username, outputHash, ...draft}) {
  const session = vault;
  submit.disabled = true;
  try {
    const link = file ? await hostVideo(file) : url;
    status.textContent = 'Sending the Reel to Instagram…';
    let result = await publishReel(session, {...draft, confirmed:true, accountId, videoUrl:link});
    status.textContent = result.message;
    if (result.ticket) result = await finishPost(session, accountId, result.ticket);
    if (result.state === 'published') {
      if (result.mediaId && result.publishedDate) {
        const reel = {mediaId:result.mediaId, publishedDate:result.publishedDate, accountId, username, caption:draft.caption,
          uploadedByCutline:true, source:'instagram', ...(outputHash ? {outputHash} : {})};
        await savePublishedReel(reel, session.owner).catch(() => {});
        if (vault === session) document.dispatchEvent(new CustomEvent('cutline-reel-published', {detail:reel}));
      }
      caption.value = '';
      videoUrl.value = '';
      videoFile.value = '';
      useExport.checked = false;
      chooseSong(null);
    }
    loadJobs();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (submit.disabled) return;
  const file = useExport.checked ? latestExport?.file : videoFile.files[0];
  const url = videoUrl.value.trim();
  const target = publishable().find(item => item.id === account.value);
  const song = songsAvailable() ? chosenSong() : null;
  const problem = !target ? 'Connect Instagram and allow posting first.'
    : Boolean(url) === Boolean(file) ? 'Choose one video: your export, an MP4 file, or a link.'
    : file && !/\.mp4$/i.test(file.name) ? 'Instagram needs an MP4 file.'
    : file && file.size > 100_000_000 ? 'Choose an MP4 up to 100 MB.'
    : file && (!cloud.value.trim() || !preset.value.trim()) ? 'Add your Cloudinary name and preset, or paste a link to the video instead.'
    : url && !(URL.canParse(url) && new URL(url).protocol === 'https:') ? 'The video link must start with https://.'
    : song && [songVolume, videoVolume].some(input => !input.value || !input.checkValidity()) ? 'Set both volumes between 1 and 100.' : '';
  if (problem) { status.textContent = problem; return; }
  if (file && hosted?.file !== file) hosted = undefined;
  reviewed = {
    file, url, accountId:target.id, username:target.username,
    caption:caption.value, shareToFeed:shareToFeed.checked,
    outputHash:useExport.checked ? latestExport.outputHash : '',
    ...(track.checked ? {edit:latestEdit} : {}),
    ...(song ? {audio:{id:song.id, musicVolume:songVolume.valueAsNumber, videoVolume:videoVolume.valueAsNumber}} : {}),
  };
  $('instagram-confirm-summary').textContent = [
    'Account: @' + target.username,
    'Video: ' + (file?.name || url),
    'Caption: ' + (reviewed.caption || '(empty)'),
    'Share to feed: ' + (reviewed.shareToFeed ? 'Yes' : 'No'),
    'Sound: ' + (song ? `${songName(song)} (song ${reviewed.audio.musicVolume}%, video ${reviewed.audio.videoVolume}%)` : 'the video’s own audio'),
    ...(reviewed.edit ? ['24-hour results: On'] : []),
    ...(file ? ['Cloudinary will host the MP4 at a public link so Instagram can fetch it.'] : []),
  ].join('\n');
  dialog.showModal();
});
$('instagram-confirm-no').addEventListener('click', () => dialog.close());
$('instagram-confirm-yes').addEventListener('click', () => { dialog.close(); post(reviewed); });

document.addEventListener('cutline-publish-export', ({detail}) => {
  latestExport = detail;
  useExport.disabled = false;
  syncTracking();
});
document.addEventListener('cutline-edit-exported', ({detail}) => { latestEdit = detail; syncTracking(); });
useExport.addEventListener('change', () => {
  if (useExport.checked && !caption.value) caption.value = latestExport?.caption ?? '';
  syncTracking();
});
account.addEventListener('change', loadJobs);

$('instagram-song-find').addEventListener('click', async event => {
  const button = event.currentTarget;
  const note = $('instagram-song-status');
  button.disabled = true;
  note.textContent = 'Asking Instagram…';
  try {
    const songs = await searchSongs(songQuery.value.trim(), {type:songType.value});
    renderSongs($('instagram-song-results'), songs);
    note.textContent = songs.length ? '' : 'Instagram has no match that other apps can use. Try another name.';
  } catch (error) { note.textContent = error.message; }
  finally { button.disabled = false; }
});
songQuery.addEventListener('keydown', event => {
  if (event.key === 'Enter') { event.preventDefault(); $('instagram-song-find').click(); }
});
$('instagram-song-remove').addEventListener('click', () => chooseSong(null));
document.addEventListener('cutline-instagram-song', ({detail}) => syncSong(detail));
document.addEventListener('cutline-vault-change', ({detail}) => {
  if (!detail) { chooseSong(null); $('instagram-song-results').replaceChildren(); status.textContent = ''; }
});
document.addEventListener('cutline-explorer-state', syncAccounts);
syncAccounts();
syncSong();
