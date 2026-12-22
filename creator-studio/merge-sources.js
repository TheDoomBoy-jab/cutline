// Where merge clips come from: a folder or files on this device, a public
// Google Drive folder or file link, or a direct video URL.
export const VIDEO_NAME = /\.(mp4|mov|m4v|webm|mkv|3gp|qt)$/i;
const DRIVE_ID = '[-\\w]{10,120}';
const BARE_HOST = /^(?:drive\.google\.com|docs\.google\.com|drive\.usercontent\.google\.com)\//i;

const MIME_EXT = {
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
  'video/webm': '.webm',
  'video/x-matroska': '.mkv',
  'video/x-m4v': '.m4v',
  'video/3gpp': '.3gp',
};

export function parseLinks(text) {
  const out = [];
  const seen = new Set();
  for (const raw of String(text || '').split(/[\s,]+/)) {
    let value = raw.trim();
    if (!value) continue;
    // Allow pasting Drive links without a leading https:// scheme.
    if (BARE_HOST.test(value)) value = 'https://' + value;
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
export function driveDownloadUrl(id, uuid = null) {
  const params = new URLSearchParams({id, export: 'download', confirm: 't'});
  if (uuid) params.set('uuid', uuid);
  return 'https://drive.usercontent.google.com/download?' + params.toString();
}

// Parse Google Drive's large-file "can't scan for viruses" HTML confirmation form
// so we can retry once with the dynamic uuid token instead of giving up.
export function driveConfirmUrlFromHtml(html, fallbackId = null) {
  const text = String(html || '');
  if (!/download-form|confirm=|virus/i.test(text)) return null;
  const uuid = /name=["']uuid["'][^>]*value=["']([^"']+)["']/i.exec(text)?.[1]
    || /[?&amp;]uuid=([-\w]+)/i.exec(text)?.[1]
    || null;
  const id = /name=["']id["'][^>]*value=["']([-\w]{10,120})["']/i.exec(text)?.[1] || fallbackId;
  if (!uuid || !id) return null;
  return driveDownloadUrl(id, uuid);
}

// Recover real filename and extension from Content-Disposition or content-type
// so single Drive links aren't blindly stamped .mp4.
export function filenameFromResponse(res, fallbackName) {
  const disp = res?.headers?.get?.('content-disposition') || '';
  const utf8 = /filename\*\s*=\s*UTF-8''([^;\s]+)/i.exec(disp)?.[1];
  const plain = /filename\s*=\s*"([^"]+)"/i.exec(disp)?.[1] || /filename\s*=\s*([^;\s]+)/i.exec(disp)?.[1];
  let name = fallbackName;
  if (utf8) {
    try { name = decodeURIComponent(utf8).split(/[\\/]/).pop() || fallbackName; } catch {}
  } else if (plain) {
    name = plain.replace(/^['"]|['"]$/g, '').split(/[\\/]/).pop() || fallbackName;
  }
  const type = (res?.headers?.get?.('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!VIDEO_NAME.test(name) && MIME_EXT[type]) {
    name = name.replace(/\.[^.]+$/, '') + MIME_EXT[type];
  } else if (name === fallbackName && /^drive-[-\w]+\.mp4$/i.test(fallbackName) && MIME_EXT[type] && MIME_EXT[type] !== '.mp4') {
    name = fallbackName.replace(/\.mp4$/i, MIME_EXT[type]);
  }
  return name;
}

export function isVideoFile(file) {
  return Boolean(file) && (String(file.type).startsWith('video/') || VIDEO_NAME.test(file.name || ''));
}

function isDriveUrl(url) {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return h === 'drive.usercontent.google.com' || h === 'drive.google.com';
  } catch { return false; }
}

// Download with progress. Retries once on Google Drive's virus-scan confirm HTML.
export async function downloadVideo(url, name, {onProgress = () => {}, signal, maxBytes = 1.5e9, fetchImpl = fetch} = {}) {
  const opts = {signal, credentials: 'omit', referrerPolicy: 'no-referrer'};
  let res = await fetchImpl(url, opts);
  if (!res.ok) {
    if (res.status === 429) {
      const body = await res.json().catch(() => ({}));
      throw Object.assign(Error(body.error || 'Too many downloads. Wait a few minutes and try again.'), {limited: true});
    }
    if (res.status === 404 || res.status === 403) throw Error(`not shared publicly (HTTP ${res.status})`);
    throw Error(`HTTP ${res.status}`);
  }
  let type = (res.headers.get('content-type') || '').toLowerCase();
  if (type.startsWith('text/html')) {
    const html = await res.text();
    if (isDriveUrl(url)) {
      const id = (() => { try { return new URL(url).searchParams.get('id'); } catch { return null; } })();
      const retryUrl = driveConfirmUrlFromHtml(html, id);
      if (retryUrl) {
        res = await fetchImpl(retryUrl, opts);
        if (!res.ok) throw Error(`Drive confirm failed (HTTP ${res.status})`);
        type = (res.headers.get('content-type') || '').toLowerCase();
      }
    }
    if (type.startsWith('text/html')) {
      throw Error('Google returned a web page instead of the video (check "Anyone with the link" sharing or download it manually).');
    }
  }
  const finalName = filenameFromResponse(res, name);
  const total = Number(res.headers.get('content-length')) || 0;
  if (total > maxBytes) throw Error('file is too large to edit in the browser (>1.5 GB)');
  const reader = res.body.getReader();
  const parts = [];
  let got = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    if (got > maxBytes) { reader.cancel(); throw Error('file is too large to edit in the browser (>1.5 GB)'); }
    onProgress(total ? got / total : null, got);
  }
  const cleanType = type.split(';')[0].trim();
  const mime = cleanType.startsWith('video/') ? cleanType : /\.mov$/i.test(finalName) ? 'video/quicktime' : 'video/mp4';
  return new File(parts, finalName, {type: mime});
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
