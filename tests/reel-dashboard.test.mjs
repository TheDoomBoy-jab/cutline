import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../creator-studio/api/instagram/public-reels.js';
import {accumulateHistory,compareReels,topicSuggestion} from '../creator-studio/reel-metrics.js';

test('local history groups observations and keeps a newer sample when requests finish out of order', () => {
  const snapshot = (minute,views) => ({fetchedAt:'2026-12-01T12:' + minute + ':00.000Z', metrics:{media_views:views}});
  const history = accumulateHistory([],snapshot('14',100));
  const updated = accumulateHistory(history,snapshot('11',90));
  assert.deepEqual(updated,history);
  assert.deepEqual(accumulateHistory(updated,snapshot('15',102)),[snapshot('14',100),snapshot('15',102)]);
});

test('public comparison excludes the selected Reel and handles missing counts without false zeroes', () => {
  const own = {permalink:'https://instagram.com/p/abc/',metrics:{media_views:20}};
  const reels = [
    {url:'https://www.instagram.com/reel/abc/',views:20},
    {url:'https://www.instagram.com/reel/def/',views:null},
    {url:'https://www.instagram.com/reel/ghi/',views:80},
  ];
  assert.deepEqual(compareReels(reels,own).map(reel => reel.viewMultiple),[4,null]);
  assert.equal(topicSuggestion('See the result #viral #pottery'),'#pottery');
  assert.equal(topicSuggestion('No useful tag'),'');
});

test('public Reel search keeps Supabase and SocialKit credentials at their intended destinations', async t => {
  const values = {
    CUTLINE_SUPABASE_URL:'https://test-project.supabase.co',
    CUTLINE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',
    CUTLINE_VAULT_KEY:Buffer.alloc(32).toString('base64url'),
  };
  for (const [key,value] of Object.entries(values)) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => previous === undefined ? delete process.env[key] : process.env[key] = previous);
  }
  const claims = Buffer.from(JSON.stringify({sub:'test-user',role:'authenticated'})).toString('base64url');
  const token = 'header.' + claims + '.signature';
  t.mock.method(globalThis,'fetch', async (url,options) => {
    if (String(url).startsWith(values.CUTLINE_SUPABASE_URL)) {
      assert.equal(options.headers.Authorization,'Bearer ' + token);
      assert.equal(options.headers['x-access-key'],undefined);
      return Response.json({id:'test-user'});
    }
    assert.equal(url.origin,'https://api.socialkit.dev');
    assert.equal(url.searchParams.get('query'),'#film');
    assert.equal(url.searchParams.has('access_key'),false);
    assert.equal(options.headers['x-access-key'],'example-key');
    assert.equal(options.headers.Authorization,undefined);
    return Response.json({success:true,data:{items:[
      {type:'reel',url:'https://www.instagram.com/reel/valid/',views:0,author:{username:'creator'}},
      {type:'reel',url:'https://instagram.com/reel/valid',views:100},
      {type:'reel',url:'https://example.com/reel/invalid/'},
    ]}});
  });
  const body = {query:'#film',searchKey:'example-key'};
  await handler({method:'POST',headers:{},body},{
    writeHead(status) { assert.equal(status,401); },
    end() {},
  });
  assert.equal(fetch.mock.callCount(),0);
  await handler({method:'POST',headers:{authorization:'Vault ' + token},body},{
    writeHead(status) { assert.equal(status,200); },
    end(payload) {
      const {reels} = JSON.parse(payload);
      assert.equal(reels.length,1);
      assert.equal(reels[0].views,0);
      assert.equal(reels[0].username,'creator');
    },
  });
  assert.equal(fetch.mock.callCount(),2);
});
