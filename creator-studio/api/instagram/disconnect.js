import {configFromEnv, postFromSameOrigin, clearSessionCookie, respond, validSession} from '../_lib/instagram.js';
import {reelStore} from '../_lib/reel-store.js';

export default async function handler(req, res) {
  try {
    const config = configFromEnv();
    if (!config) return respond(res, 503, {error: 'instagram_not_configured'});
    if (!postFromSameOrigin(req, config)) return respond(res, 403, {error: 'request_not_allowed'});
    const session = validSession(req, config);
    if (session?.grantId) {
      const store = reelStore();
      if (!store) return respond(res, 503, {error: 'disconnect_not_confirmed'});
      await store.revoke(session.grantId, Math.ceil((session.expiresAt - Date.now()) / 1000));
    }
    return respond(res, 200, {connected: false}, {'Set-Cookie': clearSessionCookie()});
  } catch {
    return respond(res, 503, {error: 'disconnect_not_confirmed'});
  }
}
