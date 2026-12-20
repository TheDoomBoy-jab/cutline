import test from 'node:test';
import assert from 'node:assert/strict';
import {searchInput, searchUrl, clipSeconds, sourceUrl, parseTracks, newTicket, ffmpegArgs, fastCatalogSearch, fastDeezerFullSearch, isAllowedPreviewUrl, resolvePrepareItem} from '../music-worker/lib.mjs';
import {browserMode, brightDataEndpoint, waitForTrackResults} from '../music-worker/browser.mjs';
import {readyMusicStatus, readySearchStatus, fetchWorker} from '../creator-studio/api/_lib/music.js';
import {fastDeezerFullSearch as studioDeezerFullSearch} from '../creator-studio/music-catalog.js';
import {createWorkQueue} from '../music-worker/queue.mjs';

test('music search only accepts supported catalogs and bounded queries',()=>{
  assert.deepEqual(searchInput({query:'  Moonlight   Sonata  ',service:'soundcloud'}),{query:'Moonlight Sonata',service:'soundcloud'});
  const url=new URL(searchUrl({query:'Moonlight Sonata',service:'soundcloud'}));
  assert.equal(url.origin,'https://lucida.to');
  assert.equal(url.searchParams.get('query'),'Moonlight Sonata');
  assert.throws(()=>searchInput({query:'x',service:'http://127.0.0.1'}));
  assert.throws(()=>searchInput({query:'x'.repeat(101)}));
});

test('search results reject unsupported URLs and deduplicate tracks',()=>{
  assert.throws(()=>sourceUrl('http://127.0.0.1/private'));
  assert.throws(()=>sourceUrl('https://soundcloud.com.evil.test/song'));
  const tracks=parseTracks([
    {title:'Moonlight Sonata',artist:'Piano',url:'https://soundcloud.com/piano/moonlight-sonata'},
    {title:'Duplicate',artist:'Piano',url:'https://soundcloud.com/piano/moonlight-sonata'},
    {title:'Internal',artist:'',url:'http://localhost/private'},
  ]);
  assert.equal(tracks.length,1);
  assert.match(tracks[0].id,/^[a-f0-9-]{36}$/);
  assert.equal(tracks[0].title,'Moonlight Sonata');
});

test('prepared clips are bounded and have unguessable tickets',()=>{
  assert.equal(clipSeconds(18.41),19);
  assert.throws(()=>clipSeconds(181));
  assert.throws(()=>clipSeconds(0));
  assert.match(newTicket(),/^[A-Za-z0-9_-]{43}$/);
  const args=ffmpegArgs('/tmp/source','/tmp/clip.mp3',18.41);
  assert.deepEqual(args.slice(-3),['-f','mp3','/tmp/clip.mp3']);
  assert.ok(args.includes('19'));
});

test('fastCatalogSearch validates preview CDN hosts and deduplicates results',async()=>{
  assert.equal(isAllowedPreviewUrl('https://audio-ssl.itunes.apple.com/track.m4a'),true);
  assert.equal(isAllowedPreviewUrl('https://cdns-preview-1.dzcdn.net/stream/c-1.mp3'),true);
  assert.equal(isAllowedPreviewUrl('http://127.0.0.1/evil.mp3'),false);

  const tracks=await fastCatalogSearch('nanku',async(url)=>{
    if(url.includes('itunes.apple.com')) {
      return {ok:true,json:async()=>({results:[
        {trackName:'Dooba',artistName:'Nanku',trackViewUrl:'https://music.apple.com/1',previewUrl:'https://audio-ssl.itunes.apple.com/1.m4a'},
      ]})};
    }
    return {ok:true,json:async()=>({data:[
      {title:'Dooba',artist:{name:'Nanku'},link:'https://www.deezer.com/track/1',preview:'https://cdns-preview-1.dzcdn.net/1.mp3'},
      {title:'Kamikaze',artist:{name:'Nanku'},link:'https://www.deezer.com/track/2',preview:'https://cdns-preview-2.dzcdn.net/2.mp3'},
    ]})};
  });
  assert.equal(tracks.length,2);
  assert.equal(tracks[0].title,'Dooba');
  assert.equal(tracks[1].title,'Kamikaze');
});

test('Bright Data mode requires both zone credentials and uses the Browser API CDP host',()=>{
  assert.deepEqual(browserMode({}),{mode:'local'});
  assert.throws(()=>browserMode({BRIGHTDATA_BROWSER_USERNAME:'zone-only'}));
  const endpoint=brightDataEndpoint('brd-customer-1-zone-test','secret:with@chars');
  const url=new URL(endpoint);
  assert.equal(url.hostname,'brd.superproxy.io');
  assert.equal(url.port,'9222');
  assert.equal(url.protocol,'wss:');
  assert.equal(url.password,'secret%3Awith%40chars');
  assert.equal(browserMode({BRIGHTDATA_BROWSER_USERNAME:'brd-customer-1-zone-test',BRIGHTDATA_BROWSER_PASSWORD:'s'}).mode,'brightdata');
});

