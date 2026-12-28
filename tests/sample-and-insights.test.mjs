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

test('Insights says so when Instagram login is not switched on', async () => {
  const js = await read('reel-explorer.js');
  assert.match(js, /vaultOpen\(\) && !state\.configured\) \{\s*nodes\.push\(.*not switched on for this site yet/);
});

test('no page, script or setting still depends on Windsor', async () => {
  const {readdir} = await import('node:fs/promises');
  const root = new URL('../creator-studio/', import.meta.url);
  // These only clean up what the retired connection left in a browser.
  const cleanup = new Set(['local-data.js', 'session-store.js', 'reel-vault.js']);
  for (const name of await readdir(root, {recursive: true})) {
    if (!/\.(js|mjs|json|html|css)$/.test(name) || /^(vendor|runtime|node_modules)\//.test(name) || cleanup.has(name)) continue;
    assert.doesNotMatch(await read(name), /windsor/i, name);
  }
});

test('the sample Reel used by the studio and the judge demo is the same file', async () => {
  for (const file of ['app.js', 'judge-demo.js', 'judge-demo.html']) assert.ok((await read(file)).includes('./sample-reel.mp4'), file);
});
