// Lists the videos in a public ("Anyone with the link") Google Drive folder.
// Only names and file ids pass through Cutline's server. The browser then
// downloads each video straight from Google (drive.usercontent.google.com
// allows cross-origin reads), so footage never touches Cutline's server.
import {respond} from './instagram.js';
import {clientAddress} from './ai-quota.js';

export const VIDEO_EXT = /\.(mp4|mov|m4v|webm|mkv|3gp|qt)$/i;
const ID = /^[-\w]{10,120}$/;
const MAX_FILES = 60;
const MAX_FOLDERS = 8;

const ENTITIES = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '};
export function decodeEntities(text) {
  return String(text).replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : all;
    }
    return ENTITIES[code.toLowerCase()] ?? all;
  });
}

// Parse Drive's embedded folder view (the page behind Drive's "embed folder").
export function parseFolderView(html) {
  const title = decodeEntities(/<title>([^<]*)<\/title>/i.exec(html)?.[1] || '').trim();
  const entries = [];
  const seen = new Set();
  const re = /<div\b([^>]*\bclass=["'](?:[^"']*\s)?flip-entry(?:\s[^"']*)?["'][^>]*)>([\s\S]*?)<div\b[^>]*\bclass=["'](?:[^"']*\s)?flip-entry-title(?:\s[^"']*)?["'][^>]*>([^<]*)<\/div>/gi;
  for (let m; (m = re.exec(html));) {
    const [, attrs, body, rawName] = m;
    const id = /\bid=["']entry-([-\w]+)["']/i.exec(attrs)?.[1];
    if (!id || seen.has(id)) continue;
    const href = /<a\b[^>]*\bhref=["']([^"']+)["']/i.exec(body)?.[1] || '';
    const name = decodeEntities(rawName).trim();
    const kind = /\/drive\/folders\//.test(href) ? 'folder' : /\/file\/d\//.test(href) ? 'file' : 'other';
    seen.add(id);
    entries.push({id, name, kind});
  }
  return {title, entries};
}

export function folderIdFrom(value) {
  const text = String(value || '').trim();
  const fromUrl = /\/folders\/([-\w]{10,120})/.exec(text)?.[1] || /[?&]id=([-\w]{10,120})/.exec(text)?.[1];
  const id = fromUrl || text;
  return ID.test(id) ? id : null;
}

export async function listDriveFolder(folderId, {fetchImpl = fetch, depth = 1} = {}) {
  const files = [];
  const queue = [{id: folderId, path: '', depth: 0}];
  let title = '';
  let folders = 0;
  while (queue.length && files.length < MAX_FILES && folders < MAX_FOLDERS) {
    const folder = queue.shift();
    folders++;
    const url = 'https://drive.google.com/embeddedfolderview?id=' + encodeURIComponent(folder.id);
    const res = await fetchImpl(url, {redirect: 'follow', signal: AbortSignal.timeout(10000), headers: {'Accept-Language': 'en'}});
    if (!res.ok) {
      if (folder.depth === 0) throw Object.assign(Error('folder'), {status: res.status});
      continue;
    }
    const page = parseFolderView(await res.text());
    if (folder.depth === 0) title = page.title;
    for (const entry of page.entries) {
      if (entry.kind === 'folder' && folder.depth < depth) queue.push({id: entry.id, path: folder.path + entry.name + '/', depth: folder.depth + 1});
      else if (entry.kind === 'file' && VIDEO_EXT.test(entry.name) && files.length < MAX_FILES) {
        files.push({id: entry.id, name: folder.path + entry.name});
      }
    }
  }
  return {title, files, truncated: files.length >= MAX_FILES};
}

// Small per-address limit so the listing can't be used as an open scraper.
const hits = new Map();
export function allowList(req, now = Date.now()) {
  const who = clientAddress(req);
  const slot = hits.get(who);
  if (!slot || now - slot.at > 600_000) { hits.set(who, {at: now, n: 1}); if (hits.size > 20_000) hits.clear(); return true; }
  slot.n++;
  return slot.n <= 30;
}

export default async function handleDriveList(req, res) {
  if (req.method !== 'GET') return respond(res, 405, {error: 'Use GET.'}, {Allow: 'GET'});
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') return respond(res, 403, {error: 'Cross-site requests are not allowed.'});
  const folderId = folderIdFrom(new URL(req.url || '/', 'http://localhost').searchParams.get('folder'));
  if (!folderId) return respond(res, 400, {error: 'Paste a Google Drive folder link.'});
  if (!allowList(req)) return respond(res, 429, {error: 'Too many folder lookups. Wait a few minutes and try again.'}, {'Retry-After': '600'});
  try {
    const listing = await listDriveFolder(folderId);
    if (!listing.files.length) {
      return respond(res, 404, {error: 'No videos found. Check the folder is shared as "Anyone with the link" and holds MP4, MOV or WebM files.'});
    }
    return respond(res, 200, listing);
  } catch (error) {
    if (error?.status === 404 || error?.status === 403) {
      return respond(res, 404, {error: 'Google Drive would not show this folder. Share it as "Anyone with the link" and try again.'});
    }
    return respond(res, 502, {error: 'Could not reach Google Drive. Try again, or download the folder and pick it from your device.'});
  }
}
