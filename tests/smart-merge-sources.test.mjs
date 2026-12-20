import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLinks, driveDownloadUrl, isVideoFile} from '../creator-studio/merge-sources.js';
import {parseFolderView, folderIdFrom, listDriveFolder, decodeEntities} from '../creator-studio/api/_lib/drive.js';
import {snapWordsToAudio, reviewNote, phrasesFromWords, cleanWords} from '../creator-studio/take-plan.js';

const entry = (id, href, name) => `<div class="flip-entry" id="entry-${id}" tabindex="0" role="link"><div class="flip-entry-info"><a href="${href}" target="_blank"><div class="flip-entry-visual"><div class="flip-entry-icon"><div aria-label="x"></div></div></div><div class="flip-entry-title">${name}</div></a></div><div class="flip-entry-last-modified"><div>6/25/22</div></div></div>`;
// Shape copied from Drive's embedded folder view (drive.google.com/embeddedfolderview).
const page = (title, ...entries) => `<html><head><title>${title}</title></head><body><div class="flip-entries">${entries.join('')}</div></body></html>`;
const FOLDER = '1oow464Z4Et95RAwtRZn6dLOFb_YYpLwL';
const ROOT = '15uNXeRBIhVvZJIhL4yTw4IsStMhUaaxl';

test('parseLinks recognises Drive folders, Drive files and direct videos', () => {
  const links = parseLinks(`https://drive.google.com/drive/folders/${ROOT}?usp=sharing
    https://drive.google.com/file/d/13AhW1Z1GYGaiTpJ0Pr2TTXoQivb6jx-a/view?usp=drive_link,
    https://drive.google.com/open?id=1cKSdgtWrPgvEsBGmjWALOH33taGyVXKb
    https://example.com/raw/take%201.mov
    https://drive.google.com/drive/folders/${ROOT}
    http://insecure.example.com/a.mp4 https://example.com/page`);
  assert.deepEqual(links, [
    {kind: 'drive-folder', id: ROOT},
    {kind: 'drive-file', id: '13AhW1Z1GYGaiTpJ0Pr2TTXoQivb6jx-a'},
    {kind: 'drive-file', id: '1cKSdgtWrPgvEsBGmjWALOH33taGyVXKb'},
    {kind: 'url', url: 'https://example.com/raw/take%201.mov', name: 'take 1.mov'},
    {kind: 'unsupported', url: 'https://example.com/page'},
  ]);
  assert.match(driveDownloadUrl('abc_DEF-123456'), /^https:\/\/drive\.usercontent\.google\.com\/download\?id=abc_DEF-123456&export=download&confirm=t$/);
  assert.ok(isVideoFile({name: 'IMG_0001.MOV', type: ''}));
  assert.ok(!isVideoFile({name: 'notes.txt', type: 'text/plain'}));
});

test('parseFolderView reads names, ids and kinds; entities are decoded', () => {
  const view = parseFolderView(page('UGC &amp; co',
    entry(FOLDER, `https://drive.google.com/drive/folders/${FOLDER}`, 'raw takes'),
    entry('13AhW1Z1GYGaiTpJ0Pr2TTXoQivb6jx-a', 'https://drive.google.com/file/d/13AhW1Z1GYGaiTpJ0Pr2TTXoQivb6jx-a/view?usp=drive_web', 'Take &#39;2&#39;.mov')));
  assert.equal(view.title, 'UGC & co');
  assert.deepEqual(view.entries, [
    {id: FOLDER, name: 'raw takes', kind: 'folder'},
    {id: '13AhW1Z1GYGaiTpJ0Pr2TTXoQivb6jx-a', name: "Take '2'.mov", kind: 'file'},
  ]);
  assert.equal(decodeEntities('&lt;b&gt; &#x41;'), '<b> A');
});

test('folderIdFrom accepts links and bare ids, rejects junk', () => {
  assert.equal(folderIdFrom(`https://drive.google.com/drive/u/0/folders/${ROOT}?usp=sharing`), ROOT);
  assert.equal(folderIdFrom(ROOT), ROOT);
  assert.equal(folderIdFrom('../../etc/passwd'), null);
});

test('listDriveFolder keeps videos, walks one level of subfolders, only calls Google', async () => {
  const calls = [];
  const pages = {
    [ROOT]: page('Brand UGC', entry(FOLDER, `https://drive.google.com/drive/folders/${FOLDER}`, 'day 2'),
      entry('1aaaaaaaaaaaaaaaaaaaaaaaaaaa', 'https://drive.google.com/file/d/1aaaaaaaaaaaaaaaaaaaaaaaaaaa/view', 'IMG_0001.MOV'),
      entry('1bbbbbbbbbbbbbbbbbbbbbbbbbbb', 'https://drive.google.com/file/d/1bbbbbbbbbbbbbbbbbbbbbbbbbbb/view', 'brief.pdf')),
    [FOLDER]: page('day 2', entry('1cccccccccccccccccccccccccccc', 'https://drive.google.com/file/d/1cccccccccccccccccccccccccccc/view', 'IMG_0002.mp4')),
  };
  const fetchImpl = async url => {
    calls.push(url);
    const id = new URL(url).searchParams.get('id');
    return {ok: Boolean(pages[id]), status: pages[id] ? 200 : 404, text: async () => pages[id]};
  };
  const listing = await listDriveFolder(ROOT, {fetchImpl});
  assert.equal(listing.title, 'Brand UGC');
  assert.deepEqual(listing.files, [
    {id: '1aaaaaaaaaaaaaaaaaaaaaaaaaaa', name: 'IMG_0001.MOV'},
    {id: '1cccccccccccccccccccccccccccc', name: 'day 2/IMG_0002.mp4'},
  ]);
  assert.ok(calls.every(u => u.startsWith('https://drive.google.com/embeddedfolderview?id=')));
  await assert.rejects(listDriveFolder('1zzzzzzzzzzzzzzzzzzzzzzzzzz', {fetchImpl}), e => e.status === 404);
});

