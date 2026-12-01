import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../creator-studio/api/instagram/live-insights.js';

test('live insights filters by exact Reel and preserves zero and missing values', async (t) => {
  const mediaId = '12345678901234567';
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.origin, 'https://connectors.windsor.ai');
    assert.deepEqual(JSON.parse(url.searchParams.get('filter')), [['media_id', 'eq', mediaId]]);
    assert.equal(options.redirect, 'error');
    return Response.json({data: [
      {media_id:'9876543210', media_views:42},
      {media_id:mediaId, media_views:0, media_permalink:'https://example.com'},
    ]});
  });
  const req = {method:'POST', headers:{authorization:'Bearer test-key'}, body:{mediaId, publishedDate:'2026-12-01'}};
  const res = {
    writeHead(status, headers) {
      assert.equal(status, 200);
      assert.equal(headers['Cache-Control'], 'no-store');
    },
    end(payload) {
      const data = JSON.parse(payload);
      assert.equal(data.metrics.media_views, 0);
      assert.equal(data.metrics.media_reach, null);
      assert.equal(data.permalink, '');
    },
  };
  await handler(req, res);
  assert.equal(fetch.mock.callCount(), 1);
});
