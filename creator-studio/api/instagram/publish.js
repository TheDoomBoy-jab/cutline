import {createHash} from 'node:crypto';
import {openConnection, respondError} from '../_lib/instagram-connections.js';
import {allows, configFromEnv, postFromSameOrigin, isPublicHttpsUrl, readJsonBody, respond, seal, unseal} from '../_lib/instagram.js';
import {audioConfiguration} from '../_lib/instagram-audio.js';
import {normalizePublishedEdit} from '../../published-edit.js';
import {reelStore} from '../_lib/reel-store.js';
import {graphClient, publicJob} from '../_lib/reel-workflow.js';

const HOUR = 3600000;

export default async function handler(req, res) {
  try {
    const config = configFromEnv();
    if (!config) return respond(res, 503, {error: 'Instagram login is awaiting Meta app setup.'});
    if (!postFromSameOrigin(req, config)) return respond(res, 403, {error: 'Request not allowed.'});
    let body;
    try { body = await readJsonBody(req); }
    catch { return respond(res, 400, {error: 'Invalid publish request.'}); }
    const connection = await openConnection(req, config, body?.accountId);
    if (!allows(connection, 'publish')) return respond(res, 403, {error: 'Reconnect Instagram and allow posting.'});
    const graph = graphClient(connection.token, config.version, config.provider);
    if (body.ticket !== undefined) return finishPost(res, config, connection, graph, body.ticket);

    if (body.confirmed !== true) return respond(res, 400, {error: 'Review the account, video and caption before publishing.'});
    if (typeof body.videoUrl !== 'string' || body.videoUrl.length > 4096 || !isPublicHttpsUrl(body.videoUrl)) {
      return respond(res, 400, {error: 'Enter a public HTTPS video URL.'});
    }
    const videoUrl = new URL(body.videoUrl);
    videoUrl.hash = '';
    const caption = typeof body.caption === 'string' ? body.caption.slice(0, 2200) : '';
    const shareToFeed = body.shareToFeed !== false;
    const edit = normalizePublishedEdit(body.edit);
    if (body.edit && !edit) return respond(res, 400, {error: 'That export can’t be tracked. Export the Reel again.'});
    if (edit && !allows(connection, 'insights')) return respond(res, 403, {error: 'Reconnect Instagram and allow access to insights.'});
    const audio = body.audio == null ? null : audioConfiguration(body.audio);
    if (body.audio != null && (!audio || config.provider !== 'unified')) {
      return respond(res, 400, {error: 'That Instagram song can’t be used. Choose it again.'});
    }
    const post = {
      media_type: 'REELS', video_url: videoUrl.href, caption, share_to_feed: String(shareToFeed),
      ...(audio ? {audio_configuration: JSON.stringify(audio)} : {}),
    };
    // With the background worker the post finishes even if this tab closes. Without it,
    // the page asks again until Instagram has processed the video.
    const store = process.env.CRON_SECRET ? reelStore() : null;
    if (store && await store.healthy()) return queuePost({res, config, connection, graph, store, post, edit, audio, videoUrl, caption, shareToFeed});
    if (edit) return respond(res, 503, {error: 'Automatic 24-hour results are off right now. Untick that option to post.'});
    let created;
    try { created = await graph(connection.accountId + '/media', post); } catch {}
    if (!created?.id) return respond(res, 502, {error: 'Instagram did not accept the video. Check the link and try again.'});
    return respond(res, 202, {state: 'processing', message: 'Instagram is processing the video…',
      ticket: seal({purpose: 'reel-post', owner: connection.owner, accountId: connection.accountId,
        containerId: String(created.id), expiresAt: Date.now() + HOUR}, config.key)});
  } catch (error) {
    return respondError(res, error, 'Could not reach Instagram. Check your account before posting again.');
  }
}

async function finishPost(res, config, connection, graph, ticket) {
  const post = typeof ticket === 'string' ? unseal(ticket, config.key) : null;
  if (post?.purpose !== 'reel-post' || post.owner !== connection.owner || post.accountId !== connection.accountId || !(post.expiresAt > Date.now())) {
    return respond(res, 409, {error: 'This post can no longer be finished here. Check Instagram before trying again.'});
  }
  const {status_code: status} = await graph(encodeURIComponent(post.containerId) + '?fields=status_code');
  if (status === 'PUBLISHED') return respond(res, 200, {state: 'published', message: 'Instagram published this Reel.'});
  if (['ERROR', 'EXPIRED'].includes(status)) {
    return respond(res, 200, {state: 'failed', message: 'Instagram could not process this video. Nothing was posted.'});
  }
  if (status !== 'FINISHED') return respond(res, 202, {state: 'processing', message: 'Instagram is still processing the video…'});
  try {
    const published = await graph(connection.accountId + '/media_publish', {creation_id: post.containerId});
    if (!published?.id) throw Error('Missing media ID');
    return respond(res, 200, {state: 'published', mediaId: String(published.id),
      publishedDate: new Date().toISOString().slice(0, 10), message: 'Your Reel is on Instagram.'});
  } catch {
    // The reply may have been lost after Instagram published. The next check reads the real state.
    return respond(res, 202, {state: 'processing', message: 'Checking whether Instagram published the Reel…'});
  }
}

async function queuePost({res, config, connection, graph, store, post, edit, audio, videoUrl, caption, shareToFeed}) {
  const owner = connection.accountId;
  const id = createHash('sha256').update(JSON.stringify([owner, videoUrl.href, caption, shareToFeed, ...(audio ? [audio] : [])])).digest('hex');
  const existing = await store.get(id);
  if (existing && !(existing.job.state === 'failed' && existing.job.retryable)) {
    return respond(res, 200, publicJob(existing.job));
  }
  const now = Date.now();
  const job = {id, owner, username: connection.username, grantId: connection.grantId, edit, createdAt: now,
    state: 'creating', dueAt: now + 60000, message: 'Sending the video URL to Instagram.'};
  const inserted = await store.insert(job, seal({token: connection.token, expiresAt: connection.expiresAt, provider: config.provider}, config.key), now, existing);
  if (inserted === -1) return respond(res, 409, {error: 'Reconnect Instagram before posting.'});
  if (!inserted) {
    const saved = await store.get(id);
    return saved ? respond(res, 200, publicJob(saved.job)) : respond(res, 409, {error: 'Review the Reel again before posting.'});
  }
  const record = {raw: JSON.stringify(job), job};
  let next;
  try {
    const created = await graph(owner + '/media', post);
    if (!created?.id) throw Error('No container ID');
    next = {...job, state: 'processing', containerId: String(created.id), dueAt: Date.now(),
      message: 'Instagram is processing this Reel. Cutline will finish posting it automatically.'};
  } catch {
    next = {...job, state: 'failed', retryable: true, dueAt: null,
      message: 'Instagram did not confirm the upload. Review and approve again to retry.'};
  }
  if (!await store.update(record, next)) {
    return respond(res, 200, publicJob((await store.get(id)).job));
  }
  return respond(res, next.state === 'processing' ? 202 : 200, publicJob(next));
}
