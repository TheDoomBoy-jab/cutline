import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Dark mode: every themed page loads the switch script in <head> (so a saved
// dark choice applies before first paint) and the night palette after the
// sticker theme (so it wins over it).
const pages = ['index.html', 'merge.html', 'creators.html', 'check.html', 'judge-demo.html'];

for (const page of pages) {
  test(`${page} loads the theme switch early and dark.css after sticker.css`, async () => {
    const html = await readFile(new URL(`../creator-studio/${page}`, import.meta.url), 'utf8');
    const head = html.slice(0, html.indexOf('</head>'));
    const script = head.search(/<script src="(\.\/)?sticker\/theme-toggle\.js"><\/script>/);
    const firstStyle = head.search(/<link rel="stylesheet"/);
    assert.ok(script > -1, 'theme-toggle.js is a classic script in <head>');
    assert.ok(script < firstStyle, 'theme-toggle.js runs before the stylesheets load');
    const sticker = head.search(/sticker\/sticker\.css/);
    const dark = head.search(/sticker\/dark\.css/);
    assert.ok(sticker > -1 && dark > sticker, 'dark.css comes after sticker.css');
  });
}

test('the switch remembers the choice under cutline-theme', async () => {
  const js = await readFile(new URL('../creator-studio/sticker/theme-toggle.js', import.meta.url), 'utf8');
  assert.match(js, /'cutline-theme'/);
  assert.match(js, /localStorage\.setItem\(KEY/);
  assert.doesNotMatch(js, /\beval\(|new Function/);
});
