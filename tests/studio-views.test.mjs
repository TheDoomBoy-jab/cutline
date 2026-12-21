import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {viewForHash} from '../creator-studio/studio-views.js';

const read = path => readFile(new URL('../creator-studio/' + path, import.meta.url), 'utf8');

test('section links open the view that holds the section', () => {
  assert.equal(viewForHash('#reel-library'), 'library');
  assert.equal(viewForHash('#live-insights'), 'insights');
  assert.equal(viewForHash('#account-reels'), 'insights', 'the Instagram callback hash');
  for (const hash of ['', '#studio', '#merge', '#assistant-heading', '#guest']) assert.equal(viewForHash(hash), 'studio');
});

test('the studio opens on the view that holds the agent chat', async () => {
  const html = await read('index.html');
  assert.match(html, /<main id="studio" data-view="studio">/);
  const css = await read('studio-views.css');
  assert.doesNotMatch(css.match(/data-view="studio"\][^{]*display: none/s)?.[0] || '', /assistant/);
});

test('every page-section link still points at something', async () => {
  const html = await read('index.html');
  const nav = html.match(/<nav aria-label="Page sections">.*?<\/nav>/s)[0];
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
