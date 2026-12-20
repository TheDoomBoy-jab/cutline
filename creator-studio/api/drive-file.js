// Same-origin streaming fallback for public Google Drive video files when a
// visitor's browser gets blocked by CORS on drive.usercontent.google.com.
// Streams straight through Vercel Edge with zero storage and zero logging.
// Strictly locked to Drive file IDs (no arbitrary URLs / SSRF).

export const config = {runtime: 'edge'};

const DRIVE_ID = /^[-\w]{10,120}$/;

function driveUrl(id, uuid = null) {
  const params = new URLSearchParams({id, export: 'download', confirm: 't'});
  if (uuid) params.set('uuid', uuid);
  return 'https://drive.usercontent.google.com/download?' + params.toString();
}

function confirmUrlFromHtml(html, fallbackId) {
  const text = String(html || '');
  if (!/download-form|confirm=|virus/i.test(text)) return null;
  const uuid = /name=["']uuid["'][^>]*value=["']([^"']+)["']/i.exec(text)?.[1]
    || /[?&amp;]uuid=([-\w]+)/i.exec(text)?.[1]
    || null;
  const id = /name=["']id["'][^>]*value=["']([-\w]{10,120})["']/i.exec(text)?.[1] || fallbackId;
  if (!uuid || !id || !DRIVE_ID.test(id)) return null;
  return driveUrl(id, uuid);
}

function jsonError(status, error) {
  return new Response(JSON.stringify({error}), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

export async function handleDriveFileRequest(req, fetchImpl = fetch) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return jsonError(405, 'Use GET.');
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return jsonError(403, 'Cross-site requests are not allowed.');
  const url = new URL(req.url);
  const id = (url.searchParams.get('id') || '').trim();
  if (!DRIVE_ID.test(id)) return jsonError(400, 'Invalid Google Drive file id.');

  let upstream;
  try {
    upstream = await fetchImpl(driveUrl(id), {redirect: 'follow', credentials: 'omit'});
    if (!upstream.ok) {
      if (upstream.status === 403 || upstream.status === 404) {
        return jsonError(upstream.status, `Google Drive returned HTTP ${upstream.status}. Make sure the file is shared as "Anyone with the link".`);
      }
      return jsonError(502, `Google Drive returned HTTP ${upstream.status}.`);
    }
    let type = (upstream.headers.get('content-type') || '').toLowerCase();
    if (type.startsWith('text/html')) {
      const html = await upstream.text();
      const retry = confirmUrlFromHtml(html, id);
      if (retry) {
        upstream = await fetchImpl(retry, {redirect: 'follow', credentials: 'omit'});
        if (!upstream.ok) return jsonError(502, `Google Drive confirm returned HTTP ${upstream.status}.`);
        type = (upstream.headers.get('content-type') || '').toLowerCase();
      }
      if (type.startsWith('text/html')) {
        return jsonError(403, 'Google returned a web page instead of the video. Check "Anyone with the link" sharing or download it manually.');
      }
    }
  } catch (err) {
    return jsonError(502, `Could not reach Google Drive: ${err?.message || 'network error'}`);
  }

  const headers = new Headers();
  const passthrough = ['content-type', 'content-length', 'content-disposition'];
  for (const name of passthrough) {
    const val = upstream.headers.get(name);
    if (val) headers.set(name, val);
  }
  if (!headers.has('content-type')) headers.set('content-type', 'application/octet-stream');
  headers.set('cache-control', 'no-store');
  headers.set('x-content-type-options', 'nosniff');
  return new Response(req.method === 'HEAD' ? null : upstream.body, {status: 200, headers});
}

export default function handler(req) {
  return handleDriveFileRequest(req);
}
