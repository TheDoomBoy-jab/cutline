function optionalWhole(raw) {
  if (raw === '' || raw === null || raw === undefined) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return null;
  return n;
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
  const reach = optionalWhole(metrics?.reach);
  const plays = optionalWhole(metrics?.views ?? metrics?.plays);
  const saves = optionalWhole(metrics?.saved ?? metrics?.saves);
  const shares = optionalWhole(metrics?.shares);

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
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(',').map(c => c.trim());
    const obj = Object.fromEntries(headers.map((h, idx) => [h, cells[idx] ?? '']));
    const hours = Number(obj.hours || 24);
    if (!Number.isFinite(hours) || hours <= 0) continue;
    rows.push(normalizePlatformOutcome({
      mediaId: obj.media_id || obj.id || '',
      publishedDate: obj.published_date || obj.date || '',
      hours,
      source: 'csv-import',
      metrics: {
        reach: obj.reach,
        plays: obj.plays ?? obj.views,
        saves: obj.saves ?? obj.saved,
        shares: obj.shares,
      },
    }));
  }
  if (!rows.length) throw Error('No valid result rows found in CSV.');
  return rows;
}

/**
 * Links a published Instagram Reel to the most recent matching exported saved version.
 */
export function matchPublishedReelToExport(exportsLog = [], {publishedDate = '', caption = '', withinHours = 72} = {}) {
  if (!Array.isArray(exportsLog) || !exportsLog.length) return null;
  const pubMs = publishedDate ? Date.parse(publishedDate) : Date.now();
  const windowMs = withinHours * 3_600_000;
  const candidates = exportsLog
    .filter(entry => {
      const expMs = Date.parse(entry?.exportedAt || '');
      if (!Number.isFinite(expMs)) return false;
      if (Number.isFinite(pubMs)) {
        return expMs <= pubMs + 3_600_000 && (pubMs - expMs) <= windowMs;
      }
      return true;
    })
    .sort((a, b) => Date.parse(b.exportedAt) - Date.parse(a.exportedAt));
  return candidates[0] || null;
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