test('snapWordsToAudio pulls word edges in to where there is sound', () => {
  const values = Array.from({length: 40}, (_, i) => (i >= 10 && i < 20 ? 0.2 : 0.001)); // sound 0.5-1.0s at 20/s
  const [w] = snapWordsToAudio([{text: 'This', start: 0.1, end: 1.4, norm: 'this'}], {rate: 20, values});
  assert.ok(w.start >= 0.45 && w.start <= 0.55, `start ${w.start}`);
  assert.ok(w.end >= 0.95 && w.end <= 1.05, `end ${w.end}`);
});

test('reviewNote flags a stretched word where Whisper may have hidden a repeat', () => {
  const [line] = phrasesFromWords(cleanWords([{text: 'So', start: 0, end: .2}, {text: 'want', start: .3, end: 1.8}]));
  assert.match(reviewNote(line), /may have skipped a quick repeat/);
  const [ok] = phrasesFromWords(cleanWords([{text: 'fine', start: 0, end: .4}]));
  assert.equal(reviewNote(ok), null);
});

test('parseProbeLog reads an iPhone HEVC .mov banner and swaps size for rotation', async () => {
  const {parseProbeLog} = await import('../creator-studio/merge-sources.js');
  const log = `Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'probe.mov':
  Duration: 00:00:12.35, start: 0.000000, bitrate: 1795 kb/s
  Stream #0:0[0x1](und): Video: hevc (Main) (hvc1 / 0x31637668), yuv420p(tv, progressive), 1920x1080, 1714 kb/s, 30 fps
      Side data:
        displaymatrix: rotation of -90.00 degrees
  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 16000 Hz, mono, fltp, 69 kb/s`;
  assert.deepEqual(parseProbeLog(log), {duration: 12.35, width: 1080, height: 1920, rotation: -90, codec: 'hevc', hasVideo: true, hasAudio: true});
  const silent = parseProbeLog('Duration: 00:01:02.50\n  Stream #0:0: Video: prores (apco), yuv422p10le, 540x960');
  assert.equal(silent.duration, 62.5);
  assert.equal(silent.hasAudio, false);
  assert.equal(parseProbeLog('garbage').hasVideo, false);
});

test('parseLinks accepts bare Drive links without https:// prefix', () => {
  const links = parseLinks('drive.google.com/drive/folders/1aaaaaaaaaaaaaaaaaaaaaaaaaaa\ndrive.google.com/file/d/1bbbbbbbbbbbbbbbbbbbbbbbbbbb/view');
  assert.deepEqual(links, [
    {kind: 'drive-folder', id: '1aaaaaaaaaaaaaaaaaaaaaaaaaaa'},
    {kind: 'drive-file', id: '1bbbbbbbbbbbbbbbbbbbbbbbbbbb'},
  ]);
});

test('driveConfirmUrlFromHtml and downloadVideo retry Google virus-scan HTML once', async () => {
  const {driveConfirmUrlFromHtml, filenameFromResponse, downloadVideo} = await import('../creator-studio/merge-sources.js');
  const html = `<form id="download-form" action="https://drive.usercontent.google.com/download" method="get">
    <input type="hidden" name="id" value="1abcdefghij123456">
    <input type="hidden" name="export" value="download">
    <input type="hidden" name="confirm" value="t">
    <input type="hidden" name="uuid" value="abcd-efgh-9999">
  </form>`;
  const retry = driveConfirmUrlFromHtml(html, 'fallback');
  assert.equal(retry, 'https://drive.usercontent.google.com/download?id=1abcdefghij123456&export=download&confirm=t&uuid=abcd-efgh-9999');

  const fakeRes = {headers: new Headers({'content-disposition': 'attachment; filename="IMG_4321.MOV"', 'content-type': 'video/quicktime'})};
  assert.equal(filenameFromResponse(fakeRes, 'drive-12345678.mp4'), 'IMG_4321.MOV');

  const noDisp = {headers: new Headers({'content-type': 'video/quicktime'})};
  assert.equal(filenameFromResponse(noDisp, 'drive-12345678.mp4'), 'drive-12345678.mov');

  const calls = [];
  const fakeFetch = async url => {
    calls.push(url);
    if (calls.length === 1) {
      return {ok: true, headers: new Headers({'content-type': 'text/html; charset=utf-8'}), text: async () => html};
    }
    const bytes = new Uint8Array([0, 0, 0, 24]);
    return {
      ok: true,
      headers: new Headers({'content-type': 'video/quicktime', 'content-disposition': 'attachment; filename="iphone_take.MOV"', 'content-length': String(bytes.byteLength)}),
      body: new ReadableStream({start(c) { c.enqueue(bytes); c.close(); }}),
    };
  };
  const file = await downloadVideo('https://drive.usercontent.google.com/download?id=1abcdefghij123456&export=download&confirm=t', 'drive-1abcdefg.mp4', {fetchImpl: fakeFetch});
  assert.equal(calls.length, 2);
  assert.equal(file.name, 'iphone_take.MOV');
  assert.equal(file.type, 'video/quicktime');
});

