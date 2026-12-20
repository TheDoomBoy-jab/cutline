// Where merge clips come from: a folder or files on this device, a public
// Google Drive folder or file link, or a direct video URL.
export const VIDEO_NAME = /\.(mp4|mov|m4v|webm|mkv|3gp|qt)$/i;
const DRIVE_ID = '[-\\w]{10,120}';

export function parseLinks(text) {
  const out = [];
  const seen = new Set();
  for (const raw of String(text || '').split(/[\s,]+/)) {
    const value = raw.trim();
    if (!value) continue;
    let url;
    try { url = new URL(value); } catch { continue; }
    if (url.protocol !== 'https:') continue;
    let item = null;
    const host = url.hostname.toLowerCase();
    if (host === 'drive.google.com' || host === 'docs.google.com' || host === 'drive.usercontent.google.com') {
      const folder = new RegExp(`/folders/(${DRIVE_ID})`).exec(url.pathname)?.[1];
      const file = new RegExp(`/file/d/(${DRIVE_ID})`).exec(url.pathname)?.[1] ||
        (/^\/(open|uc|download)$/.test(url.pathname) ? url.searchParams.get('id') : null);
      if (folder) item = {kind: 'drive-folder', id: folder};
      else if (file && new RegExp(`^${DRIVE_ID}$`).test(file)) item = {kind: 'drive-file', id: file};
    } else if (VIDEO_NAME.test(url.pathname)) {
      item = {kind: 'url', url: url.href, name: decodeURIComponent(url.pathname.split('/').pop())};
    }
    if (!item) { out.push({kind: 'unsupported', url: url.href}); continue; }
    const key = item.kind + ':' + (item.id || item.url);
    if (!seen.has(key)) { seen.add(key); out.push(item); }
  }
  return out;
}

// Google serves shared files from this host with Access-Control-Allow-Origin: *,
// so the browser downloads them directly; Cutline's server never sees footage.
export function driveDownloadUrl(id) {
  return 'https://drive.usercontent.google.com/download?id=' + encodeURIComponent(id) + '&export=download&confirm=t';
}

export function isVideoFile(file) {
  return Boolean(file) && (String(file.type).startsWith('video/') || VIDEO_NAME.test(file.name || ''));
}

// Download with progress. Rejects HTML (Drive's "can't download" pages).
export async function downloadVideo(url, name, {onProgress = () => {}, signal, maxBytes = 1.5e9} = {}) {
  const res = await fetch(url, {signal, credentials: 'omit', referrerPolicy: 'no-referrer'});
  if (!res.ok) throw Error(res.status === 404 ? 'not shared publicly' : `HTTP ${res.status}`);
  const type = res.headers.get('content-type') || '';
  if (type.startsWith('text/html')) throw Error('Google returned a web page instead of the video. Make sure it is shared as "Anyone with the link".');
  const total = Number(res.headers.get('content-length')) || 0;
  if (total > maxBytes) throw Error('file is too large to edit in the browser');
  const reader = res.body.getReader();
  const parts = [];
  let got = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    if (got > maxBytes) { reader.cancel(); throw Error('file is too large to edit in the browser'); }
    onProgress(total ? got / total : null, got);
  }
  const mime = type.startsWith('video/') ? type : /\.mov$/i.test(name) ? 'video/quicktime' : 'video/mp4';
  return new File(parts, name, {type: mime});
}

// Read duration, frame size, rotation and whether there is audio from
// FFmpeg's "-i" banner. Used when the browser itself can't open a file
// (for example HEVC .mov from an iPhone on a browser without HEVC support).
export function parseProbeLog(text) {
  const log = String(text || '');
  const d = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(log);
  const duration = d ? Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]) : null;
  const video = /Stream #\d+:\d+[^\n]*Video:[^\n]*?(\d{2,5})x(\d{2,5})/.exec(log);
  const rotation = Number(/rotation of (-?\d+(?:\.\d+)?) degrees/.exec(log)?.[1] ?? /rotate\s*:\s*(-?\d+)/.exec(log)?.[1] ?? 0);
  let width = video ? Number(video[1]) : 0, height = video ? Number(video[2]) : 0;
  if (Math.abs(Math.round(rotation)) % 180 === 90) [width, height] = [height, width];
  const codec = /Video:\s*([a-z0-9_]+)/i.exec(log)?.[1] || null;
  return {duration, width, height, rotation, codec, hasVideo: Boolean(video), hasAudio: /Stream #\d+:\d+[^\n]*Audio:/.test(log)};
}
