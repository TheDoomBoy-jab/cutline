import {createHash, timingSafeEqual} from 'node:crypto';
import {configFromEnv, respond} from '../_lib/instagram.js';
import {reelStore} from '../_lib/reel-store.js';
import {advanceReel} from '../_lib/reel-workflow.js';

const digest = value => createHash('sha256').update(value).digest();

export default async function handler(req, res) {
  if (req.method !== 'GET') return respond(res, 405, {error: 'method_not_allowed'}, {Allow: 'GET'});
  const secret = process.env.CRON_SECRET;
  if (!secret || !timingSafeEqual(digest(req.headers.authorization ?? ''), digest('Bearer ' + secret))) {
    return respond(res, 401, {error: 'unauthorized'});
  }
  try {
    const config = configFromEnv();
    const store = reelStore();
    if (!config || !store) return respond(res, 503, {error: 'reel_worker_not_configured'});
    const jobs = await store.due(Date.now());
    const results = await Promise.allSettled(jobs.map(job => advanceReel(job, store, config)));
    const retrying = results.filter(result => result.status === 'rejected').length;
    if (!retrying) await store.heartbeat();
    return respond(res, retrying ? 503 : 200, {checked: jobs.length, retrying});
  } catch {
    return respond(res, 503, {error: 'reel_workflow_unavailable'});
  }
}
