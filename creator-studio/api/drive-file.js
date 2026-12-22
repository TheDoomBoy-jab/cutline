// Same-origin streaming relay for public Google Drive video files, because
// visitors' browsers get blocked by CORS on drive.usercontent.google.com.
// Streams straight through Vercel Edge with zero storage and zero logging.
// Strictly locked to Drive file IDs (no arbitrary URLs / SSRF), and limited per
// visitor and per day (_lib/relay-limit.js).

import {relayLimit, RELAY_MESSAGES} from './_lib/relay-limit.js';

export const config = {runtime: 'edge'};

const DRIVE_ID = /^[-\w]{10,120}$/;
// Same cap the browser applies in merge-sources.js downloadVideo().
const MAX_BYTES = 1.5e9;
const VIDEO_TYPE = /^(video\/[-\w.+]+|application\/octet-stream|binary\/octet-stream)$/;

function attachmentDisposition(upstreamValue) {
  const raw = String(upstreamValue || '');
  const star = /filename\*\s*=\s*([^;]+)/i.exec(raw)?.[1]?.trim();
  const plain = /filename\s*=\s*"([^"]*)"/i.exec(raw)?.[1] ?? /filename\s*=\s*([^;]+)/i.exec(raw)?.[1]?.trim();
  if (star) return `attachment; filename*=${star}`;
  if (plain) return `attachment; filename="${plain.replace(/["\\\r\n]/g, '_')}"`;
  return 'attachment';
}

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

function jsonError(status, error, extra = {}) {
  return new Response(JSON.stringify({error}), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extra,
    },
  });
}

const limited = verdict => jsonError(429, RELAY_MESSAGES[verdict.reason], {'retry-after': String(verdict.retryAfter)});

// Files whose size Google or Jamendo doesn't announce are counted as they stream,
// and cut off at the size cap or when the day's allowance runs out.
function countedBody(body, req, limit, maxBytes) {
  let total = 0;
  return body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      total += chunk.byteLength;
      if (total > maxBytes || !limit.addBytes(req, chunk.byteLength).ok) {
        controller.error(Error('Download limit reached.'));
        return;
      }
      controller.enqueue(chunk);
    },
  }));
}

/** The response to stream, with its bytes counted, or a 429 when over the limit. */
function relayBody(req, upstream, headers, length, limit, maxBytes) {
  if (req.method === 'HEAD') {
    upstream.body?.cancel?.().catch?.(() => {});
    return new Response(null, {status: 200, headers});
  }
  const bytes = Number(length);
  if (length && Number.isFinite(bytes)) {
    const verdict = limit.addBytes(req, bytes);
    if (!verdict.ok) {
      upstream.body?.cancel?.().catch?.(() => {});
      return limited(verdict);
    }
    return new Response(upstream.body, {status: 200, headers});
  }
  return new Response(upstream.body && countedBody(upstream.body, req, limit, maxBytes), {status: 200, headers});
}

// Royalty-free music (music-library.js): Jamendo's file host sends no CORS
// headers, so full tracks come through here. Only a numeric Jamendo track id is
// accepted and the URL is built here, so this can't fetch anything else.
const JAMENDO_ID = /^\d{1,12}$/;
const MAX_AUDIO_BYTES = 25e6;

async function relayJamendo(req, rawId, fetchImpl, limit) {
  const id = String(rawId || '').trim();
  if (!JAMENDO_ID.test(id)) return jsonError(400, 'Invalid Jamendo track id.');
  const verdict = limit.start(req);
  if (!verdict.ok) return limited(verdict);
  let upstream;
  try {
    upstream = await fetchImpl(`https://prod-1.storage.jamendo.com/?trackid=${id}&format=mp32`, {redirect: 'follow', credentials: 'omit'});
  } catch (err) {
    return jsonError(502, `Could not reach the music library: ${err?.message || 'network error'}`);
  }
  if (!upstream.ok) return jsonError(upstream.status === 404 ? 404 : 502, `The music library returned HTTP ${upstream.status}.`);
  const type = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!/^audio\/(mpeg|mp3)$/.test(type)) {
    upstream.body?.cancel?.().catch?.(() => {});
    return jsonError(415, 'The music library did not return an MP3.');
  }
  const length = upstream.headers.get('content-length');
  if (length && Number(length) > MAX_AUDIO_BYTES) {
    upstream.body?.cancel?.().catch?.(() => {});
    return jsonError(413, 'That track is too large to add.');
  }
  const headers = new Headers({
    'content-type': 'audio/mpeg',
    'content-disposition': `attachment; filename="jamendo-${id}.mp3"`,
    'cache-control': 'private, max-age=86400',
    'x-content-type-options': 'nosniff',
  });
  if (length) headers.set('content-length', length);
  return relayBody(req, upstream, headers, length, limit, MAX_AUDIO_BYTES);
}

export async function handleDriveFileRequest(req, fetchImpl = fetch, limit = relayLimit) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return jsonError(405, 'Use GET.');
  // Only Cutline's own page may use the relay: browsers always send Sec-Fetch-Site
  // on fetch(), so a missing header means a script or another tool, not Smart Merge.
  const site = req.headers.get('sec-fetch-site');
  if (site !== 'same-origin') return jsonError(403, 'Only Cutline can use this download relay.');
  if (req.headers.get('sec-fetch-mode') === 'navigate') return jsonError(403, 'Open Smart Merge to load Drive videos.');
  const url = new URL(req.url);
  if (url.searchParams.has('jamendo')) return relayJamendo(req, url.searchParams.get('jamendo'), fetchImpl, limit);
  const id = (url.searchParams.get('id') || '').trim();
  if (!DRIVE_ID.test(id)) return jsonError(400, 'Invalid Google Drive file id.');
  const verdict = limit.start(req);
  if (!verdict.ok) return limited(verdict);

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

  // Relay videos only, and always as a download, so nothing Drive hosts can be
  // served as a page or script from Cutline's origin.
  const type = (upstream.headers.get('content-type') || 'application/octet-stream').split(';')[0].trim().toLowerCase();
  if (!VIDEO_TYPE.test(type)) {
    upstream.body?.cancel?.().catch?.(() => {});
    return jsonError(415, 'That Drive file is not a video.');
  }
  const length = upstream.headers.get('content-length');
  if (length && Number(length) > MAX_BYTES) {
    upstream.body?.cancel?.().catch?.(() => {});
    return jsonError(413, 'That video is too large to edit in the browser (>1.5 GB).');
  }
  const headers = new Headers();
  headers.set('content-type', type);
  if (length) headers.set('content-length', length);
  headers.set('content-disposition', attachmentDisposition(upstream.headers.get('content-disposition')));
  headers.set('cache-control', 'no-store');
  headers.set('x-content-type-options', 'nosniff');
  return relayBody(req, upstream, headers, length, limit, MAX_BYTES);
}

export default function handler(req) {
  return handleDriveFileRequest(req);
}
