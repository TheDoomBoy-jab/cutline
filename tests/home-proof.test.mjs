import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {TAKES, kept, seconds, takesCsv, totals} from '../creator-studio/take-proof.js';

const read = name => readFile(new URL(`../creator-studio/${name}`, import.meta.url), 'utf8');
const text = html => html.split(/<[^>]*>/).join('').split(/\s+/).join(' ');

test('the numbers printed on the pages are the sums of the nine takes', async () => {
  const sum = totals();
  assert.deepEqual([TAKES.length, seconds(sum.filmed), seconds(sum.trimmed), seconds(sum.kept)], [9, '77.9', '23.2', '54.7']);
  assert.equal(Math.round(sum.share * 100), 30);
  const home = text(await read('index.html')), check = text(await read('check.html'));
  for (const page of [home, check]) for (const number of ['77.9', '54.7', '55-second', 'about 3 minutes']) assert.ok(page.includes(number), number);
  assert.ok(home.includes(`${Math.round(sum.share * 100)}% shorter`));
});

test('every take keeps one piece that lies inside what was filmed', () => {
  for (const take of TAKES) assert.ok(take.from >= 0 && take.from < take.to && take.to <= take.filmed, `take ${take.take}`);
});

test('the download adds up to the same total', () => {
  const rows = takesCsv().trim().split('\n').slice(1).map(row => row.split(','));
  assert.equal(rows.length, 11);
  assert.equal(seconds(rows.reduce((total, row) => total + Number(row[4]), 0)), seconds(totals().kept));
  assert.equal(kept(TAKES[0]).toFixed(2), rows[0][4]);
});

test('the home page labels the time as an estimate and Brand Desk as a sample', async () => {
  const home = await read('index.html');
  assert.match(home, /is-told">Estimate<\/span> The 3 minutes is from the person who made it/);
  assert.match(home, /is-sample">Sample<\/span> The rules on Brand Desk are made up, and no brand has reviewed a cut there/);
  assert.match(text(await read('check.html')), /We don’t know yet/);
});

test('the opening keeps one way in without sign-in, and motion is optional', async () => {
  const home = await read('index.html');
  const hero = home.slice(home.indexOf('<div id="hero"'), home.indexOf('id="two-sites"'));
  assert.match(hero, /id="home-clips" type="file"[^>]*multiple/);
  assert.match(hero, /data-guest-studio aria-controls="studio-workspace"/);
  for (const file of ['home.js', 'take-board.js', 'check.js']) assert.match(await read(file), /prefers-reduced-motion: reduce/, file);
});
