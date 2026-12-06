function optionalWhole(raw) {
  if (raw === '' || raw === null || raw === undefined) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return null;
  return n;
}

function parseCsvLine(line) {
  const cells = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

/**
 * Reconciles platform/Instagram Insights metrics onto a version outcome record
 * without ever turning missing fields into false zeroes.
 */
export function normalizePlatformOutcome({
  mediaId = '',
  permalink = '',
  publishedDate = '',
  metrics = {},
  source = 'instagram-insights',
  hours = null,
} = {}) {
  const reach = optionalWhole(metrics?.media_reach ?? metrics?.accounts_reached ?? metrics?.reach);
  const plays = optionalWhole(metrics?.media_views ?? metrics?.views ?? metrics?.plays);
  const saves = optionalWhole(metrics?.media_saved ?? metrics?.saved ?? metrics?.saves);
  const shares = optionalWhole(metrics?.media_shares ?? metrics?.shares);

  let computedHours = Number(hours);
  if (!Number.isFinite(computedHours) || computedHours <= 0) {
    const pubMs = publishedDate ? Date.parse(publishedDate) : NaN;
    computedHours = Number.isFinite(pubMs)
      ? Math.max(0.5, Number(((Date.now() - pubMs) / 3_600_000).toFixed(1)))
      : 24;
  }

  return {
    source,
    mediaId: String(mediaId || '').trim() || null,
    permalink: String(permalink || '').trim() || null,
    publishedDate: String(publishedDate || '').trim() || null,
    hours: computedHours,
    reach,
    plays,
    saves,
    shares,
    recordedAt: new Date().toISOString(),
  };
}

export function parseVersionResultsCsv(text) {
  const lines = String(text || '').trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) throw Error('CSV needs a header row and at least one result row.');
  const headers = parseCsvLine(lines[0]).map(h => h.toLowerCase().replace(/\s+/g, '_'));
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    const obj = Object.fromEntries(headers.map((h, idx) => [h, cells[idx] ?? '']));
    const rawHours = obj.hours ?? obj.hours_since_post ?? obj.age_hours ?? '';
    const pubDate = obj.published_date ?? obj.date ?? '';
    const parsedHours = rawHours === '' ? NaN : Number(rawHours);
    if (rawHours !== '' && (!Number.isFinite(parsedHours) || parsedHours <= 0)) continue;
    rows.push(normalizePlatformOutcome({
      mediaId: obj.media_id || obj.id || '',
      publishedDate: pubDate,
      hours: Number.isFinite(parsedHours) ? parsedHours : null,
      source: 'csv-import',
      metrics: {
        media_reach: obj.media_reach ?? obj.accounts_reached ?? obj.reach,
        media_views: obj.media_views ?? obj.views ?? obj.plays,
        media_saved: obj.media_saved ?? obj.saved ?? obj.saves,
        media_shares: obj.media_shares ?? obj.shares,
      },
    }));
  }
  if (!rows.length) throw Error('No valid result rows found in CSV.');
  return rows;
}

/**
 * Links a published Instagram Reel strictly by exact exported-file SHA-256 fingerprint
 * (or pre-linked mediaId / Cutline export hash in caption), never guessing by publish date.
 */
export function matchPublishedReelToExport(exportsLog = [], {outputHash = '', mediaId = '', caption = ''} = {}) {
  if (!Array.isArray(exportsLog) || !exportsLog.length) return null;
  const cleanHash = String(outputHash || '').trim().toLowerCase();
  if (cleanHash) {
    const exact = exportsLog.find(entry => String(entry?.outputHash || '').trim().toLowerCase() === cleanHash);
    if (exact) return exact;
  }
  const cleanMedia = String(mediaId || '').trim();
  if (cleanMedia) {
    const byMedia = exportsLog.find(entry => entry?.mediaId && String(entry.mediaId) === cleanMedia);
    if (byMedia) return byMedia;
  }
  const tagMatch = String(caption || '').match(/cutline:([a-f0-9]{12,64})/i)?.[1]?.toLowerCase();
  if (tagMatch) {
    const byTag = exportsLog.find(entry => String(entry?.outputHash || '').toLowerCase().startsWith(tagMatch));
    if (byTag) return byTag;
  }
  return null;
}

/**
 * Compares versions ONLY at matched measurement ages and preserves missing fields.
 */
export function compareMatchedAgeVersions(versions = []) {
  const withOutcomes = versions
    .map(v => ({name: v.name, id: v.id, latest: v.outcomes?.at(-1) || null}))
    .filter(v => v.latest);
  if (withOutcomes.length < 2) {
    return {comparable: false, summary: 'Record results on at least two saved versions to compare.'};
  }
  const ages = withOutcomes.map(v => Number(v.latest.hours) || 0);
  const minAge = Math.min(...ages);
  const maxAge = Math.max(...ages);
  const ageSpread = maxAge - minAge;
  const matched = ageSpread <= Math.max(6, minAge * 0.35);

  const lines = withOutcomes.map(v => {
    const o = v.latest;
    const reachStr = o.reach === null ? 'missing reach' : `${o.reach} reach`;
    const saveShare = o.reach && o.saves !== null && o.shares !== null
      ? ` (${(((o.saves + o.shares) / o.reach) * 100).toFixed(1)}% saves+shares)`
      : '';
    return `${v.name} (${o.hours}h): ${reachStr}${saveShare}`;
  });

  return {
    comparable: matched,
    summary: matched
      ? `Matched-age comparison (~${Math.round((minAge + maxAge) / 2)}h): ${lines.join(' vs ')}.`
      : `Age mismatch (${minAge}h vs ${maxAge}h — wait until versions reach the same age before comparing): ${lines.join(' · ')}.`,
  };
}
