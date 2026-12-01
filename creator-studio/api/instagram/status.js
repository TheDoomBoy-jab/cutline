import {configFromEnv, validSession, respond, PUBLISH_SCOPE, INSIGHTS_SCOPE} from '../_lib/instagram.js';
import {reelStore} from '../_lib/reel-store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return respond(res, 405, {error: 'method_not_allowed'}, {Allow: 'GET'});
  try {
    const config = configFromEnv();
    if (!config) return respond(res, 200, {configured: false, connected: false});
    const session = validSession(req, config);
    const store = reelStore();
    const workflowConfigured = Boolean(store && process.env.CRON_SECRET);
    const canPublish = Boolean(session?.grantId && session.permissions?.includes(PUBLISH_SCOPE) && workflowConfigured);
    const workerOnline = canPublish && await store.healthy().catch(() => false);
    return respond(res, 200, {
      configured: true, connected: Boolean(session), workflowConfigured, canPublish, workerOnline,
      canTrack: Boolean(session?.permissions?.includes(INSIGHTS_SCOPE)),
      ...(session && {userId: session.userId, username: session.username, expiresAt: new Date(session.expiresAt).toISOString()}),
    });
  } catch {
    return respond(res, 503, {configured: false, error: 'instagram_configuration_invalid'});
  }
}
