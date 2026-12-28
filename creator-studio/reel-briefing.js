/**
 * Summarizes measured performance across discovered Reels without inventing
 * unmeasured metrics or retention probabilities.
 */
export function summarizeAccountPerformance(reels = []) {
  const valid = (Array.isArray(reels) ? reels : []).filter(r => r && typeof r === 'object');
  if (!valid.length) {
    return {
      available: false,
      totalReels: 0,
      summary: 'Connect Instagram or load your Reels to ground today’s cut in your recent performance.',
    };
  }

  const withViews = valid.filter(r => Number.isFinite(r.metrics?.media_views));
  const withReach = valid.filter(r => Number.isFinite(r.metrics?.media_reach));
  const avgViews = withViews.length
    ? Math.round(withViews.reduce((sum, r) => sum + r.metrics.media_views, 0) / withViews.length)
    : null;
  const avgReach = withReach.length
    ? Math.round(withReach.reduce((sum, r) => sum + r.metrics.media_reach, 0) / withReach.length)
    : null;

  const sortedByDate = [...valid].sort((a, b) =>
    String(b.publishedDate || '').localeCompare(String(a.publishedDate || ''))
  );
  const latest = sortedByDate[0];
  const best = [...withViews].sort((a, b) => b.metrics.media_views - a.metrics.media_views)[0] || latest;

  const latestViews = latest?.metrics?.media_views ?? null;
  const bestViews = best?.metrics?.media_views ?? null;
  const latestSaves = latest?.metrics?.media_saved ?? null;
  const latestShares = latest?.metrics?.media_shares ?? null;

  let recommendation = `Your top recent Reel (${best?.caption || best?.publishedDate || 'Untitled'}) reached ${bestViews?.toLocaleString() ?? '—'} views.`;
  if (avgViews !== null && latestViews !== null && latest.mediaId !== best?.mediaId) {
    if (latestViews < avgViews) {
      recommendation = `Your latest Reel (${latestViews.toLocaleString()} views) trailed your ${avgViews.toLocaleString()}-view average. Compare its opening 3s against your top Reel (${bestViews?.toLocaleString() ?? '—'} views) before exporting today’s cut.`;
    } else {
      recommendation = `Your latest Reel (${latestViews.toLocaleString()} views) beat your ${avgViews.toLocaleString()}-view average—keep a similar opening pace on this draft.`;
    }
  }

  return {
    available: true,
    totalReels: valid.length,
    averageViews: avgViews,
    averageReach: avgReach,
    latestReel: latest ? {
      mediaId: latest.mediaId,
      caption: latest.caption || 'Untitled Reel',
      publishedDate: latest.publishedDate || '',
      views: latestViews,
      reach: latest.metrics?.media_reach ?? null,
      saves: latestSaves,
      shares: latestShares,
    } : null,
    bestReel: best ? {
      mediaId: best.mediaId,
      caption: best.caption || 'Untitled Reel',
      publishedDate: best.publishedDate || '',
      views: bestViews,
      reach: best.metrics?.media_reach ?? null,
    } : null,
    summary: recommendation,
  };
}
