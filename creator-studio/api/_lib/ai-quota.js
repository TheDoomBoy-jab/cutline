// Daily allowance for the AI calls that Cutline pays for (the no-key chat and
// server captions). Anyone can call those endpoints, because the chat's router
// URL is public in agent-manifest.json, so every call is counted against:
//   - a per-visitor daily allowance (per IP address, or per signed-in account),
//   - a short burst limit per visitor (per minute),
//   - a global daily cap for the whole site.
// Counters live in memory, and also in Supabase when the service key and the
// cutline_ai_quota migration are present, so the cap holds across instances.
// The hard stop is still the quota set on the Gemini key itself in Google Cloud.
import {createHash} from 'node:crypto';

const MINUTE = 60_000;
const int = (value, fallback, min = 1) => {
  const n = Number(value);
  return Number.isInteger(n) && n >= min ? n : fallback;
};

export function quotaConfig(env = process.env) {
  return {
    perVisitor: int(env.CUTLINE_AI_DAILY_PER_VISITOR, 40),
    perAccount: int(env.CUTLINE_AI_DAILY_PER_ACCOUNT, 120),
    global: int(env.CUTLINE_AI_DAILY_GLOBAL, 800),
    perMinute: int(env.CUTLINE_AI_PER_MINUTE, 10),
    salt: env.CUTLINE_VAULT_KEY || env.GEMINI_API_KEY || 'cutline',
    db: dbConfig(env),
  };
}

function dbConfig(env) {
  if (env.CUTLINE_AI_QUOTA_DB === 'off') return null;
  const url = env.CUTLINE_SUPABASE_URL?.trim().replace(/\/$/, '');
  const serviceKey = env.CUTLINE_SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || !serviceKey) return null;
  return {url, serviceKey};
}

/** The visitor's address as Vercel's edge saw it. Vercel overwrites these headers. */
export function clientAddress(req) {
  const h = req.headers || {};
  const first = value => String(value || '').split(',')[0].trim();
  return first(h['x-vercel-forwarded-for']) || first(h['x-real-ip'])
    || first(h['x-forwarded-for']) || req.socket?.remoteAddress || 'unknown';
}

export const QUOTA_MESSAGES = Object.freeze({
  visitor: 'Today’s free AI allowance on Cutline is used up for your connection. To keep going, add your own key in ⚙ AI model settings: it goes straight to your provider, never to Cutline’s server. The free allowance resets at midnight UTC.',
  global: 'Cutline’s shared free AI allowance for today is used up. To keep going, add your own key in ⚙ AI model settings: it goes straight to your provider, never to Cutline’s server. The free allowance resets at midnight UTC.',
  burst: 'You’re sending AI requests very quickly. Wait a minute and try again, or add your own key in ⚙ AI model settings.',
  busy: 'Cutline’s free AI is busy right now. Try again shortly, or add your own key in ⚙ AI model settings.',
});

export function createQuota({env = process.env, now = Date.now, request = (...a) => fetch(...a)} = {}) {
  const visitors = new Map();
  let global = {day: '', used: 0};
  let dbDownUntil = 0;

  const dayOf = time => new Date(time).toISOString().slice(0, 10);
  const secondsToMidnight = time => Math.max(60, Math.ceil((86_400_000 - (time % 86_400_000)) / 1000));

  async function takeInDb(cfg, id, day, cost, limit) {
    if (!cfg.db || now() < dbDownUntil) return null;
    try {
      const res = await request(`${cfg.db.url}/rest/v1/rpc/cutline_ai_quota_take`, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(3000),
        headers: {apikey: cfg.db.serviceKey, Authorization: `Bearer ${cfg.db.serviceKey}`, 'Content-Type': 'application/json'},
        body: JSON.stringify({p_client: id, p_day: day, p_cost: cost, p_client_limit: limit, p_global_limit: cfg.global}),
      });
      if (!res.ok) throw Error(`quota rpc ${res.status}`);
      const verdict = await res.json();
      return ['ok', 'client', 'global'].includes(verdict) ? verdict : null;
    } catch {
      dbDownUntil = now() + 10 * MINUTE; // fall back to memory counters for a while
      return null;
    }
  }

  /**
   * Count one AI call. `account` is a signed-in user's id, when there is one.
   * Returns {ok:true} or {ok:false, reason, retryAfter} with reason visitor|global|burst|busy.
   */
  async function take(req, {account = null, cost = 1} = {}) {
    const cfg = quotaConfig(env);
    const time = now();
    const day = dayOf(time);
    const who = account ? `user:${account}` : `ip:${clientAddress(req)}`;
    const id = createHash('sha256').update(`${cfg.salt}|${who}`).digest('base64url').slice(0, 32);
    const limit = account ? cfg.perAccount : cfg.perVisitor;

    if (global.day !== day) { global = {day, used: 0}; visitors.clear(); }
    let slot = visitors.get(id);
    if (!slot) {
      if (visitors.size >= 50_000) return {ok: false, reason: 'busy', retryAfter: 60};
      slot = {used: 0, minute: time, inMinute: 0};
      visitors.set(id, slot);
    }
    if (time - slot.minute >= MINUTE) { slot.minute = time; slot.inMinute = 0; }
    if (slot.inMinute + cost > cfg.perMinute) return {ok: false, reason: 'burst', retryAfter: 60};
    // Reserve the burst slot before waiting on the database, so requests sent at
    // the same moment can't all pass the check above. A refused call gives it back.
    slot.inMinute += cost;
    const minute = slot.minute;
    const refuse = reason => {
      if (slot.minute === minute) slot.inMinute -= cost;
      return {ok: false, reason, retryAfter: untilMidnight};
    };

    const untilMidnight = secondsToMidnight(time);
    const verdict = await takeInDb(cfg, id, day, cost, limit);
    if (verdict === 'client') return refuse('visitor');
    if (verdict === 'global') return refuse('global');
    if (verdict !== 'ok') {
      if (global.used + cost > cfg.global) return refuse('global');
      if (slot.used + cost > limit) return refuse('visitor');
    }
    global.used += cost;
    slot.used += cost;
    return {ok: true};
  }

  return {take};
}

export const quota = createQuota();
