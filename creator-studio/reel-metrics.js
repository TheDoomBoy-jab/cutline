export const engagement = [
  ['media_like_count', 'Likes'], ['media_comments_count', 'Comments'],
  ['media_shares', 'Shares'], ['media_saved', 'Saves'],
];

export const trendMetrics = [
  ['media_views', 'Views'], ['media_reach', 'Accounts reached'],
  ...engagement,
  ['media_reel_avg_watch_time', 'Average watch time'],
  ['media_reel_skip_rate', 'Skipped within 3 seconds'],
  ['media_reel_total_watch_time', 'Total watch time'],
];

export const metricNumber = value => Number.isFinite(value) && value >= 0 ? value : null;
export const instagramCode = url => typeof url === 'string'
  ? url.match(/^https:\/\/(?:www\.)?instagram\.com\/(?:reel|p)\/([\w-]+)\/?$/)?.[1]
  : undefined;

export function accumulateHistory(history, report) {
  const result = new Map();
  for (const snapshot of [...(history || []), report]) {
    if (!snapshot?.metrics || !Number.isFinite(Date.parse(snapshot.fetchedAt))) continue;
    const bucket = Math.floor(Date.parse(snapshot.fetchedAt) / (15 * 60_000));
    if ((result.get(bucket)?.fetchedAt || '') <= snapshot.fetchedAt) {
      result.set(bucket, {fetchedAt:snapshot.fetchedAt, metrics:snapshot.metrics});
    }
  }
  return [...result.values()].sort((a,b) => a.fetchedAt.localeCompare(b.fetchedAt)).slice(-2880);
}

export function topicSuggestion(caption = '') {
  const hashtag = caption.match(/#[\p{L}\p{N}_]+/gu)?.find(tag =>
    !/^#(?:fyp|viral|reels?|explore|trending|foryou|instagram)$/i.test(tag));
  return hashtag || '';
}

export function compareReels(items, own) {
  const ownCode = instagramCode(own?.permalink);
  return items.filter(item => !ownCode || instagramCode(item.url) !== ownCode)
    .map(item => ({
      ...item,
      viewMultiple: metricNumber(item.views) !== null && own?.metrics?.media_views > 0
        ? item.views / own.metrics.media_views : null,
    }))
    .sort((a,b) => (b.views ?? -1) - (a.views ?? -1));
}
