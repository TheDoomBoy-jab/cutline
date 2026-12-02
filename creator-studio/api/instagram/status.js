import {configFromEnv, validSession, respond, publishScope, insightsScope} from '../_lib/instagram.js';
import {findInstagramAudio} from '../_lib/instagram-audio.js';
import {graphClient} from '../_lib/reel-workflow.js';
import {reelStore} from '../_lib/reel-store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return respond(res, 405, {error: 'method_not_allowed'}, {Allow: 'GET'});
  try {
    const config = configFromEnv();
    if (!config) return respond(res, 200, {configured: false, connected: false});
    const session = validSession(req, config);
    const params = new URL(req.url || '/', config.origin).searchParams;
    const canUseAudio = config.provider === 'facebook' && session?.permissions?.includes(publishScope(config.provider));
    if (params.get('action') === 'audio') {
      if (!canUseAudio) return respond(res, 403, {error:'Connect Instagram through Facebook to browse sounds.'});
      const type = params.get('type') || 'music';
      const query = (params.get('query') || '').trim();
      if (!['music','original_sound'].includes(type) || query.length > 200) {
        return respond(res, 400, {error:'Choose a sound type and enter up to 200 characters.'});
      }
      try {
        const graph = graphClient(session.token, undefined, config.provider);
        return respond(res, 200, {tracks:await findInstagramAudio(graph, session.userId, type, query)});
      } catch {
        return respond(res, 502, {error:'Instagram could not load sounds. Try again or publish with your video’s audio.'});
      }
    }
    const store = reelStore();
    const workflowConfigured = Boolean(store && process.env.CRON_SECRET);
    const canPublish = Boolean(session?.grantId && session.permissions?.includes(publishScope(config.provider)) && workflowConfigured);
    const workerOnline = canPublish && await store.healthy().catch(() => false);
    return respond(res, 200, {
      configured: true, nativeAudio: config.provider === 'facebook', canUseAudio:Boolean(canUseAudio), connected: Boolean(session), workflowConfigured, canPublish, workerOnline,
      canTrack: Boolean(session?.permissions?.includes(insightsScope(config.provider))),
      ...(session && {userId: session.userId, username: session.username, expiresAt: new Date(session.expiresAt).toISOString()}),
    });
  } catch {
    return respond(res, 503, {configured: false, error: 'instagram_configuration_invalid'});
  }
}
