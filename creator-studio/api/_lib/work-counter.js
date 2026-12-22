// Adds one finished video to the daily totals in Supabase (migration 202612230001).
// Only totals are stored: no address, account, file name or visitor id.
import {respond, readJsonBody, postFromSameOrigin} from './instagram.js';
import {vaultConfig} from './vault.js';
import {clientAddress} from './ai-quota.js';

const EVENTS = new Set(['export', 'sample_export', 'merge']);
const HOUR = 3_600_000;
const PER_HOUR = 60;

export function createWorkCounter({env = process.env, now = Date.now, request = (...a) => fetch(...a)} = {}) {
  // Addresses stay in this instance's memory for at most an hour, only to stop floods.
  let hour = -1;
  const visitors = new Map();

  function allowed(req) {
    const current = Math.floor(now() / HOUR);
    if (current !== hour) { hour = current; visitors.clear(); }
    const who = clientAddress(req);
    const used = visitors.get(who) || 0;
    if (used >= PER_HOUR || (!used && visitors.size >= 20_000)) return false;
    visitors.set(who, used + 1);
    return true;
  }

  return async function handleFinished(req, res) {
    if (req.method !== 'POST') return respond(res, 405, {error: 'Use POST.'}, {Allow: 'POST'});
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    if (!host || !postFromSameOrigin(req, {origin: `https://${host}`})) return respond(res, 403, {error: 'Cross-origin requests are not allowed.'});
    let body;
    try { body = await readJsonBody(req, 512); } catch { return respond(res, 400, {error: 'Invalid count.'}); }
    if (!EVENTS.has(body?.event) || !Number.isFinite(body.seconds) || body.seconds < 0 || typeof body.first !== 'boolean') {
      return respond(res, 400, {error: 'Invalid count.'});
    }
    // Preview and local copies must not add to the real totals.
    const config = env.VERCEL_ENV === 'production' ? vaultConfig(env) : null;
    if (!config) return respond(res, 503, {error: 'Counting is not set up here.'});
    if (!allowed(req)) return respond(res, 429, {error: 'Too many counts.'}, {'Retry-After': '3600'});
    try {
      const saved = await request(`${config.url}/rest/v1/rpc/cutline_count_finished`, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
        headers: {apikey: config.publishableKey, 'Content-Type': 'application/json'},
        body: JSON.stringify({p_event: body.event, p_seconds: Math.min(body.seconds, 3600), p_first: body.first}),
      });
      if (!saved.ok) throw Error(`count rpc ${saved.status}`);
      return respond(res, 200, {counted: true});
    } catch (error) {
      console.warn('finished-work counter:', error.message);
      return respond(res, 502, {error: 'Could not save the count.'});
    }
  };
}

export default createWorkCounter();
