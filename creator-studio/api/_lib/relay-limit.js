// Per-visitor and site-wide limits for the /api/drive-file relay, whose traffic
// Cutline pays for. Runs on the Edge, so it uses no Node modules.
// Counters live in this instance's memory: they slow abuse down but are not an
// exact site-wide total, because Vercel can run several instances at once.
const WINDOW = 10 * 60_000;
const DAY = 86_400_000;
const MAX_VISITORS = 20_000;

const int = (value, fallback) => {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
};

export function relayLimitConfig(env = globalThis.process?.env || {}) {
  return {
    perWindow: int(env.CUTLINE_RELAY_FILES_PER_10_MIN, 120), // two full 60-clip folders
    visitorBytes: int(env.CUTLINE_RELAY_DAILY_GB_PER_VISITOR, 10) * 1e9,
    globalBytes: int(env.CUTLINE_RELAY_DAILY_GB_GLOBAL, 40) * 1e9,
  };
}

/** The visitor's address as Vercel's edge saw it. Vercel overwrites these headers. */
function visitorOf(headers) {
  const first = name => (headers.get(name) || '').split(',')[0].trim();
  return first('x-vercel-forwarded-for') || first('x-real-ip') || first('x-forwarded-for') || 'unknown';
}

export function createRelayLimit({env, now = Date.now} = {}) {
  const visitors = new Map();
  let day = -1;
  let globalBytes = 0;

  const untilMidnight = time => Math.max(60, Math.ceil((DAY - (time % DAY)) / 1000));

  function slotFor(req, time) {
    const today = Math.floor(time / DAY);
    if (today !== day) { day = today; globalBytes = 0; visitors.clear(); }
    const who = visitorOf(req.headers);
    let slot = visitors.get(who);
    if (!slot) {
      if (visitors.size >= MAX_VISITORS) return null;
      visitors.set(who, slot = {windowStart: time, files: 0, bytes: 0});
    }
    if (time - slot.windowStart >= WINDOW) { slot.windowStart = time; slot.files = 0; }
    return slot;
  }

  const daily = (cfg, slot, extra, time) => {
    if (slot.bytes + extra > cfg.visitorBytes) return {ok: false, reason: 'visitor', retryAfter: untilMidnight(time)};
    if (globalBytes + extra > cfg.globalBytes) return {ok: false, reason: 'global', retryAfter: untilMidnight(time)};
    return null;
  };

  return {
    /** Count one download before anything is fetched. */
    start(req) {
      const cfg = relayLimitConfig(env);
      const time = now();
      const slot = slotFor(req, time);
      if (!slot) return {ok: false, reason: 'global', retryAfter: 600};
      const spent = daily(cfg, slot, 1, time);
      if (spent) return spent;
      if (slot.files >= cfg.perWindow) {
        return {ok: false, reason: 'burst', retryAfter: Math.max(1, Math.ceil((slot.windowStart + WINDOW - time) / 1000))};
      }
      slot.files++;
      return {ok: true};
    },
    /** Reserve the bytes of a file before it is streamed (or as each part arrives). */
    addBytes(req, bytes) {
      const time = now();
      const slot = slotFor(req, time);
      if (!slot) return {ok: false, reason: 'global', retryAfter: 600};
      const spent = daily(relayLimitConfig(env), slot, bytes, time);
      if (spent) return spent;
      slot.bytes += bytes;
      globalBytes += bytes;
      return {ok: true};
    },
  };
}

export const RELAY_MESSAGES = Object.freeze({
  burst: 'Too many downloads in a short time. Wait a few minutes and try again, or download the files and choose them from your device.',
  visitor: 'You have reached today’s limit for link downloads. Download the files and choose them from your device instead. The limit resets at midnight UTC.',
  global: 'Cutline’s link downloads are at their limit for today. Download the files and choose them from your device instead.',
});

export const relayLimit = createRelayLimit();
