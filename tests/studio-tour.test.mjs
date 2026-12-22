import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {STEPS, ROUTES, STOP_NAMES, FIRST_RUN} from '../creator-studio/tour/steps.js';
import {drip, POSES} from '../creator-studio/tour/drip.js';
import {jitter, setStill, pop, POP, keys, onTwos, countUp} from '../creator-studio/tour/kit.js';

const site = new URL('../creator-studio/', import.meta.url);
const read = path => readFile(new URL(path, site), 'utf8');

test('every tool the person listed has a tour stop', () => {
  const titles = STEPS.map(step => step.title.toLowerCase());
  for (const name of ['timeline', 'story structure', 'series notes', 'cover with ai review', 'audience sim', 'review your cuts', 'smart merge', 'captions', 'music', 'my explorer', 'creators']) {
    assert.ok(titles.includes(name), `missing stop: ${name}`);
  }
  assert.equal(STEPS[STEPS.length - 1].id, 'pick', 'ends with "which one should I use"');
});

test('each stop says what it is, how to use it and when to use it', () => {
  for (const step of STEPS) {
    assert.ok(step.what.length > 20, step.id);
    if (step.id === 'pick') continue;
    assert.ok(step.how.length >= 2 && step.how.length <= 3, `${step.id} has 2-3 steps`);
    assert.ok(step.when.length > 10, step.id);
    assert.ok(step.title.includes(step.mark), `${step.id}: highlighted word is in the title`);
    assert.ok(POSES[step.guide.pose], `${step.id}: Drip pose exists`);
  }
});

test('"Show me" targets exist in the studio markup', async () => {
  const html = await read('index.html');
  const editor = await read('editor.js');
  for (const step of STEPS) {
    const target = step.target;
    if (!target) continue;
    if (target.href) { assert.ok(html.includes(`href="${target.href}"`), step.id); continue; }
    if (target.stage) assert.ok(html.includes(`data-stage="${target.stage}"`), `${step.id}: stage button`);
    const sel = target.sel || '';
    if (sel.startsWith('#')) assert.ok(html.includes(`id="${sel.slice(1)}"`), `${step.id}: ${sel}`);
    else if (sel.startsWith('.editor')) {
      assert.match(editor, /root\.className = 'editor panel'/);
      const detail = sel.split('details.')[1];
      if (detail) assert.ok(editor.includes(`class="studio-disclosure ${detail}"`), `${step.id}: ${detail} panel`);
    }
    if (target.fallback) assert.ok(html.includes(`id="${target.fallback.slice(1)}"`), step.id);
  }
});

test('routes only name real stops', () => {
  for (const route of ROUTES) {
    assert.ok(route.stops.length >= 2 && route.stops.length <= 5, route.id);
    for (const stop of route.stops) assert.ok(STOP_NAMES[stop], `${route.id}: ${stop}`);
  }
});

test('animation is the same for the same time, and still under reduced motion', () => {
  assert.equal(jitter(3, 1.25, 2), jitter(3, 1.25, 2));
  assert.ok(Math.abs(jitter(3, 1.25, 2)) <= 2);
  setStill(true);
  assert.equal(jitter(3, 1.25, 2), 0);
  setStill(false);
  assert.equal(pop(0, 1), 0);
  assert.equal(pop(5, 1), 1);
  assert.equal(POP.at(-1), 1);
  assert.equal(keys([[0, 0], [1, 10]], 2), 10);
  assert.equal(onTwos(0.1), 1 / 12);
  assert.equal(countUp(10, 0, 1, 85), 85);
});

test('Drip draws in every pose, with a dark-mode rim on its limbs', () => {
  for (const pose of Object.keys(POSES)) {
    const svg = drip(pose);
    assert.match(svg, /^<g class="drip">/);
    assert.match(svg, /drip-rim/);
  }
  assert.doesNotMatch(drip('hello', {arms: false}), /Q\d/);
  assert.match(drip('hello', {blink: true}), /M68 132q14 8 28 0/);
});

test('the tour is offered once on the studio page', async () => {
  const html = await read('index.html');
  assert.ok(html.includes('src="tour/tour.js"') && html.includes('href="tour/tour.css"'));
  assert.equal((html.match(/data-tour-open/g) || []).length, 1, 'only the top bar Tour button');
  assert.ok(!html.includes('#tour"'), 'no extra tour links');
  const js = await read('tour/tour.js');
  assert.match(js, /showModal\(\)/);
  assert.doesNotMatch(js, /tour-nudge/);
  // The full tour opens only from a click, the #tour link or a reduced-motion change.
  assert.equal((js.match(/\bopen\((0|state\.index)\)/g) || []).length, 3);
});

test('Drip gives a short first-visit tour that never blocks the page', async () => {
  assert.ok(FIRST_RUN.length <= 6);
  const html = await read('index.html');
  for (const stop of FIRST_RUN) {
    assert.ok(stop.title && stop.text.length > 20, stop.id);
    assert.ok(POSES[stop.pose], `${stop.id}: pose`);
    if (!stop.sel.length) continue;
    const found = stop.sel.some(sel => {
      if (sel.startsWith('#')) return html.includes(`id="${sel.slice(1)}"`);
      const [tag, cls] = sel.includes('.') ? sel.split('.') : ['', sel];
      return html.includes(`class="${cls}`) || html.includes(` ${cls}"`) || html.includes(`<${tag} class="${cls}`);
    });
    assert.ok(found, `${stop.id}: one of ${stop.sel.join(', ')} is in the page`);
  }
  const js = await read('tour/firstrun.js');
  assert.ok(html.includes('src="tour/firstrun.js"'));
  assert.doesNotMatch(js, /showModal|role="dialog"|aria-modal|inert/, 'not a modal: the page keeps working');
  assert.doesNotMatch(js, />Skip|data-tour-close/, 'a step everyone takes once');
  assert.match(js, /localStorage\.setItem\(DONE_KEY, '1'\)/);
});