test('parseFolderView handles reversed id/class attributes', () => {
  const {entries} = parseFolderView('<div id="entry-1xxxxxxxxxxxxxxxxxxxxxxxx" class="flip-entry foo"><a href="https://drive.google.com/file/d/1xxxxxxxxxxxxxxxxxxxxxxxx/view"></a><div class="flip-entry-title">take_01.mov</div></div>');
  assert.deepEqual(entries, [{id: '1xxxxxxxxxxxxxxxxxxxxxxxx', name: 'take_01.mov', kind: 'file'}]);
});

test('drive-file Edge relay blocks cross-site/invalid requests and streams confirmed Drive videos', async () => {
  const {handleDriveFileRequest} = await import('../creator-studio/api/drive-file.js');

  const badMethod = await handleDriveFileRequest(new Request('https://example.com/api/drive-file?id=1abcdefghij123456', {method: 'POST'}));
  assert.equal(badMethod.status, 405);

  const crossSite = await handleDriveFileRequest(new Request('https://example.com/api/drive-file?id=1abcdefghij123456', {
    headers: {'sec-fetch-site': 'cross-site'},
  }));
  assert.equal(crossSite.status, 403);

  const noHeader = await handleDriveFileRequest(new Request('https://example.com/api/drive-file?id=1abcdefghij123456'));
  assert.equal(noHeader.status, 403);

  const navigate = await handleDriveFileRequest(new Request('https://example.com/api/drive-file?id=1abcdefghij123456', {
    headers: {'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'navigate'},
  }));
  assert.equal(navigate.status, 403);

  const badId = await handleDriveFileRequest(new Request('https://example.com/api/drive-file?id=https://evil.example', {
    headers: {'sec-fetch-site': 'same-origin'},
  }));
  assert.equal(badId.status, 400);

  const calls = [];
  const fakeFetch = async url => {
    calls.push(url);
    if (calls.length === 1) {
      return new Response('<form id="download-form"><input name="id" value="1abcdefghij123456"><input name="uuid" value="relay-uuid-1"></form>', {
        status: 200,
        headers: {'content-type': 'text/html; charset=utf-8'},
      });
    }
    return new Response(new Uint8Array([0, 0, 0, 24]), {
      status: 200,
      headers: {
        'content-type': 'video/quicktime',
        'content-disposition': 'attachment; filename="IMG_6181.MOV"',
        'content-length': '4',
      },
    });
  };
  const ok = await handleDriveFileRequest(new Request('https://example.com/api/drive-file?id=1abcdefghij123456', {
    headers: {'sec-fetch-site': 'same-origin'},
  }), fakeFetch);
  assert.equal(ok.status, 200);
  assert.equal(calls.length, 2);
  assert.match(calls[1], /uuid=relay-uuid-1/);
  assert.equal(ok.headers.get('content-type'), 'video/quicktime');
  assert.equal(ok.headers.get('content-disposition'), 'attachment; filename="IMG_6181.MOV"');
  assert.equal(ok.headers.get('x-content-type-options'), 'nosniff');
});

test('drive-file Edge relay refuses non-video files and forces downloads', async () => {
  const {handleDriveFileRequest} = await import('../creator-studio/api/drive-file.js');
  const req = () => new Request('https://example.com/api/drive-file?id=1abcdefghij123456', {
    headers: {'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'cors'},
  });
  const serve = (type, extra = {}) => async () => new Response(new Uint8Array([1, 2]), {status: 200, headers: {'content-type': type, ...extra}});

  assert.equal((await handleDriveFileRequest(req(), serve('image/svg+xml'))).status, 415);
  assert.equal((await handleDriveFileRequest(req(), serve('application/javascript'))).status, 415);
  assert.equal((await handleDriveFileRequest(req(), serve('video/mp4', {'content-length': String(2e9)}))).status, 413);

  const inline = await handleDriveFileRequest(req(), serve('application/octet-stream', {'content-disposition': 'inline; filename="clip.mp4"'}));
  assert.equal(inline.status, 200);
  assert.equal(inline.headers.get('content-disposition'), 'attachment; filename="clip.mp4"');

  const bare = await handleDriveFileRequest(req(), serve('video/mp4'));
  assert.equal(bare.headers.get('content-disposition'), 'attachment');
  assert.equal(bare.headers.get('content-type'), 'video/mp4');
});
