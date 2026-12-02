import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeAccountPerformance} from '../creator-studio/reel-briefing.js';

test('summarizeAccountPerformance derives averages, best/latest Reel, and grounded advice', () => {
  const empty = summarizeAccountPerformance([]);
  assert.equal(empty.available, false);

  const summary = summarizeAccountPerformance([
    {mediaId: '1', caption: 'Slow start', publishedDate: '2026-12-02', metrics: {media_views: 320, media_reach: 210, media_saved: 4, media_shares: 1}},
    {mediaId: '2', caption: 'Cold open win', publishedDate: '2026-11-30', metrics: {media_views: 1240, media_reach: 800, media_saved: 25, media_shares: 9}},
  ]);
  assert.equal(summary.available, true);
  assert.equal(summary.totalReels, 2);
  assert.equal(summary.averageViews, 780);
  assert.equal(summary.bestReel.mediaId, '2');
  assert.equal(summary.latestReel.mediaId, '1');
  assert.match(summary.summary, /trailed your 780-view average/i);
});
