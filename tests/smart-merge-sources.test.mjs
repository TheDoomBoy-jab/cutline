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
