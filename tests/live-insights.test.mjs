import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../creator-studio/api/instagram/live-insights.js';
import publish from '../creator-studio/api/instagram/windsor-publish.js';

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

test('publish requires confirmation and captures the media ID from the Windsor receipt', async (t) => {
  const request = {
    method:'POST', headers:{authorization:'Bearer test-key'},
    body:{confirmed:true, account:'17841471992597855', videoUrl:'https://example.com/video.mp4', caption:'Test', shareToFeed:false},
  };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.pathname, '/instagram/actions');
    calls.push(options.method ?? 'GET');
    if (!options.method) return Response.json([{id:'create_video_post'}]);
    assert.equal(JSON.parse(options.body).params.share_to_feed, false);
    return Response.json({result:'Published video post (Reel) to Instagram account 17841471992597855. Media id: 18391967368227541.'});
  });
  await publish({...request, body:{...request.body, confirmed:false}}, {
    writeHead(status) { assert.equal(status, 400); },
    end() {},
  });
  assert.deepEqual(calls, []);
  await publish(request, {
    writeHead(status) { assert.equal(status, 200); },
    end(payload) {
      const {mediaId, publishedDate} = JSON.parse(payload);
      assert.equal(mediaId,'18391967368227541');
      assert.match(publishedDate, /^\d{4}-\d{2}-\d{2}$/);
    },
  });
  assert.deepEqual(calls, ['GET','POST']);
});
