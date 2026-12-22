import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, stat} from 'node:fs/promises';

const site = new URL('../creator-studio/', import.meta.url);
const read = name => readFile(new URL(name, site), 'utf8');
const html = await read('index.html');

test('the studio shows one numbered set of steps', () => {
  assert.equal(html.match(/data-stage="/g).length, 5);
  for (let i = 1; i <= 5; i++) assert.ok(html.includes(`0${i} / 05`));
  assert.doesNotMatch(html, /class="flow-pill[^"]*"[^>]*>\s*\d/, 'shortcuts carry no numbers');
  assert.doesNotMatch(html, /<h3>0\d \//, 'panels inside a step carry no step numbers');
});

test('controls that need a video start hidden and app.js reveals them', async () => {
  const gated = html.match(/<[^>]*data-needs-reel[^>]*>/g);
  assert.ok(gated.length >= 4);
  for (const tag of gated) assert.match(tag, /\shidden[\s>]/, tag);
  assert.match(html, /id="active-reel-bar"[^>]*data-needs-reel/);
  assert.match(html, /id="review-shortcuts"[^>]*hidden/);
  assert.match(await read('app.js'), /querySelectorAll\('\[data-needs-reel\]'\)/);
});

test('the hero clip ships with the site and can be paused', async () => {
  for (const name of ['art/opening-before-after.mp4', 'art/opening-before-after.webp']) {
    assert.ok(html.includes(name));
    const {size} = await stat(new URL(name, site));
    assert.ok(size > 0 && size < 400_000, `${name} stays light`);
  }
  assert.match(html, /id="opening-demo-toggle"/);
  assert.match(await read('opening-demo.js'), /prefers-reduced-motion/);
});

test('the phone menu button controls the page sections', () => {
  assert.match(html, /id="topbar-menu"[^>]*aria-expanded="false"[^>]*aria-controls="page-sections"/);
  assert.match(html, /<nav id="page-sections"/);
});
