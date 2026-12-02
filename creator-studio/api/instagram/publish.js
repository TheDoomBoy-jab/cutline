import {createHash} from 'node:crypto';
import {configFromEnv, validSession, postFromSameOrigin, isPublicHttpsUrl, readJsonBody, respond, seal, publishScope, insightsScope} from '../_lib/instagram.js';
import {audioConfiguration} from '../_lib/instagram-audio.js';
import {normalizePublishedEdit} from '../../published-edit.js';
import {reelStore} from '../_lib/reel-store.js';
import {graphClient, publicJob} from '../_lib/reel-workflow.js';

export default async function handler(req, res) {
  try {
    const config = configFromEnv();
    if (!config) return respond(res, 503, {error: 'instagram_not_configured'});
    if (!postFromSameOrigin(req, config)) return respond(res, 403, {error: 'invalid_origin'});
    const session = validSession(req, config);
    if (!session) return respond(res, 401, {error: 'instagram_not_connected'});
    const store = reelStore();
    if (!store || !process.env.CRON_SECRET) return respond(res, 503, {error: 'reel_worker_not_configured'});
    if (!session.grantId || !session.permissions?.includes(publishScope(config.provider))) return respond(res, 409, {error: 'reconnect_instagram'});

    let body;
    try { body = await readJsonBody(req); }
    catch { return respond(res, 400, {error: 'invalid_json'}); }
    if (body?.confirmed !== true || body.account !== session.username) {
      return respond(res, 400, {error: 'review_connected_account_again'});
    }
    if (typeof body.videoUrl !== 'string' || body.videoUrl.length > 4096 || !isPublicHttpsUrl(body.videoUrl)) {
      return respond(res, 400, {error: 'public_https_video_url_required'});
    }
    const videoUrl = new URL(body.videoUrl);
    videoUrl.hash = '';
    const caption = typeof body.caption === 'string' ? body.caption.slice(0, 2200) : '';
    const shareToFeed = body.shareToFeed !== false;
    const edit = normalizePublishedEdit(body.edit);
    if (body.edit && !edit) return respond(res, 400, {error: 'invalid_export_receipt'});

    if (edit && !session.permissions?.includes(insightsScope(config.provider))) {
      return respond(res, 403, {error: 'instagram_insights_permission_required'});
    }
    const audio = body.audio == null ? null : audioConfiguration(body.audio);
    if (body.audio != null && (!audio || config.provider !== 'facebook')) {
      return respond(res, 400, {error:'instagram_audio_unavailable'});
    }
    const owner = session.userId;
    const id = createHash('sha256').update(JSON.stringify([owner, videoUrl.href, caption, shareToFeed, ...(audio ? [audio] : [])])).digest('hex');
    const existing = await store.get(id);
    if (existing && !(existing.job.state === 'failed' && existing.job.retryable)) {
      return respond(res, 200, publicJob(existing.job));
    }

    if (!await store.healthy()) return respond(res, 503, {error: 'reel_worker_offline'});
    const graph = graphClient(session.token, undefined, config.provider);
    const now = Date.now();
    const job = {id, owner, username: session.username, grantId: session.grantId, edit, createdAt: now,
      state: 'creating', dueAt: now + 60000, message: 'Sending the video URL to Instagram.'};
    const inserted = await store.insert(job, seal({token: session.token, expiresAt: session.expiresAt, provider:config.provider}, config.key), now, existing);
    if (inserted === -1) return respond(res, 409, {error: 'reconnect_instagram'});
    if (!inserted) {
      const saved = await store.get(id);
      return saved ? respond(res, 200, publicJob(saved.job)) : respond(res, 409, {error: 'review_reel_again'});
    }
    const record = {raw: JSON.stringify(job), job};
    let next;
    try {
      const created = await graph(encodeURIComponent(owner) + '/media', {
        media_type: 'REELS', video_url: videoUrl.href, caption, share_to_feed: String(shareToFeed),
        ...(audio ? {audio_configuration:JSON.stringify(audio)} : {}),
      });
      if (!created?.id) throw Error('No container ID');
      next = {...job, state: 'processing', containerId: String(created.id), dueAt: Date.now(),
        message: 'Instagram is processing this Reel. Cutline will resume the approved publication automatically.'};
    } catch {
      next = {...job, state: 'failed', retryable: true, dueAt: null,
        message: 'Instagram did not confirm the upload. Review and approve again to retry.'};
    }
    if (!await store.update(record, next)) {
      return respond(res, 200, publicJob((await store.get(id)).job));
    }
    return respond(res, next.state === 'processing' ? 202 : 200, publicJob(next));
  } catch {
    return respond(res, 503, {error: 'reel_workflow_unavailable'});
  }
}
