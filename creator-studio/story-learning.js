// Remembers which story shape each posted Reel used, and how that Reel did,
// so the Story structure step can suggest the shapes that hold viewers on the
// creator's own account. Kept in this browser only.

const EXPORTS_KEY = 'cutline-story-exports';
const TAGS_KEY = 'cutline-story-tags';

function read(storage, key, fallback) {
  try { const value = JSON.parse(storage?.getItem(key) || 'null'); return value ?? fallback; } catch { return fallback; }
}
function write(storage, key, value) {
  try { storage?.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked: learning is optional */ }
}

/** Instagram reports average watch time in milliseconds and skip rate in percent. */
export function readReelOutcome(metrics = {}) {
  const watch = Number(metrics?.media_reel_avg_watch_time);
  const skip = Number(metrics?.media_reel_skip_rate);
  return {
    avgWatchSeconds: Number.isFinite(watch) && watch >= 0 ? Math.round((watch > 120 ? watch / 1000 : watch) * 10) / 10 : null,
    skipRate: Number.isFinite(skip) && skip >= 0 ? Math.round((skip <= 1 ? skip * 100 : skip) * 10) / 10 : null,
  };
}

export function recordShapeExport(patternId, storage = globalThis.localStorage, now = Date.now()) {
  if (!patternId) return;
  const list = read(storage, EXPORTS_KEY, []).filter(e => e && e.patternId);
  list.push({patternId, at: now});
  write(storage, EXPORTS_KEY, list.slice(-30));
}

/** The shape of the last export made up to 14 days before a Reel was published. */
export function guessShapeForReel(publishedDate, storage = globalThis.localStorage) {
  const published = Date.parse(publishedDate || '');
  if (!Number.isFinite(published)) return null;
  const endOfDay = published + 86400000;
  const candidates = read(storage, EXPORTS_KEY, [])
    .filter(e => e?.patternId && e.at <= endOfDay && endOfDay - e.at <= 14 * 86400000)
    .sort((a, b) => b.at - a.at);
  return candidates[0]?.patternId || null;
}

export function readShapeTags(storage = globalThis.localStorage) {
  const tags = read(storage, TAGS_KEY, {});
  return tags && typeof tags === 'object' && !Array.isArray(tags) ? tags : {};
}

export function tagReelShape(mediaId, patternId, metrics, storage = globalThis.localStorage, now = Date.now()) {
  if (!mediaId) return readShapeTags(storage);
  const tags = readShapeTags(storage);
  if (!patternId) delete tags[mediaId];
  else tags[mediaId] = {patternId, ...readReelOutcome(metrics), taggedAt: now};
  write(storage, TAGS_KEY, tags);
  return tags;
}

/** Keeps a tagged Reel's numbers fresh when its insights are read again. */
export function refreshReelOutcome(mediaId, metrics, storage = globalThis.localStorage) {
  const tags = readShapeTags(storage);
  if (!tags[mediaId] || !metrics) return tags;
  tags[mediaId] = {...tags[mediaId], ...readReelOutcome(metrics)};
  write(storage, TAGS_KEY, tags);
  return tags;
}
