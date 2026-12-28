import {beginLogin} from '../_lib/instagram-connections.js';
import {configFromEnv, redirect, respond} from '../_lib/instagram.js';

// Signing in to Cutline with Instagram. Adding an account to a vault starts from
// account-reels.js instead, because only that request can prove whose vault it is.
export default function handler(req, res) {
  if (req.method !== 'GET') return respond(res, 405, {error:'method_not_allowed'}, {Allow:'GET'});
  try {
    const config = configFromEnv();
    if (!config) return respond(res, 503, {error:'instagram_not_configured'});
    const login = beginLogin(req, config);
    return redirect(res, login.url, [login.cookie]);
  } catch {
    return respond(res, 503, {error:'instagram_configuration_invalid'});
  }
}
