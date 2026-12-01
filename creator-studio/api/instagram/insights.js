import {configFromEnv, validSession, respond} from '../_lib/instagram.js';
import {reelStore} from '../_lib/reel-store.js';
import {publicJob} from '../_lib/reel-workflow.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return respond(res, 405, {error: 'method_not_allowed'}, {Allow: 'GET'});
  try {
    const config = configFromEnv();
    const store = reelStore();
    if (!config || !store) return respond(res, 503, {error: 'reel_worker_not_configured'});
    const session = validSession(req, config);
    if (!session) return respond(res, 401, {error: 'instagram_not_connected'});
    const jobs = await store.recent(session.userId);
    return respond(res, 200, {jobs: jobs.map(publicJob)});
  } catch {
    return respond(res, 503, {error: 'reel_workflow_unavailable'});
  }
}
