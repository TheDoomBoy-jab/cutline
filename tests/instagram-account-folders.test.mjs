import test from 'node:test';
import assert from 'node:assert/strict';
import account from '../creator-studio/api/instagram/account-reels.js';
import callback from '../creator-studio/api/instagram/callback.js';

const origin = 'https://cutline.example';
const env = {
  CUTLINE_INSTAGRAM_LOGIN:'facebook', CUTLINE_DIRECT_INSTAGRAM_APP_ID:'123', CUTLINE_DIRECT_INSTAGRAM_APP_SECRET:'fixture',
  CUTLINE_PUBLIC_ORIGIN:origin, CUTLINE_SESSION_KEY:Buffer.alloc(32,4).toString('base64url'),
  UPSTASH_REDIS_REST_URL:'https://redis.example', UPSTASH_REDIS_REST_TOKEN:'fixture',
  CUTLINE_SUPABASE_URL:'https://vault.supabase.co', CUTLINE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',
  CUTLINE_VAULT_KEY:Buffer.alloc(32,5).toString('base64url'),
};
const token = sub => 'header.' + Buffer.from(JSON.stringify({sub,role:'authenticated'})).toString('base64url') + '.signature';
const query = '/api/instagram/account-reels?';

test('direct Instagram connect, discovery and Insights use a vault-owned account without Windsor',async()=>{
  const previous = {...process.env};
  Object.assign(process.env,env);
  const oldFetch = globalThis.fetch;
  const hashes = new Map();
  let instagramId = '915';
  const seenInsights = [];
  const response = () => ({
    writeHead(code,headers) { this.code = code; this.headers = headers; },
    end(data) { if (data) this.data = JSON.parse(data); },
  });
  const request = async (params, owner, body, requestOrigin = origin) => {
    const res = response();
    await account({method:body?'POST':'GET',url:query+params,body,
      headers:{origin:requestOrigin,Authorization:undefined,authorization:'Vault '+token(owner)}},res);
    return res;
  };
  globalThis.fetch = async (value,options) => {
    const url = new URL(value);
    if (url.hostname === 'vault.supabase.co') {
      assert.equal(url.pathname,'/auth/v1/user');
      const payload = JSON.parse(Buffer.from(options.headers.Authorization.split('.')[1],'base64url'));
      return Response.json({id:payload.sub});
    }
    if (url.hostname === 'redis.example') {
      const [cmd,...args] = JSON.parse(options.body);
      const key = cmd === 'EVAL' ? args[2] : args[0];
      if (!hashes.has(key)) hashes.set(key,new Map());
      const bucket = hashes.get(key);
      if (cmd === 'EVAL') {bucket.set(args[3],args[4]);return Response.json({result:1});}
      if (cmd === 'HVALS') return Response.json({result:[...bucket.values()]});
      if (cmd === 'HGET') return Response.json({result:bucket.get(args[1])||null});
      if (cmd === 'HDEL') return Response.json({result:Number(bucket.delete(args[1]))});
      if (cmd === 'ZREVRANGE') return Response.json({result:[]});
      throw Error('Unexpected Redis operation');
    }
    if (url.hostname === 'api.instagram.com') {
      assert.equal(options.body.get('client_id'),'123');
      return Response.json({access_token:'short',permissions:'instagram_business_basic,instagram_business_manage_insights'});
    }
    assert.equal(url.hostname,'graph.instagram.com');
    if (url.pathname === '/access_token') return Response.json({access_token:'private-instagram-token',expires_in:86400});
    if (url.pathname === '/me') return Response.json({user_id:instagramId,username:'creator'+instagramId});
    assert.equal(options.headers.Authorization,'Bearer private-instagram-token');
    if (url.pathname.endsWith('/media')) {
      assert.match(url.pathname,/\/(915|916)\/media$/);
      return Response.json({data:[{id:'11',caption:'One',media_product_type:'REELS',timestamp:'2026-12-02T00:00:00Z'}]});
    }
    seenInsights.push(url.pathname);
    return Response.json({data:[{name:'views',values:[{value:0}]},{name:'ig_reels_avg_watch_time',values:[{value:6000}]}]});
  };

  async function connect(owner) {
    const start = await request('action=connections',owner,{action:'connect'});
    assert.equal(start.code,200);
    const url = new URL(start.data.authorize);
    assert.equal(url.searchParams.get('scope'),'instagram_business_basic,instagram_business_manage_insights');
    const state = url.searchParams.get('state');
    const cookie = start.headers['Set-Cookie'].split(';')[0];
    const bad = response();
    await callback({method:'GET',url:'/api/instagram/callback?code=fixture&state=vault.bad',headers:{cookie}},bad);
    assert.match(bad.headers.Location,/instagramConnection=expired/);
    const res = response();
    await callback({method:'GET',url:'/api/instagram/callback?code=fixture&state='+state,headers:{cookie}},res);
    assert.match(res.headers.Location,/instagramConnection=connected/);
  }

  try {
    assert.equal((await request('action=connections','owner-a',{action:'connect'},'https://other.example')).code,403);
    await connect('owner-a');
    instagramId='916';
    await connect('owner-a');
    const mine = await request('action=connections','owner-a');
    assert.deepEqual(mine.data.accounts.map(a=>a.accountId),['915','916']);
    assert.doesNotMatch(JSON.stringify(mine.data),/private-instagram-token/);
    assert.deepEqual((await request('action=connections','owner-b')).data.accounts,[]);
    assert.equal((await request('account=915','owner-b')).code,401);
    const library = await request('account=915','owner-a');
    assert.equal(library.data.reels[0].accountId,'915');
    const ticket = library.data.reels[0].ticket;
    assert.equal((await request('account=916','owner-a',{tickets:[ticket]})).code,403);
    assert.equal(seenInsights.length,0);
    const report = await request('account=915','owner-a',{tickets:[ticket]});
    assert.equal(report.data.reports[0].metrics.media_views,0);
    assert.equal(report.data.reports[0].metrics.media_reel_avg_watch_time,6000);
    await request('action=connections','owner-a',{action:'disconnect',accountId:'915'});
    assert.equal((await request('account=915','owner-a',{tickets:[ticket]})).code,401);
    assert.equal((await request('action=connections','owner-a')).data.accounts.length,1);
  } finally {
    globalThis.fetch = oldFetch;
    for (const key of Object.keys(env)) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});
