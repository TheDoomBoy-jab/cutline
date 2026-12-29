// A made-up account for people who can't connect Instagram, so they can still try Insights.
// Only the explorer reads it: these numbers never reach saved Reels, the assistant or an export.
export const SAMPLE_ACCOUNT = {id:'sample', name:'Sample account', username:'', connected:false, canPublish:false, linked:false, sample:true};
export const SAMPLE_NOTE = 'Sample Reel with made-up numbers. It does not come from a real Instagram account.';

const DAY = 86400000;
// How a Reel's totals usually build up: fast at first, then slowly.
const GROWTH = [[0.25, .22], [1, .51], [2, .68], [4, .84], [7, 1]];

function sampleReel(id, daysAgo, caption, {views, reach, likes, comments, shares, saves, watchSeconds, skipped}) {
  const posted = Date.now() - daysAgo * DAY;
  const at = share => ({
    media_views:Math.round(views * share), media_reach:Math.round(reach * share), media_like_count:Math.round(likes * share),
    media_comments_count:Math.round(comments * share), media_shares:Math.round(shares * share), media_saved:Math.round(saves * share),
    media_reel_avg_watch_time:watchSeconds * 1000, media_reel_total_watch_time:Math.round(views * share) * watchSeconds * 1000,
    media_reel_skip_rate:skipped,
  });
  const history = GROWTH.map(([days, share]) => ({fetchedAt:new Date(posted + days * DAY).toISOString(), metrics:at(share)}));
  return {mediaId:'sample-' + id, accountId:SAMPLE_ACCOUNT.id, sample:true, caption,
    publishedDate:new Date(posted).toISOString().slice(0, 10), fetchedAt:history.at(-1).fetchedAt, metrics:at(1), history};
}

export const SAMPLE_REELS = [
  sampleReel('payoff', 8, 'Sample: the finished desk, then how I built it', {views:18400, reach:14900, likes:1260, comments:74, shares:210, saves:480, watchSeconds:9.4, skipped:.27}),
  sampleReel('slow-open', 15, 'Sample: a slow hello before the recipe', {views:5200, reach:4600, likes:240, comments:19, shares:22, saves:61, watchSeconds:4.1, skipped:.58}),
  sampleReel('checklist', 23, 'Sample: three edits I make to every Reel', {views:11700, reach:9800, likes:690, comments:52, shares:143, saves:905, watchSeconds:7.8, skipped:.36}),
];
