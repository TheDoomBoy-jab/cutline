import test from 'node:test';
import assert from 'node:assert/strict';
import {spotifyTrackUrl} from '../creator-studio/spotify-reference.js';
import spotifyLookup from '../creator-studio/api/_lib/spotify.js';
import vaultHandler from '../creator-studio/api/vault.js';

function response() {
  return {headers:{}, setHeader(key,value){this.headers[key]=value;return this;},
    status(code){this.code=code;return this;},json(data){this.data=data;return this;}};
}

test('Spotify reference accepts only a canonical track URL', () => {
  const id='0Lr4kGOYn9l83EjuK6cZFQ';
  assert.equal(spotifyTrackUrl(`https://open.spotify.com/track/${id}?si=abc`),`https://open.spotify.com/track/${id}`);
  assert.equal(spotifyTrackUrl('https://open.spotify.com/playlist/'+id),null);
  assert.equal(spotifyTrackUrl('https://open.spotify.com.evil.test/track/'+id),null);
  assert.equal(spotifyTrackUrl('http://open.spotify.com/track/'+id),null);
});

test('Spotify lookup returns metadata only and never audio bytes or preview URLs', async () => {
  const originalFetch=globalThis.fetch;
  let requested;
  globalThis.fetch=async url=>{
    requested=url;
    return Response.json({title:'A sample track',thumbnail_url:'https://i.scdn.co/image/abc123',html:'<iframe>not returned</iframe>',preview_url:'https://audio.example/music.mp3'});
  };
  try {
    const res=response();
    await spotifyLookup({method:'GET',url:'/api/vault?action=spotify&url='+encodeURIComponent('https://open.spotify.com/track/0Lr4kGOYn9l83EjuK6cZFQ')},res);
    assert.equal(res.code,200);
    assert.equal(new URL(requested).hostname,'open.spotify.com');
    assert.deepEqual(res.data,{title:'A sample track',url:'https://open.spotify.com/track/0Lr4kGOYn9l83EjuK6cZFQ',image:'https://i.scdn.co/image/abc123'});
    const bad=response();
    await spotifyLookup({method:'GET',url:'/api/vault?action=spotify&url='+encodeURIComponent('https://evil.example/track/0Lr4kGOYn9l83EjuK6cZFQ')},bad);
    assert.equal(bad.code,400);
  } finally {globalThis.fetch=originalFetch;}
});

test('Spotify lookup accepts the current Spotify image CDN', async () => {
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async()=>Response.json({title:'A track',thumbnail_url:'https://image-cdn-fa.spotifycdn.com/image/ab6742d3000052b7c5ca00fc925d62117c1f8c27'});
  try {
    const res=response();
    await spotifyLookup({method:'GET',url:'/api/vault?action=spotify&url='+encodeURIComponent('https://open.spotify.com/track/0Lr4kGOYn9l83EjuK6cZFQ')},res);
    assert.equal(res.data.image,'https://image-cdn-fa.spotifycdn.com/image/ab6742d3000052b7c5ca00fc925d62117c1f8c27');
  } finally {globalThis.fetch=originalFetch;}
});

test('Spotify lookup uses the existing vault function route', async () => {
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async()=>Response.json({title:'A track'});
  try {
    const res=response();
    await vaultHandler({method:'GET',url:'/api/vault?action=spotify&url='+encodeURIComponent('https://open.spotify.com/track/0Lr4kGOYn9l83EjuK6cZFQ')},res);
    assert.equal(res.code,200);
    assert.equal(res.data.title,'A track');
  } finally {globalThis.fetch=originalFetch;}
});
