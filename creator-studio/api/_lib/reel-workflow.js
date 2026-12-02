import {getJson, unseal} from './instagram.js';

export const HOUR = 3600000;
const PROCESSING_LIMIT = HOUR;
const CHECK_INTERVAL = 60000;
const CLAIM_TIMEOUT = 60000;
const CONFIRMATION_LIMIT = 5 * 60000;

export function graphClient(token, version = process.env.CUTLINE_GRAPH_VERSION || 'v27.0', provider = 'instagram') {
  if (!/^v\d+\.\d+$/.test(version)) throw Error('Invalid Graph API version');
  const host = provider === 'facebook' ? 'graph.facebook.com' : 'graph.instagram.com';
  return (path, fields) => getJson('https://' + host + '/' + version + '/' + path, {
    headers: {Authorization: 'Bearer ' + token},
    redirect: 'error',
    ...(fields ? {method: 'POST', body: new URLSearchParams(fields)} : {}),
  });
}

export function publicJob(job) {
  const {id, state, mediaId, publishedAt, dueAt, message, outcome, retryable} = job;
  return {id, state, mediaId, publishedAt, dueAt, message, outcome, retryable, tracked: Boolean(job.edit)};
}

export async function advanceReel(record, store, config, {clock = Date.now, graph = graphClient} = {}) {
  const {job} = record;
  const now = clock();
  if (job.dueAt == null || job.dueAt > now) return;
  const save = patch => store.update(record, {...job, ...patch});
  const stop = (state, message, retryable = false) => save({state, message, retryable, dueAt: null});
  if (job.state === 'publishing') {
    return save({state: 'confirming', dueAt: now, confirmationDeadline: now + CONFIRMATION_LIMIT,
      message: 'Checking whether Instagram published the Reel.'});
  }
  if (job.state === 'creating') {
    return stop('failed', 'The upload could not be confirmed. Review and approve again to retry.', true);
  }

  const grant = unseal(await store.grant(job.grantId), config.key);
  if (!grant?.token || grant.expiresAt <= now) {
    const state = job.state === 'processing' ? 'cancelled'
      : job.state === 'confirming' ? 'publication_unknown' : 'insights_unavailable';
    return stop(state,
      'Instagram access was disconnected or expired.');
  }
  const request = graph(grant.token, undefined, grant.provider);
  if (job.state === 'confirming') {
    if (now > job.confirmationDeadline) {
      return stop('publication_unknown', 'Instagram did not confirm publication. Check Instagram before attempting another post.');
    }
    let status;
    try { status = await request(encodeURIComponent(job.containerId) + '?fields=status_code'); }
    catch {
      return save({dueAt: now + CHECK_INTERVAL});
    }
    if (status?.status_code === 'PUBLISHED') {
      return stop('published_without_id', 'Instagram confirmed publication but did not return the Reel ID. Automatic Insights could not be linked.');
    }
    if (['ERROR', 'EXPIRED'].includes(status?.status_code)) {
      return stop('failed', 'Instagram reported that the Reel was not published.');
    }
    return save({dueAt: now + CHECK_INTERVAL});
  }
  if (job.state === 'processing') {
    if (now >= job.createdAt + PROCESSING_LIMIT) return stop('failed', 'Instagram did not finish processing within an hour. Review and approve again to retry.', true);
    let container;
    try { container = await request(encodeURIComponent(job.containerId) + '?fields=status_code'); }
    catch { return save({dueAt: now + CHECK_INTERVAL, message: 'Instagram status unavailable. Cutline will check again.'}); }
    if (['ERROR', 'EXPIRED'].includes(container?.status_code)) return stop('failed', 'Instagram could not process this video. Review and approve again to retry.', true);
    if (container?.status_code !== 'FINISHED') return save({dueAt: now + CHECK_INTERVAL});
    let followers = null;
    let baselineAt = null;
    if (job.edit) {
      try {
        const profile = await request(encodeURIComponent(job.owner) + '?fields=followers_count');
        if (Number.isSafeInteger(profile?.followers_count) && profile.followers_count >= 0) {
          followers = profile.followers_count;
          baselineAt = clock();
        }
      } catch {
        // Keep the approved publication and collect raw metrics without a baseline.
      }
    }
    const claimed = {...job, followers, baselineAt, state: 'publishing', dueAt: clock() + CLAIM_TIMEOUT};
    if (!await store.update(record, claimed)) return;
    const claimedRecord = {raw: JSON.stringify(claimed), job: claimed};
    const latestGrant = unseal(await store.grant(job.grantId), config.key);
    if (!latestGrant?.token || latestGrant.expiresAt <= clock()) {
      return store.update(claimedRecord, {...claimed, state: 'cancelled', dueAt: null, message: 'Instagram access was disconnected or expired.'});
    }
    let published;
    try {
      published = await request(encodeURIComponent(job.owner) + '/media_publish', {creation_id: job.containerId});
      if (!published?.id) throw Error('Missing media ID');
    } catch {
      const uncertainAt = clock();
      return store.update(claimedRecord, {...claimed, state: 'confirming', dueAt: uncertainAt + CHECK_INTERVAL,
        confirmationDeadline: uncertainAt + CONFIRMATION_LIMIT, message: 'Checking whether Instagram published the Reel.'});
    }
    const publishedAt = clock();
    const track = Boolean(job.edit);
    return store.update(claimedRecord, {...claimed, state: 'published', mediaId: String(published.id),
      publishedAt, dueAt: track ? publishedAt + 24 * HOUR : null,
      message: track ? 'Insights scheduled for 24 hours after publication.' : 'Published without scheduled learning.'});
  }

  if (job.state === 'published') {
    const age = now - job.publishedAt;
    if (age > 72 * HOUR) return stop('insights_unavailable', 'Instagram did not return usable metrics within 72 hours.');
    const endpoint = encodeURIComponent(job.mediaId) + '/insights?period=lifetime&metric=';
    const allowed = new Set(['reach', 'saved', 'shares', 'views', 'ig_reels_avg_watch_time']);
    function values(payload) {
      return Object.fromEntries((payload?.data ?? []).flatMap(entry => {
        const value = entry?.values?.[0]?.value;
        return allowed.has(entry?.name) && typeof value === 'number' && Number.isFinite(value) && value >= 0
          ? [[entry.name, value]] : [];
      }));
    }
    let metrics = {};
    try {
      metrics = values(await request(endpoint + [...allowed].join(',')));
    } catch {
      // Some accounts or media omit optional metrics. Check the required metric alone.
    }
    if (metrics.reach === undefined) {
      try {
        Object.assign(metrics, values(await request(endpoint + 'reach')));
      } catch {
        // Missing reach is unavailable, not zero.
      }
    }
    if (metrics.reach === undefined) {
      return save({dueAt: now + HOUR, message: 'Insights unavailable from Instagram. Cutline will retry.'});
    }
    const hours = (clock() - job.publishedAt) / HOUR;
    const outcome = {id: 'ig24:' + job.mediaId, accountId: job.owner, accountName: job.username, source: 'instagram-insights', measuredAtHours: hours,
      followers: job.followers, baselineAt: job.baselineAt, reach: metrics.reach, metrics, strategy: job.edit.strategy,
      outputHash: job.edit.outputHash, eligible: job.followers > 0 && hours >= 24 && hours <= 26};
    return save({state: 'measured', dueAt: null, outcome,
      message: outcome.eligible ? '24-hour Insights are ready.'
        : job.followers > 0 ? 'Late snapshot saved separately from 24-hour learning.'
          : 'Insights saved. A usable follower baseline was unavailable at publication.'});
  }
}