test('a prepared clip remains ready through the Cutline proxy',()=>{
  const base='https://music.example';
  const downloadUrl=base+'/clips/'+'a'.repeat(43);
  assert.deepEqual(readyMusicStatus({downloadUrl,title:'Track',artist:'Artist',bytes:123},base),{
    state:'ready',downloadUrl,title:'Track',artist:'Artist',bytes:123,previewOnly:false,
  });
  assert.throws(()=>readyMusicStatus({downloadUrl:'https://other.example/clips/'+'a'.repeat(43)},base));
});

test('search results remain ready through the Cutline proxy',()=>{
  const id='a'.repeat(8)+'-'+'b'.repeat(4)+'-'+'c'.repeat(4)+'-'+'d'.repeat(4)+'-'+'e'.repeat(12);
  assert.deepEqual(readySearchStatus({tracks:[{id,title:'Track',artist:'Artist',previewOnly:true},{id:'bad',title:'Hidden'}]}),{
    state:'ready',kind:'search',tracks:[{id,title:'Track',artist:'Artist',previewOnly:true}],
  });
});

test('music browser queue runs two sessions, waits in order, and recovers after errors',async()=>{
  const queue=createWorkQueue(2,1);
  const release=[];
  const started=[];
  const task=n=>queue.run(async()=>{
    started.push(n);
    await new Promise(resolve=>release[n]=resolve);
    if(n===1) throw Error('browser failed');
    return n;
  });
  const first=task(1), second=task(2), third=task(3);
  assert.deepEqual(started,[1,2]);
  await assert.rejects(task(4),/Too many music requests/);
  release[1]();
  await assert.rejects(first,/browser failed/);
  assert.deepEqual(started,[1,2,3]);
  release[2](); release[3]();
  assert.deepEqual(await Promise.all([second,third]),[2,3]);
  assert.deepEqual(queue.stats(),{active:0,waiting:0});
});

test('search waits for actual track titles instead of returning early with an empty list',async()=>{
  let selector;
  await waitForTrackResults({locator(value){selector=value;return {first(){return {waitFor:async()=>{}};}};}},1200);
  assert.equal(selector,'a[href^="/?url="] h1');
  await assert.rejects(waitForTrackResults({locator(){return {first(){return {waitFor:async()=>{throw Error('Timeout 1200ms exceeded');}};}};}},1200),
    /did not finish loading track results/);
});

test('fastDeezerFullSearch resolves full-track deezer URLs without launching a browser', async () => {
  const tracks = await fastDeezerFullSearch('daft punk', async () => ({
    ok: true,
    json: async () => ({
      data: [
        {title: 'One More Time', artist: {name: 'Daft Punk'}, link: 'https://www.deezer.com/track/3135556'},
        {title: 'Bad Host', artist: {name: 'Evil'}, link: 'http://127.0.0.1/track/1'},
      ],
    }),
  }));
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].title, 'One More Time');
  assert.equal(tracks[0].url, 'https://www.deezer.com/track/3135556');
});

test('full-song conversion never applies the Reel-length trim', () => {
  const full=ffmpegArgs('source','output',30,true);
  assert.ok(!full.includes('-t'));
  assert.ok(ffmpegArgs('source','output',30).includes('-t'));
});

test('resolvePrepareItem supports cached search hits and direct allowlisted source URLs', () => {
  const foundMap = new Map([
    ['a'.repeat(8)+'-'+'b'.repeat(4)+'-'+'c'.repeat(4)+'-'+'d'.repeat(4)+'-'+'e'.repeat(12), {
      id: 'a'.repeat(8)+'-'+'b'.repeat(4)+'-'+'c'.repeat(4)+'-'+'d'.repeat(4)+'-'+'e'.repeat(12),
      title: 'Cached Track',
      artist: 'Artist',
      url: 'https://www.deezer.com/track/1',
      expires: Date.now() + 10000,
    }],
  ]);
  const cached = resolvePrepareItem(foundMap, {id: 'a'.repeat(8)+'-'+'b'.repeat(4)+'-'+'c'.repeat(4)+'-'+'d'.repeat(4)+'-'+'e'.repeat(12)});
  assert.equal(cached.title, 'Cached Track');

  const direct = resolvePrepareItem(new Map(), {
    url: 'https://www.deezer.com/track/3135556',
    title: 'One More Time',
    artist: 'Daft Punk',
  });
  assert.equal(direct.url, 'https://www.deezer.com/track/3135556');
  assert.equal(direct.title, 'One More Time');

  assert.throws(() => resolvePrepareItem(new Map(), {url: 'http://127.0.0.1/evil'}), /Invalid track URL|Unsupported track source/);
  assert.throws(() => resolvePrepareItem(new Map(), {id: 'missing'}), /Search for the track again/);
});

