import {openConnection, respondError} from '../_lib/instagram-connections.js';
import {configFromEnv, respond} from '../_lib/instagram.js';
import {reelStore} from '../_lib/reel-store.js';
import {publicJob} from '../_lib/reel-workflow.js';

// Posts the background worker is handling, and the 24-hour results it collected.
export default async function handler(req, res) {
  if (req.method !== 'GET') return respond(res, 405, {error: 'method_not_allowed'}, {Allow: 'GET'});
  try {
    const config = configFromEnv();
    if (!config) return respond(res, 503, {error: 'Instagram login is awaiting Meta app setup.'});
    const connection = await openConnection(req, config, new URL(req.url || '/', config.origin).searchParams.get('account'));
    const store = reelStore();
    if (!store) return respond(res, 200, {jobs: [], background: false});
    const [jobs, background] = await Promise.all([store.recent(connection.accountId), store.healthy()]);
    return respond(res, 200, {jobs: jobs.map(publicJob), background: background && Boolean(process.env.CRON_SECRET)});
  } catch (error) {
    return respondError(res, error, 'Could not load your posted Reels. Try again shortly.');
  }
}
