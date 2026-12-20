// Studio tour: an animated walkthrough of every Cutline tool for beginners.
// What each tool is, how to use it in three steps, and when to reach for it,
// with Drip (the drop sticker) as the guide. Open it with any
// [data-tour-open] button, or the #tour link (./?guest#tour from the welcome
// page). It never opens by itself: first-time visitors get a small "New here?"
// sticker instead, so nothing covers the studio or the assistant.
// Skip with the ✕, Esc or "Skip tour"; replay from the Tour button any time.
import {STEPS, ROUTES, STOP_NAMES} from './steps.js';
import {SCENES, SCENE_LENGTH} from './scenes.js';
import {drip} from './drip.js';
import {setStill, isStill, onTwos, jitter, smooth, lerp} from './kit.js';
import {goToSection} from '../section-nav.js';

const SEEN_KEY = 'cutline-tour-seen';
const NS = 'http://www.w3.org/2000/svg';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const state = {index: 0, route: ROUTES[0], open: false};
let dialog, sceneLayer, guideLayer, frame = 0, sceneStart = 0, draw = null;
let guideFrom = null, guideTo = STEPS[0].guide, guideStart = 0, guideKey = '';

function seen() { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; } }
function markSeen() { try { localStorage.setItem(SEEN_KEY, '1'); } catch {} }
function esc(text) { return String(text).replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[ch])); }

function build() {
  dialog = document.createElement('dialog');
  dialog.className = 'tour';
  dialog.setAttribute('aria-labelledby', 'tour-title');
  dialog.innerHTML = `
    <div class="tour-top">
      <p class="tour-brand"><span aria-hidden="true">✳</span> Studio tour</p>
      <ol class="tour-dots">${STEPS.map((step, i) => `<li><button type="button" class="tour-dot" data-go="${i}" aria-label="Stop ${i + 1} of ${STEPS.length}: ${esc(step.title)}" title="${esc(step.title)}"></button></li>`).join('')}</ol>
      <button type="button" class="tour-skip" data-tour-close>Skip tour <span aria-hidden="true">✕</span></button>
    </div>
    <div class="tour-body">
      <div class="tour-stage">
        <svg viewBox="0 0 480 300" role="img" aria-label="Animated picture of this tool"><g class="tour-scene"></g><g class="tour-guide"></g></svg>
      </div>
      <section class="tour-card">
        <p class="tour-kicker"></p>
        <h2 id="tour-title" class="tour-title"></h2>
        <p class="tour-what"></p>
        <div class="tour-how"><h3>How to use it</h3><ol></ol></div>
        <div class="tour-routes" role="group" aria-label="What do you have?"></div>
        <p class="tour-route-text" aria-live="polite"></p>
        <p class="tour-when"><strong>Use it when</strong><span></span></p>
        <button type="button" class="tour-show">Show me <span aria-hidden="true">→</span></button>
      </section>
    </div>
    <div class="tour-foot">
      <button type="button" class="tour-back">← Back</button>
      <span class="tour-mid"><span class="tour-count" aria-hidden="true"></span><button type="button" class="tour-replay" title="Play this picture again">↻ Replay</button></span>
      <button type="button" class="tour-next">Next →</button>
    </div>`;
  document.body.appendChild(dialog);
  sceneLayer = dialog.querySelector('.tour-scene');
  guideLayer = dialog.querySelector('.tour-guide');

  dialog.querySelector('.tour-routes').innerHTML = ROUTES.map(route =>
    `<button type="button" data-route="${route.id}" aria-pressed="false">${esc(route.label)}</button>`).join('');

  dialog.addEventListener('click', event => {
    const go = event.target.closest('[data-go]');
    if (go) return show(Number(go.dataset.go));
    if (event.target.closest('[data-tour-close]')) return close();
    if (event.target.closest('.tour-back')) return show(state.index - 1);
    if (event.target.closest('.tour-next')) return state.index === STEPS.length - 1 ? close() : show(state.index + 1);
    if (event.target.closest('.tour-replay')) { sceneStart = performance.now(); if (isStill()) tick(sceneStart); return; }
    if (event.target.closest('.tour-show')) return showMe(STEPS[state.index]);
    const route = event.target.closest('[data-route]');
    if (route) return pickRoute(route.dataset.route);
    // A click on the backdrop (outside the box) closes it, like Esc.
    if (event.target === dialog) close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.target.matches('input, textarea, select')) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); if (state.index < STEPS.length - 1) show(state.index + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); if (state.index > 0) show(state.index - 1); }
  });
  dialog.addEventListener('close', () => {
    state.open = false;
    cancelAnimationFrame(frame);
    markSeen();
    hideNudge();
  });
}