test('studio fastDeezerFullSearch preserves canonical full-track URLs for Vercel API', async () => {
  const tracks = await studioDeezerFullSearch('daft punk', async () => ({
    ok: true,
    json: async () => ({
      data: [{title: 'One More Time', artist: {name: 'Daft Punk'}, link: 'https://www.deezer.com/track/3135556'}],
    }),
  }));
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].previewOnly, false);
  assert.equal(tracks[0].url, 'https://www.deezer.com/track/3135556');
});

test('fetchWorker retries idempotent GET status polls once and marks network errors as 502', async () => {
  let calls = 0;
  const recovered = await fetchWorker({url: 'https://worker.test', token: 'x'.repeat(32)}, '/jobs/1', {
    method: 'GET',
    fetchImpl: async () => {
      calls++;
      if (calls === 1) throw TypeError('fetch failed');
      return {ok: true, json: async () => ({state: 'preparing'})};
    },
  });
  assert.equal(calls, 2);
  assert.equal(recovered.result.state, 'preparing');

  await assert.rejects(
    () => fetchWorker({url: 'https://worker.test', token: 'x'.repeat(32)}, '/jobs/1', {
      method: 'GET',
      fetchImpl: async () => { throw TypeError('fetch failed'); },
    }),
    err => err.status === 502 && /connection hiccup/i.test(err.message),
  );
});

test('full-track prep waits for the real download instead of the first big audio response', async () => {
  const {waitForTrackAudio} = await import('../music-worker/lib.mjs');
  const never = new Promise(() => {});
  const response = {kind: 'response'};
  const transfer = {kind: 'download', transfer: {}};

  // Short clip: the first big response is good enough.
  assert.equal(await waitForTrackAudio({download: never, captured: Promise.resolve(response), fullTrack: false}), response);

  // Full track: a response that arrives first still loses to a download inside the grace window.
  let releaseDownload;
  const download = new Promise(r => { releaseDownload = r; });
  const pending = waitForTrackAudio({download, captured: Promise.resolve(response), fullTrack: true, wait: () => never});
  releaseDownload(transfer);
  assert.equal(await pending, transfer);

  // Full track with no download inside the grace window falls back to the captured audio.
  assert.equal(await waitForTrackAudio({download: never, captured: Promise.resolve(response), fullTrack: true, wait: async () => {}}), response);

  // Download timed out and nothing captured.
  assert.equal(await waitForTrackAudio({download: Promise.resolve(null), captured: never, fullTrack: true}), null);
});

test('full-song fallback helpers explain Lucida failures and only accept the same song elsewhere', async () => {
  const {DOWNLOAD_BUTTON, lucidaPageNote, fallbackServices, pickMatchingTrack} = await import('../music-worker/lib.mjs');
  assert.ok(DOWNLOAD_BUTTON.test('download track'));
  assert.ok(DOWNLOAD_BUTTON.test('Download'));
  assert.ok(!DOWNLOAD_BUTTON.test('Downloader settings'));

  assert.equal(lucidaPageNote('lucida\nIktara\nAn error occurred: no accounts available for this service\nhome'), 'An error occurred: no accounts available for this service');
  assert.equal(lucidaPageNote('lucida\nIktara\nAmit Trivedi'), '');

  assert.deepEqual(fallbackServices('https://www.deezer.com/track/123'), ['qobuz', 'tidal']);
  assert.deepEqual(fallbackServices('https://open.qobuz.com/track/1'), ['tidal', 'deezer']);

  const item = {title: 'Iktara', artist: 'Amit Trivedi, Kavita Seth'};
  assert.equal(pickMatchingTrack([
    {title: 'Iktara (Lofi Remake)', artist: 'Someone Else', url: 'https://open.qobuz.com/track/1'},
    {title: 'Ek Tara', artist: 'Amit Trivedi', url: 'https://open.qobuz.com/track/2'},
    {title: 'Iktara', artist: 'Amit Trivedi', url: 'https://open.qobuz.com/track/3'},
  ], item), 'https://open.qobuz.com/track/3');
  assert.equal(pickMatchingTrack([{title: 'Iktara', artist: 'Amit Trivedi', url: 'http://127.0.0.1/x'}], item), null);
  assert.equal(pickMatchingTrack([], item), null);
});
