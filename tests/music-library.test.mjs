import test from 'node:test';
import assert from 'node:assert/strict';
import {openverseSearchUrl, jamendoTrackId, parseOpenverseResults, searchRoyaltyFree, libraryCredit} from '../creator-studio/music-library.js';
import {handleDriveFileRequest} from '../creator-studio/api/drive-file.js';

test('royalty-free search asks Openverse for Jamendo tracks that allow commercial use and edits', () => {
  const url = new URL(openverseSearchUrl('  upbeat summer  '));
  assert.equal(url.origin + url.pathname, 'https://api.openverse.org/v1/audio/');
  assert.equal(url.searchParams.get('q'), 'upbeat summer');
  assert.equal(url.searchParams.get('source'), 'jamendo');
  assert.equal(url.searchParams.get('license_type'), 'commercial,modification');
  assert.equal(url.searchParams.get('mature'), 'false');
});

test('searching by artist uses the artist and title filters, never q, and needs every word to match', () => {
  const artistOnly = new URL(openverseSearchUrl('', ' Square a  Saw ')).searchParams;
  assert.equal(artistOnly.get('creator'), 'Square + a + Saw');
  assert.equal(artistOnly.has('title'), false);
  assert.equal(artistOnly.has('q'), false);
  assert.equal(artistOnly.get('license_type'), 'commercial,modification');

  const both = new URL(openverseSearchUrl('Think About -"You"', 'Björk | O’Neil')).searchParams;
  assert.equal(both.get('title'), 'Think + About + You');
  assert.equal(both.get('creator'), 'Björk + O’Neil');
  assert.equal(both.has('q'), false);
  assert.equal(new URL(openverseSearchUrl('', 'हिंदी गाना')).searchParams.get('creator'), 'हिंदी + गाना');
  assert.equal(new URL(openverseSearchUrl('lofi', ' -- ')).searchParams.get('q'), 'lofi');
});

test('an artist alone is enough to search', async () => {
  let asked;
  const fetchImpl = async url => { asked = new URL(url); return {ok: true, status: 200, json: async () => ({results: []})}; };
  await searchRoyaltyFree('', {artist: 'Kellee Maize', fetchImpl});
  assert.equal(asked.searchParams.get('creator'), 'Kellee + Maize');
  assert.deepEqual(await searchRoyaltyFree('', {artist: ' - ', fetchImpl: () => { throw Error('should not fetch'); }}), []);
});

test('only Jamendo storage URLs with a numeric track id are accepted', () => {
  assert.equal(jamendoTrackId('https://prod-1.storage.jamendo.com/?trackid=1761753&format=mp32'), '1761753');
  assert.equal(jamendoTrackId('http://prod-1.storage.jamendo.com/?trackid=1'), null);
  assert.equal(jamendoTrackId('https://storage.jamendo.com.evil.test/?trackid=1'), null);
  assert.equal(jamendoTrackId('https://prod-1.storage.jamendo.com/?trackid=../x'), null);
  assert.equal(jamendoTrackId('not a url'), null);
});

test('Openverse results become tracks with a licence credit, dropping non-commercial licences', () => {
  const tracks = parseOpenverseResults({results: [
    {title: 'Think About You', creator: 'Square a Saw', url: 'https://prod-1.storage.jamendo.com/?trackid=1761753&format=mp32', license: 'by', license_version: '3.0', duration: 176000, foreign_landing_url: 'https://www.jamendo.com/track/1761753'},
    {title: 'No Commercial', creator: 'X', url: 'https://prod-1.storage.jamendo.com/?trackid=5&format=mp32', license: 'by-nc', license_version: '3.0'},
    {title: 'Elsewhere', creator: 'Y', url: 'https://freesound.org/x.mp3', license: 'cc0'},
  ]});
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].trackId, '1761753');
  assert.equal(tracks[0].duration, 176);
  assert.equal(tracks[0].credit, 'Music: “Think About You” by Square a Saw (CC BY 3.0, via Jamendo).');
  assert.equal(libraryCredit({title: 'T', artist: '', license: 'cc0', licenseVersion: '1.0'}), 'Music: “T” (CC0 1.0, via Jamendo).');
});

test('searchRoyaltyFree reports rate limits and empty queries cleanly', async () => {
  assert.deepEqual(await searchRoyaltyFree('   ', {fetchImpl: () => { throw Error('should not fetch'); }}), []);
  await assert.rejects(() => searchRoyaltyFree('lofi', {fetchImpl: async () => ({ok: false, status: 429})}), /busy/);
  const out = await searchRoyaltyFree('lofi', {fetchImpl: async () => ({ok: true, status: 200, json: async () => ({results: []})})});
  assert.deepEqual(out, []);
});

test('the relay only fetches Jamendo MP3s by numeric id, same-origin, as downloads', async () => {
  const req = q => new Request('https://example.com/api/drive-file?' + q, {headers: {'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'cors'}});
  const calls = [];
  const mp3 = async url => { calls.push(url); return new Response(new Uint8Array([1, 2, 3]), {status: 200, headers: {'content-type': 'audio/mpeg', 'content-length': '3'}}); };

  assert.equal((await handleDriveFileRequest(new Request('https://example.com/api/drive-file?jamendo=123'), mp3)).status, 403);
  assert.equal((await handleDriveFileRequest(req('jamendo=https://evil.test'), mp3)).status, 400);
  assert.equal(calls.length, 0);

  const ok = await handleDriveFileRequest(req('jamendo=1761753'), mp3);
  assert.equal(ok.status, 200);
  assert.equal(calls[0], 'https://prod-1.storage.jamendo.com/?trackid=1761753&format=mp32');
  assert.equal(ok.headers.get('content-type'), 'audio/mpeg');
  assert.match(ok.headers.get('content-disposition'), /^attachment/);

  const html = async () => new Response('<html>', {status: 200, headers: {'content-type': 'text/html'}});
  assert.equal((await handleDriveFileRequest(req('jamendo=1'), html)).status, 415);
  const huge = async () => new Response(new Uint8Array([1]), {status: 200, headers: {'content-type': 'audio/mpeg', 'content-length': String(3e7)}});
  assert.equal((await handleDriveFileRequest(req('jamendo=1'), huge)).status, 413);
});
