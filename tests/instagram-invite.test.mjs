import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {SAMPLE_ACCOUNT, SAMPLE_NOTE, SAMPLE_REELS} from '../creator-studio/sample-insights.js';
import {accumulateHistory} from '../creator-studio/reel-metrics.js';

const read = path => readFile(new URL('../creator-studio/' + path, import.meta.url), 'utf8');

test('people learn Instagram is invite-only before the link takes them away', async () => {
  const html = await read('index.html');
  assert.match(html, /href="\/api\/instagram\/start"[^>]*>Continue with Instagram \(invite-only\)</);
  assert.match(html, /data-guest-section="#live-insights"[^>]*>Not invited\? See sample Insights</);
  assert.match(await read('reel-explorer.js'), /nodes\.push\(el\('p', 'ex-note', INVITE_ONLY\)\)/);
  // No review has been asked for, so nothing may promise one.
  for (const file of ['instagram-client.js', 'reel-vault.js', 'reel-explorer.js', 'index.html']) assert.doesNotMatch(await read(file), /Meta’s review/);
});

test('sample Reels say they are made up and carry a complete, rising history', () => {
  assert.match(SAMPLE_NOTE, /made-up numbers/);
  for (const reel of SAMPLE_REELS) {
    assert.equal(reel.accountId, SAMPLE_ACCOUNT.id);
    assert.match(reel.caption, /^Sample: /);
    assert.ok(!('permalink' in reel) && !('username' in reel));
    assert.ok(Date.parse(reel.fetchedAt) < Date.now());
    assert.ok(reel.metrics.media_views >= reel.metrics.media_reach);
    const views = accumulateHistory(reel.history, reel).map(point => point.metrics.media_views);
    assert.equal(views.length, 5);
    assert.deepEqual(views, [...views].sort((a, b) => a - b));
  }
});

test('sample numbers stay out of saved Reels, the assistant and exports', async () => {
  for (const file of ['account-reels.js', 'site-actions.js', 'published-reels.js', 'learning-ui.js']) assert.doesNotMatch(await read(file), /sample-insights/, file);
  assert.match(await read('app.js'), /!liveResult\.dataset\.sample/);
});

test('a check for accounts survives leaving the page, and a dropped one is retried', async () => {
  const js = await read('account-reels.js');
  assert.match(js, /if\(busy\)controller\?\.abort\(\)/);
  assert.match(js, /activeVault&&!checked&&!connecting\)activate\(activeVault\)/);
  assert.match(js, /error instanceof TypeError && run===epoch\) finishing = true/);
});
