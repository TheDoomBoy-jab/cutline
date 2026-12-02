import test from 'node:test';
import assert from 'node:assert/strict';
import {configFromEnv, authorizeUrl, seal, unseal} from '../creator-studio/api/_lib/instagram.js';
import status from '../creator-studio/api/instagram/status.js';
import publish from '../creator-studio/api/instagram/publish.js';

const origin = 'https://cutline.example';
const env = {
  CUTLINE_INSTAGRAM_LOGIN:'facebook', CUTLINE_INSTAGRAM_APP_ID:'123', CUTLINE_INSTAGRAM_APP_SECRET:'fixture-secret',
  CUTLINE_PUBLIC_ORIGIN:origin, CUTLINE_SESSION_KEY:Buffer.alloc(32,4).toString('base64url'),
  UPSTASH_REDIS_REST_URL:'https://redis.example', UPSTASH_REDIS_REST_TOKEN:'fixture', CRON_SECRET:'fixture',
};
const audioId = '1234567890123456789';
const response = () => ({
  writeHead(code) {this.code = code;},
  end(body) {this.data = JSON.parse(body);},
});

test('Facebook-authenticated Reel picks a trending sound and includes it only after approval', async () => {
  const before = {...process.env};
  Object.assign(process.env,env);
  const nativeFetch = globalThis.fetch;
  const config = configFromEnv(env);
  const auth = new URL(authorizeUrl(config,'state'));
  assert.equal(auth.hostname,'www.facebook.com');
  assert.match(auth.searchParams.get('scope'),/instagram_content_publish/);
  const cookie = token => '__Host-cutline-ig-session=' + seal({
    token:'fixture-token', grantId:'fixture-grant', userId:'1234', username:'creator',
    expiresAt:Date.now()+60000, permissions:['instagram_content_publish'], provider:token,
  },config.key);
  const headers = {cookie:cookie('facebook'),origin};
  let submissions = 0;
  globalThis.fetch = async (value,options) => {
    const url = new URL(value);
    if (url.hostname === 'redis.example') {
      const [cmd,...args] = JSON.parse(options.body);
      if (cmd === 'EVAL' && args[1] === 4) assert.equal(unseal(args[11],config.key).provider,'facebook');
      return Response.json({result:cmd === 'GET' ? args[0].endsWith('heartbeat') ? 'ok' : null : 1});
    }
    assert.equal(url.hostname,'graph.facebook.com');
    assert.equal(options.headers.Authorization,'Bearer fixture-token');
    if (url.pathname.endsWith('/ig_audio')) {
      assert.equal(url.searchParams.get('user_id'),'1234');
      assert.equal(url.searchParams.get('audio_type'),'music');
      assert.equal(url.searchParams.has('search_query'),false);
      return Response.json({audio:[{audio_id:audioId,title:'Trending song',on_platform_audio_preview_link:'https://www.instagram.com/reels/audio/123/'}]});
    }
    assert.ok(url.pathname.endsWith('/1234/media'));
    assert.deepEqual(JSON.parse(options.body.get('audio_configuration')),{
      audio_id:audioId, audio_volume:25, video_volume:90,
    });
    submissions++;
    return Response.json({id:'container'});
  };
  try {
    const denied = response();
    await status({method:'GET',url:'/api/instagram/status?action=audio',headers:{cookie:cookie('instagram')}},denied);
    assert.equal(denied.code,403);
    const sounds = response();
    await status({method:'GET',url:'/api/instagram/status?action=audio',headers},sounds);
    assert.equal(sounds.code,200);
    assert.equal(sounds.data.tracks[0].id,audioId);
    const body = {account:'creator',videoUrl:'https://media.example/reel.mp4',
      audio:{id:audioId,musicVolume:25,videoVolume:90}};
    const unapproved = response();
    await publish({method:'POST',headers,body},unapproved);
    assert.equal(unapproved.code,400);
    assert.equal(submissions,0);
    const approved = response();
    await publish({method:'POST',headers,body:{...body,confirmed:true}},approved);
    assert.equal(approved.code,202);
    assert.equal(approved.data.state,'processing');
    assert.equal(submissions,1);
  } finally {
    globalThis.fetch = nativeFetch;
    for (const key of Object.keys(env)) {
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
    }
  }
});
