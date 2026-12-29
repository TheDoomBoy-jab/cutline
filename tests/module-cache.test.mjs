import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// The site's own JS files import each other by plain URL. If a browser may
// reuse an old copy of one module after a deploy, an import of a new export
// fails and a whole tool stops loading (Dec 20: smart merge showed "could not
// load" until a hard refresh). Site JS and CSS must be revalidated on every load.
// Only /vendor/ (pinned versions) may be cached long-term.
for (const site of ['creator-studio', 'pattern-atlas', 'brand-desk']) test(`${site} modules are revalidated on every load`, async () => {
  const config = JSON.parse(await readFile(new URL(`../${site}/vercel.json`, import.meta.url), 'utf8'));
  const rule = config.headers.find(h => h.source.includes('js|mjs|css'));
  assert.ok(rule, 'a Cache-Control rule for site JS/CSS exists');
  const value = rule.headers.find(h => h.key === 'Cache-Control').value;
  assert.match(value, /max-age=0/);
  assert.match(value, /must-revalidate/);
  assert.doesNotMatch(value, /stale-while-revalidate/);
});
