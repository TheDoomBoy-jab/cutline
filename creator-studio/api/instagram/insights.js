import {configFromEnv,validSession,getJson,respond} from '../_lib/instagram.js';

const GRAPH_BASE = 'https://graph.instagram.com/v22.0';

export default async function handler(req, res) {
  if (req.method !== 'GET') return respond(res, 405, { error: 'method_not_allowed' }, { Allow: 'GET' });
  let config;
  try { config = configFromEnv(); } catch { return respond(res, 503, { error: 'instagram_configuration_invalid' }); }
  if (!config) return respond(res, 503, { error: 'instagram_not_configured' });

  const session = validSession(req, config);
  if (!session) return respond(res, 401, { error: 'instagram_not_connected' });

  try {
    const profile = await getJson(
      `${GRAPH_BASE}/${encodeURIComponent(session.userId)}?fields=username,followers_count`,
      { headers: { Authorization: `Bearer ${session.token}` } }
    );
    const mediaList = await getJson(
      `${GRAPH_BASE}/${encodeURIComponent(session.userId)}/media?fields=id,caption,media_type,timestamp,permalink&limit=8`,
      { headers: { Authorization: `Bearer ${session.token}` } }
    );
    const items = Array.isArray(mediaList?.data) ? mediaList.data : [];
    const followers = Number(profile?.followers_count) || 0;
    const posts = [];

    for (const item of items.slice(0, 6)) {
      const metrics = {};
      try {
        const insights = await getJson(
          `${GRAPH_BASE}/${encodeURIComponent(item.id)}/insights?metric=reach,saved,shares,views`,
          { headers: { Authorization: `Bearer ${session.token}` } }
        );
        for (const entry of insights?.data ?? []) {
          const val = entry?.values?.[0]?.value;
          if (Number.isFinite(Number(val))) metrics[entry.name] = Number(val);
        }
      } catch {
        // Older or unsupported media types may omit certain insight metrics.
      }
      posts.push({
        id: String(item.id),
        mediaType: item.media_type ?? 'REEL',
        timestamp: item.timestamp ?? null,
        permalink: item.permalink ?? null,
        captionPreview: typeof item.caption === 'string' ? item.caption.slice(0, 80) : '',
        metrics,
      });
    }

    return respond(res, 200, {
      username: profile?.username ?? session.username,
      followers,
      posts,
    });
  } catch (error) {
    return respond(res, 502, { error: 'instagram_insights_failed', message: error.message });
  }
}
