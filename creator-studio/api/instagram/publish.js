import {configFromEnv,validSession,postFromSameOrigin,isPublicHttpsUrl,readJsonBody,getJson,respond} from '../_lib/instagram.js';

const GRAPH_BASE = 'https://graph.instagram.com/v22.0';

export default async function handler(req, res) {
  let config;
  try { config = configFromEnv(); } catch { return respond(res, 503, { error: 'instagram_configuration_invalid' }); }
  if (!config) return respond(res, 503, { error: 'instagram_not_configured' });
  if (!postFromSameOrigin(req, config)) return respond(res, 403, { error: 'invalid_origin' });

  const session = validSession(req, config);
  if (!session) return respond(res, 401, { error: 'instagram_not_connected' });

  let body;
  try { body = await readJsonBody(req); } catch { return respond(res, 400, { error: 'invalid_json' }); }

  if (body?.confirmed !== true) return respond(res, 400, { error: 'explicit_confirmation_required' });
  if (!isPublicHttpsUrl(body?.videoUrl)) return respond(res, 400, { error: 'public_https_video_url_required' });
  const caption = typeof body?.caption === 'string' ? body.caption.slice(0, 2200) : '';
  const shareToFeed = body?.shareToFeed !== false;

  try {
    const createParams = new URLSearchParams({
      media_type: 'REELS',
      video_url: body.videoUrl,
      caption,
      share_to_feed: String(shareToFeed),
    });
    const created = await getJson(`${GRAPH_BASE}/${encodeURIComponent(session.userId)}/media`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.token}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: createParams,
    });
    const containerId = created?.id;
    if (!containerId) throw Error('Container creation failed');

    let ready = false;
    for (let attempt = 0; attempt < 5; attempt++) {
      const status = await getJson(`${GRAPH_BASE}/${encodeURIComponent(containerId)}?fields=status_code`, {
        headers: { Authorization: `Bearer ${session.token}` },
      });
      if (status?.status_code === 'FINISHED') { ready = true; break; }
      if (status?.status_code === 'ERROR' || status?.status_code === 'EXPIRED') {
        throw Error(`Container status ${status.status_code}`);
      }
      await new Promise(resolve => setTimeout(resolve, 1200));
    }
    if (!ready) return respond(res, 202, { pending: true, containerId, username: session.username });

    const publishParams = new URLSearchParams({ creation_id: String(containerId) });
    const published = await getJson(`${GRAPH_BASE}/${encodeURIComponent(session.userId)}/media_publish`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.token}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: publishParams,
    });
    return respond(res, 200, {
      published: true,
      mediaId: published?.id ?? null,
      containerId,
      username: session.username,
    });
  } catch (error) {
    return respond(res, 502, { error: 'instagram_publish_failed', message: error.message });
  }
}
