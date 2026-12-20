import test from 'node:test';
import assert from 'node:assert/strict';
import handler,{normalizeReels} from '../creator-studio/api/_lib/windsor-reels.js';
const row={account_id:'123',user_name:'creator',media_id:'123456789012',media_type:'REELS',timestamp:'2026-12-01T07:46:18+0000',data_fetched_at:'2026-12-01T20:14:28',media_views:0,media_caption:'hello'};
test('discovery deduplicates lifetime reports without summing and preserves source freshness',()=>{
 const result=normalizeReels([row,{...row,media_views:8,data_fetched_at:'2026-12-01T21:00:00'},{...row,media_type:'IMAGE',media_id:'999999999999'}]);
 assert.equal(result.length,1);assert.equal(result[0].metrics.media_views,8);assert.equal(result[0].metrics.media_reach,null);assert.equal(result[0].fetchedAt,'2026-12-01T21:00:00.000Z');assert.equal(result[0].publishedDate,'2026-12-01');
 assert.equal(normalizeReels([row])[0].metrics.media_views,0);
});
test('Windsor discovery needs credentials, validates date ranges, and never returns secrets',async t=>{
 let fetched=0;t.mock.method(globalThis,'fetch',async url=>{fetched++;assert.equal(url.searchParams.get('date_preset'),'last_30dT');assert.equal(url.searchParams.get('api_key'),'test-key');assert.equal(url.searchParams.has('filter'),false);return Response.json({data:[row]});});
 const call=async req=>{const res={writeHead(status){this.status=status;},end(body){this.data=JSON.parse(body);}};await handler(req,res);return res;};
 assert.equal((await call({method:'POST',headers:{},body:{}})).status,401);
 assert.equal((await call({method:'POST',headers:{authorization:'Bearer test-key'},body:{days:999}})).status,400);assert.equal(fetched,0);
 const result=await call({method:'POST',headers:{authorization:'Bearer test-key'},body:{days:30}});assert.equal(result.status,200);assert.equal(result.data.reels.length,1);assert.doesNotMatch(JSON.stringify(result.data),/test-key/);
});
test('pending and rate-limited reports do not become empty successful libraries',async t=>{
 let mode=202;t.mock.method(globalThis,'fetch',async()=>mode===202?Response.json({status:'pending'}):new Response('',{status:429}));
 const req={method:'POST',headers:{authorization:'Bearer test-key'},body:{days:90}};
 for(const status of [202,429]){mode=status;const res={writeHead(value){this.status=value;},end(body){this.data=JSON.parse(body);}};await handler(req,res);assert.equal(res.status,status);assert.equal(res.data.reels,undefined);}
});

test('existing insights endpoint routes discovery without a media ID',async t=>{
 const {default:route}=await import('../creator-studio/api/instagram/live-insights.js');
 t.mock.method(globalThis,'fetch',async()=>Response.json({data:[row]}));
 const res={writeHead(status){this.status=status;},end(body){this.data=JSON.parse(body);}};
 await route({method:'POST',headers:{authorization:'Bearer test-key'},body:{action:'discover',days:30}},res);
 assert.equal(res.status,200);assert.equal(res.data.reels.length,1);
});
test('"All time" asks Windsor for every Reel since Reels launched',async t=>{
 let seen;t.mock.method(globalThis,'fetch',async url=>{seen=url;return Response.json({data:[row]});});
 const res={writeHead(status){this.status=status;},end(body){this.data=JSON.parse(body);}};
 await handler({method:'POST',headers:{authorization:'Bearer test-key'},body:{days:'all'}},res);
 assert.equal(res.status,200);assert.equal(res.data.days,'all');
 assert.equal(seen.searchParams.get('date_from'),'2020-08-01');assert.match(seen.searchParams.get('date_to'),/^\d{4}-\d{2}-\d{2}$/);assert.equal(seen.searchParams.has('date_preset'),false);
});