function pickRoute(id) {
  state.route = ROUTES.find(route => route.id === id) || ROUTES[0];
  for (const button of dialog.querySelectorAll('[data-route]')) button.setAttribute('aria-pressed', String(button.dataset.route === state.route.id));
  dialog.querySelector('.tour-route-text').textContent = `Your route: ${state.route.stops.map(stop => STOP_NAMES[stop]).join(' → ')}`;
  if (state.open && isStill()) tick(performance.now());
}

function titleMarkup(step) {
  const safe = esc(step.title), mark = esc(step.mark || '');
  const at = mark ? safe.indexOf(mark) : -1;
  if (at < 0) return safe;
  return `${safe.slice(0, at)}<mark class="tour-swipe">${mark}</mark>${safe.slice(at + mark.length)}`;
}

function show(index) {
  index = Math.max(0, Math.min(STEPS.length - 1, index));
  const previous = STEPS[state.index];
  state.index = index;
  const step = STEPS[index];
  const isPick = step.id === 'pick';
  dialog.dataset.step = step.id;
  dialog.querySelector('.tour-kicker').textContent = `${index + 1} / ${STEPS.length} · ${step.kicker}`;
  dialog.querySelector('.tour-title').innerHTML = titleMarkup(step);
  dialog.querySelector('.tour-what').textContent = step.what;
  const how = dialog.querySelector('.tour-how');
  how.hidden = !step.how.length;
  how.querySelector('ol').innerHTML = step.how.map(line => `<li>${esc(line)}</li>`).join('');
  const when = dialog.querySelector('.tour-when');
  when.hidden = !step.when;
  when.querySelector('span').textContent = step.when;
  dialog.querySelector('.tour-routes').hidden = !isPick;
  dialog.querySelector('.tour-route-text').hidden = !isPick;
  if (isPick) pickRoute(state.route.id);
  dialog.querySelector('.tour-show').hidden = !step.target;
  dialog.querySelector('.tour-back').disabled = index === 0;
  dialog.querySelector('.tour-next').innerHTML = index === STEPS.length - 1 ? 'Start editing ✓' : 'Next →';
  dialog.querySelector('.tour-count').textContent = `${index + 1} of ${STEPS.length}`;
  dialog.querySelectorAll('.tour-dot').forEach((dot, i) => {
    dot.classList.toggle('is-done', i < index);
    if (i === index) dot.setAttribute('aria-current', 'step'); else dot.removeAttribute('aria-current');
  });
  // Restart the highlighter swipe and the card's slap-on.
  const card = dialog.querySelector('.tour-card');
  card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in');

  dialog.scrollTop = 0;
  sceneLayer.replaceChildren();
  draw = SCENES[step.id](sceneLayer, state);
  sceneStart = performance.now();
  guideFrom = previous && previous !== step ? currentGuideSpot() : null;
  guideTo = step.guide;
  guideStart = sceneStart;
  tick(sceneStart);
}

let lastGuide = {x: 4, y: 188, s: 0.46};
function currentGuideSpot() { return {...lastGuide}; }

// Drip hops from the last spot to this step's spot, on twos, then idles:
// a small bob, a blink every few seconds.
function drawGuide(now) {
  const t = (now - guideStart) / 1000;
  const still = isStill();
  const k = still || !guideFrom ? 1 : smooth(0, 0.5, onTwos(t));
  const from = guideFrom || guideTo;
  const x = lerp(from.x, guideTo.x, k), s = lerp(from.s, guideTo.s, k);
  const hop = still ? 0 : Math.sin(Math.PI * k) * 46;
  const bob = still ? 0 : Math.abs(jitter(77, t, 1.6, 4));
  const y = lerp(from.y, guideTo.y, k) - hop - bob;
  lastGuide = {x, y: lerp(from.y, guideTo.y, k), s};
  const landing = !still && k >= 1 && t < 0.75 ? [1.12, 0.92, 1.04, 1][Math.min(3, Math.floor((t - 0.5) * 12))] || 1 : 1;
  const blink = !still && (t % 3.6) > 3.45;
  const pose = k < 1 ? 'tada' : guideTo.pose;
  const key = `${pose}|${blink}`;
  if (key !== guideKey) { guideKey = key; guideLayer.innerHTML = drip(pose, {blink}); }
  guideLayer.setAttribute('transform', `translate(${(x + 100 * s * (landing - 1)).toFixed(1)} ${(y + 226 * s * (1 - landing)).toFixed(1)}) scale(${(s * (2 - landing)).toFixed(3)} ${(s * landing).toFixed(3)})`);
}

