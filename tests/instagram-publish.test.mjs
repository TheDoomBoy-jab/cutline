import test from 'node:test';
import assert from 'node:assert/strict';
import {unseal} from '../creator-studio/api/_lib/instagram.js';
import {sortSongs} from '../creator-studio/instagram-song-match.js';
import {baseEnv, withInstagram} from './fixtures/instagram.mjs';

const audioId = '1234567890123456789';
const draft = {accountId:'915', videoUrl:'https://media.example/reel.mp4', caption:'Hi', confirmed:true};

test('songs come from Instagram’s library with a safe link to listen', () => withInstagram({
  graph:url => {
    assert.ok(url.pathname.endsWith('/ig_audio'));
    assert.equal(url.searchParams.get('user_id'), '915');
    assert.equal(url.searchParams.get('search_query'), 'sunny');
    return {audio:[
      {audio_id:audioId, title:'Sunny', display_artist:'A Band', duration_in_ms:61000, download_url:'https://scontent.fbcdn.net/a.mp3'},
      {audio_id:'2', title:'Odd link', download_url:'https://fbcdn.net.evil.example/a.mp3'},
      {audio_id:'not-an-id', title:'Skip me'},
    ]};
  },
}, async ({call, login}) => {
  const {cookie} = await login();
  const {data} = await call('sounds', {params:'account=915&query=sunny', cookie});
  assert.deepEqual(data.tracks.map(({title, artist, seconds, listen}) => ({title, artist, seconds, listen})), [
    {title:'Sunny', artist:'A Band', seconds:61, listen:'https://scontent.fbcdn.net/a.mp3'},
    {title:'Odd link', artist:'', seconds:null, listen:null},
  ]);
  assert.equal((await call('sounds', {params:'account=915'})).status, 401);
}));

test('without a background worker the page finishes the post, with the chosen song', () => {
  let status = 'IN_PROGRESS', posted = 0, published = 0;
  return withInstagram({graph:(url, options) => {
    if (url.pathname.endsWith('/915/media')) {
      posted++;
      assert.deepEqual(JSON.parse(options.body.get('audio_configuration')), {audio_id:audioId, audio_volume:25, video_volume:90});
      return {id:'555'};
    }
    if (url.pathname.endsWith('/915/media_publish')) { published++; assert.equal(options.body.get('creation_id'), '555'); return {id:'888'}; }
    if (url.pathname.endsWith('/555')) return {status_code:status};
  }}, async ({call, login}) => {
    const {cookie} = await login();
    const body = {...draft, audio:{id:audioId, musicVolume:25, videoVolume:90}};
    assert.equal((await call('publish', {body:{...body, confirmed:false}, cookie})).status, 400);
    assert.equal((await call('publish', {body, cookie, from:'https://other.example'})).status, 403);
    assert.equal((await call('publish', {body:{...body, videoUrl:'https://127.0.0.1/a.mp4'}, cookie})).status, 400);
    assert.equal((await call('publish', {body:{...body, audio:{id:audioId}}, cookie})).status, 400);
    assert.equal(posted, 0, 'nothing is sent before a valid, approved request');
    const {data:{ticket, state}} = await call('publish', {body, cookie});
    assert.equal(state, 'processing');
    const next = value => call('publish', {body:{accountId:'915', ticket:value}, cookie});
    assert.equal((await next(ticket)).data.state, 'processing');
    assert.equal(published, 0);
    status = 'FINISHED';
    const done = await next(ticket);
    assert.equal(done.data.state, 'published');
    assert.equal(done.data.mediaId, '888');
    status = 'PUBLISHED';
    assert.equal((await next(ticket)).data.state, 'published');
    assert.equal(published, 1, 'asking again does not post twice');
    assert.equal((await next('junk')).status, 409);
  });
});

test('posting needs the posting permission', () => withInstagram({scopes:['instagram_basic','instagram_manage_insights']}, async ({call, login}) => {
  const {cookie} = await login();
  assert.equal((await call('publish', {body:draft, cookie})).status, 403);
  assert.equal((await call('sounds', {params:'account=915', cookie})).status, 403);
}));

test('with the background worker a post is queued, and its login is stored encrypted', () => {
  let grant;
  return withInstagram({
    env:{UPSTASH_REDIS_REST_URL:'https://redis.example', UPSTASH_REDIS_REST_TOKEN:'fixture', CRON_SECRET:'fixture'},
    redis:(command, ...args) => {
      if (command === 'EVAL') { grant ??= args.find(value => typeof value === 'string' && unseal(value, Buffer.from(baseEnv.CUTLINE_SESSION_KEY,'base64url'))?.token); return 1; }
      if (command === 'GET') return args[0].endsWith('heartbeat') ? 'ok' : null;
      return command.startsWith('Z') ? [] : 1;
    },
    graph:url => url.pathname.endsWith('/915/media') ? {id:'555'} : undefined,
  }, async ({call, login}) => {
    const {cookie} = await login();
    const {status, data} = await call('publish', {body:draft, cookie});
    assert.equal(status, 202);
    assert.equal(data.state, 'processing');
    assert.equal(data.ticket, undefined);
    assert.ok(grant, 'the worker gets an encrypted login');
    assert.doesNotMatch(grant, /private-token/);
    assert.equal((await call('insights', {params:'account=915', cookie})).data.background, true);
  });
});

test('song results put the artist first and keep Instagram’s unrelated songs apart', () => {
  const song = (title, artist, original = false) => ({title, artist, original});
  const names = list => list.map(({title}) => title);
  const artist = sortSongs('giulio cercato', [song('So Good','Alex Blue'), song('Deep Blue','Giulio Cercato')]);
  assert.deepEqual([names(artist.byArtist), names(artist.unrelated)], [['Deep Blue'], ['So Good']]);
  const missing = sortSongs('Ed Sheeran', [song('Good Day','Alex Blue'), song('Tired','Edward S')]);
  assert.equal(missing.byArtist.length + missing.matches.length, 0);
  const sounds = sortSongs('nanku', [song('nankurunaisa','someone',true), song('Nanku live','nanku_fan',true), song('Nanku','A Band')]);
  assert.deepEqual([names(sounds.byArtist), names(sounds.matches)], [[], ['Nanku','nankurunaisa','Nanku live']]);
  assert.equal(sortSongs('Café', [song('Cafe','X')]).matches.length, 1);
  assert.equal(sortSongs('', [song('Trending','X')]).matches.length, 1);
});
