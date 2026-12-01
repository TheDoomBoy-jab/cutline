import {createHash, randomUUID, timingSafeEqual} from 'node:crypto';
import {createWriteStream} from 'node:fs';
import {rm} from 'node:fs/promises';
import {join, basename} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {Transform} from 'node:stream';

const jobId = /^[a-f0-9-]{36}$/;
const secretDigest = value => createHash('sha256').update(value).digest();
export const filePath = (root, id) => join(root, id + '.video');

export function createBatchHandler({jobs, root, token, limits, active, notify}) {
  const expected = secretDigest('Bearer ' + token);
  const maxBytes = limits.maxBytes;
  let uploading = 0;
  function send(res, status, data) {
    res.writeHead(status, {'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'});
    res.end(JSON.stringify(data));
  }
  function view(record) {
    return {id: record.id, name: record.name, bytes: record.bytes, createdAt: record.created_at,
      state: active.has(record.id) ? 'processing' : record.state, error: record.error ?? null};
  }
  async function upload(req, res) {
    const length = Number(req.headers['content-length']);
    if (!Number.isSafeInteger(length) || length < 1 || length > maxBytes) {
      return send(res, 413, {error: 'Send a video with a valid Content-Length within the byte limit.'});
    }
    if (uploading >= limits.uploads || jobs.count() + uploading >= limits.pending) {
      res.setHeader('Retry-After', '10');
      return send(res, 429, {error: 'Queue is full. Try again shortly.'});
    }
    uploading++;
    const id = randomUUID();
    const file = filePath(root, id);
    const hash = createHash('sha256');
    let bytes = 0;
    let keep = false;
    try {
      const stream = new Transform({transform(chunk, _encoding, callback) {
        bytes += chunk.length;
        if (bytes > length) return callback(Error('Upload exceeded declared size'));
        hash.update(chunk);
        callback(null, chunk);
      }});
      await pipeline(req, stream, createWriteStream(file, {flags: 'wx', mode: 0o600, flush: true}),
        {signal: AbortSignal.timeout(120000)});
      if (bytes !== length) throw Error('Incomplete upload');
      let label = String(req.headers['x-file-name'] ?? 'video');
      const encoded = req.headers['x-cutline-file-name'];
      if (typeof encoded === 'string') {
        try { label = decodeURIComponent(encoded); } catch { /* Keep the fallback name. */ }
      }
      const name = basename(label.replaceAll('\\', '/'))
        .replace(/[\x00-\x1f\x7f]/g, '').slice(0, 180) || 'video';
      const {entry, duplicate} = jobs.add({id, name, bytes, fingerprint: hash.digest('hex'), createdAt: new Date().toISOString()});
      keep = !duplicate;
      if (keep) notify();
      send(res, duplicate ? 200 : 202, {...view(entry), duplicate});
    } catch {
      if (!res.destroyed) send(res, 400, {error: 'Upload could not be saved.'});
    } finally {
      uploading--;
      if (!keep) await rm(file, {force: true}).catch(() => {});
    }
  }
  return async (req, res) => {
    if (!timingSafeEqual(secretDigest(req.headers.authorization ?? ''), expected)) return send(res, 401, {error: 'Unauthorized'});
    try {
      const {pathname, searchParams} = new URL(req.url, 'http://cutline.local');
      if (req.method === 'POST' && pathname === '/v1/jobs') return await upload(req, res);
      if (req.method === 'GET' && pathname === '/v1/jobs') {
        const before = Number(searchParams.get('before') ?? Number.MAX_SAFE_INTEGER);
        if (!Number.isSafeInteger(before) || before < 1) return send(res, 400, {error: 'Invalid cursor'});
        const rows = jobs.list(before, 51);
        return send(res, 200, {jobs: rows.slice(0, 50).map(view), next: rows.length > 50 ? rows[49].seq : null});
      }
      if (req.method === 'GET' && pathname.startsWith('/v1/jobs/')) {
        const id = pathname.slice('/v1/jobs/'.length);
        const record = jobId.test(id) && jobs.get(id);
        if (record) return send(res, 200, {...view(record), report: record.result ? JSON.parse(record.result) : null});
      }
      return send(res, 404, {error: 'Job or route not found.'});
    } catch {
      if (!res.headersSent && !res.destroyed) send(res, 503, {error: 'Repository unavailable.'});
    }
  };
}