function tick(now) {
  if (!state.open || !draw) return;
  const t = isStill() ? SCENE_LENGTH + 30 : (now - sceneStart) / 1000;
  draw(t);
  drawGuide(now);
  if (!isStill()) frame = requestAnimationFrame(tick);
}

export function open(index = 0) {
  if (!dialog) build();
  setStill(reducedMotion.matches);
  hideNudge();
  if (!dialog.open) dialog.showModal();
  state.open = true;
  guideFrom = null;
  show(index);
  dialog.querySelector('.tour-next').focus({preventScroll: true});
}

export function close() {
  if (dialog?.open) dialog.close();
}

function rendered(element) { return Boolean(element) && element.getClientRects().length > 0; }

// The studio sits behind the welcome page for visitors who are not signed in.
async function ensureStudio() {
  const workspace = document.getElementById('studio-workspace');
  if (!workspace || !workspace.hidden) return;
  document.querySelector('[data-guest-studio]')?.click();
  for (let i = 0; i < 40 && workspace.hidden; i++) await new Promise(r => setTimeout(r, 100));
}

function spotlight(element) {
  if (!element) return;
  for (const old of document.querySelectorAll('.tour-spotlight')) old.classList.remove('tour-spotlight');
  element.classList.remove('tour-spotlight'); void element.offsetWidth;
  element.classList.add('tour-spotlight');
  setTimeout(() => element.classList.remove('tour-spotlight'), 2600);
}

async function showMe(step) {
  const target = step.target;
  if (!target) return;
  close();
  if (target.href) { location.href = target.href; return; }
  await ensureStudio();
  if (target.hash) {
    if (location.hash !== target.hash) history.pushState(null, '', target.hash);
    await goToSection(target.hash);
    spotlight(target.sel ? document.querySelector(target.sel) : document.querySelector('[data-start-panel="merge"]'));
    return;
  }
  if (target.stage) document.querySelector(`#studio .steps [data-stage="${target.stage}"]`)?.click();
  let element = document.querySelector(target.sel);
  if (!rendered(element) && target.fallback) element = document.querySelector(target.fallback);
  if (!element) return;
  if (target.open && element.tagName === 'DETAILS') element.open = true;
  if (element.id) await goToSection(`#${element.id}`);
  else {
    element.scrollIntoView({behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start'});
    const focusable = element.querySelector('summary, h2, h3') || element;
    focusable.focus?.({preventScroll: true});
  }
  spotlight(element);
}

// ---------------------------------------------------------------- nudge

let nudge;
function hideNudge() { if (nudge) nudge.hidden = true; }
function maybeNudge() {
  const workspace = document.getElementById('studio-workspace');
  if (seen() || state.open || !workspace || workspace.hidden) return;
  if (!nudge) {
    nudge = document.createElement('aside');
    nudge.className = 'tour-nudge';
    nudge.setAttribute('aria-label', 'Studio tour');
    nudge.innerHTML = `<svg viewBox="40 20 130 150" aria-hidden="true"><g>${drip('hello', {arms: false, props: []})}</g></svg>` +
      `<div><strong>New here?</strong><button type="button" class="tour-nudge-go" data-tour-open>Take the 1-minute tour</button></div>` +
      `<button type="button" class="tour-nudge-x" aria-label="No thanks, hide the tour prompt">✕</button>`;
    nudge.querySelector('.tour-nudge-x').addEventListener('click', () => { markSeen(); hideNudge(); });
    document.body.appendChild(nudge);
  }
  nudge.hidden = false;
}

// ---------------------------------------------------------------- wiring

document.addEventListener('click', event => {
  const opener = event.target.closest('[data-tour-open]');
  if (!opener) return;
  event.preventDefault();
  open(0);
});

function fromHash() {
  if (location.hash !== '#tour') return;
  history.replaceState(null, '', location.pathname + location.search);
  open(0);
}
window.addEventListener('hashchange', fromHash);
reducedMotion.addEventListener?.('change', () => { if (state.open) open(state.index); });

const workspace = document.getElementById('studio-workspace');
if (workspace) new MutationObserver(maybeNudge).observe(workspace, {attributes: true, attributeFilter: ['hidden']});
maybeNudge();
fromHash();
