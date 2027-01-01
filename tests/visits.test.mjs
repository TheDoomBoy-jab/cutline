import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const source = await read('creator-studio/visits.js');

function run({ hostname = 'creator-studio-pi-three.vercel.app', search = '', webdriver = false } = {}) {
  const store = new Map();
  const added = [];
  const window = {};
  vm.runInNewContext(source, {
    window,
    navigator: { webdriver },
    location: { hostname, search },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    document: { createElement: () => ({}), head: { append: (s) => added.push(s) } },
  });
  return { added, store, vaq: window.vaq };
}

test('visits report the page path only, never the query or hash', () => {
  const { added, vaq } = run();
  assert.equal(added[0].src, '/_vercel/insights/script.js');
  const [name, beforeSend] = vaq[0];
  assert.equal(name, 'beforeSend');
  assert.equal(beforeSend({ type: 'pageview', url: 'https://x.vercel.app/?code=1#access_token=secret' }).url, 'https://x.vercel.app/');
});

test('automated browsers, local copies and opted-out browsers are not counted', () => {
  assert.equal(run({ webdriver: true }).added.length, 0);
  assert.equal(run({ hostname: 'localhost' }).added.length, 0);
  const out = run({ search: '?count-me-out' });
  assert.equal(out.added.length, 0);
  assert.equal(out.store.get('va-disable'), '1');
});

test('both sites ship the same counter on their public pages', async () => {
  assert.equal(await read('pattern-atlas/visits.js'), source);
  for (const page of ['creator-studio/index.html', 'creator-studio/creators.html', 'creator-studio/check.html', 'creator-studio/judge-demo.html', 'creator-studio/merge.html', 'pattern-atlas/index.html', 'brand-desk/index.html']) {
    assert.match(await read(page), /<script src="visits\.js"><\/script>/, page);
  }
});
