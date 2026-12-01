import discoverReels from '../_lib/windsor-reels.js';
import {respond} from '../_lib/instagram.js';
import {getWindsorKey, VaultError} from '../_lib/vault.js';

const metrics = ['media_views', 'media_reach', 'media_like_count', 'media_comments_count', 'media_shares', 'media_saved',
  'media_reel_avg_watch_time', 'media_reel_skip_rate', 'media_reel_total_watch_time'];

export default async function handler(req, res) {
  if (req.body?.action === 'discover') return discoverReels(req,res);
  if (req.method !== 'POST') return respond(res, 405, {error: 'Use POST.'}, {Allow:'POST'});
  let key;
  try { key = await getWindsorKey(req); }
  catch (error) {
    return respond(res, error instanceof VaultError ? error.status : 502, {error:error instanceof VaultError ? error.message : 'Vault unavailable.'});
  }
  const {mediaId, publishedDate} = req.body || {};
  if (!key) return respond(res, 401, {error: 'Enter a Windsor API key.'});
  if (typeof mediaId !== 'string' || !/^\d{8,24}$/.test(mediaId) ||
      typeof publishedDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(publishedDate) ||
      !Number.isFinite(Date.parse(publishedDate)) || new Date(publishedDate).toISOString().slice(0, 10) !== publishedDate) {
    return respond(res, 400, {error: 'Enter a valid Reel media ID and publish date.'});
  }

  const url = new URL('https://connectors.windsor.ai/instagram');
  url.search = new URLSearchParams({
    api_key: key,
    fields: ['media_id', 'media_caption', 'media_permalink', ...metrics].join(','),
    date_from: publishedDate,
    date_to: publishedDate,
    filter: JSON.stringify([['media_id', 'eq', mediaId]]),
  }).toString();

  try {
    const upstream = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(12000)});
    if ([401, 403].includes(upstream.status)) {
      return respond(res, 403, {error:'Windsor denied access. Check the key and connected Instagram account.'});
    }
    if (upstream.status === 429) return respond(res, 429, {error:'Windsor is rate limiting requests. Try again shortly.'});
    if (!upstream.ok) return respond(res, 502, {error:'Windsor could not load the insights.'});
    const body = await upstream.json();
    if (body.status === 'pending') return respond(res, 202, {status:'pending'});
    if (!Array.isArray(body.data)) return respond(res, 502, {error:'Windsor did not return a report.'});
    const row = body.data.find(item => item?.media_id === mediaId);
    if (!row) return respond(res, 200, {status:'empty'});
    return respond(res, 200, {
      status: 'ready',
      fetchedAt: new Date().toISOString(),
      caption: typeof row.media_caption === 'string' ? row.media_caption : '',
      permalink: typeof row.media_permalink === 'string' &&
        /^https:\/\/(www\.)?instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(row.media_permalink) ? row.media_permalink : '',
      metrics: Object.fromEntries(metrics.map(field => [
        field, Number.isFinite(row[field]) && row[field] >= 0 &&
          (field !== 'media_reel_skip_rate' || row[field] <= 1) ? row[field] : null,
      ])),
    });
  } catch {
    return respond(res, 502, {error:'Could not reach Windsor. Try again shortly.'});
  }
}
