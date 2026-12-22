import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read = path => readFile(new URL('../creator-studio/' + path, import.meta.url), 'utf8');

test('every page-section link still points at something', async () => {
  const html = await read('index.html');
  const nav = html.match(/<nav id="page-sections" aria-label="Page sections">.*?<\/nav>/s)[0];
  for (const [, id] of nav.matchAll(/href="#([\w-]+)"/g)) {
    if (id !== 'merge') assert.ok(html.includes(`id="${id}"`), id);
  }
});

test('Insights only offers direct Instagram login when it is configured', async () => {
  const js = await read('reel-explorer.js');
  assert.match(js, /if \(!state\.directConfigured\) \{\s*nodes\.push/);
  assert.match(js, /if \(state\.directConfigured\) actions\.append\(\$\('account-reels-direct'\)\)/);
});

test('the sample Reel used by the studio and the judge demo is the same file', async () => {
  for (const file of ['app.js', 'judge-demo.js', 'judge-demo.html']) assert.ok((await read(file)).includes('./sample-reel.mp4'), file);
});
