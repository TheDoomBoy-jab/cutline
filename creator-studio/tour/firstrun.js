// Drip's first-visit tour. On the first sign-in or guest visit to the studio,
// Drip starts a six-stop tour by itself and points at the real page: each stop
// scrolls its part into view and outlines it. It is a step every new visitor
// takes once: there is no skip, and a reload picks up where it left off until
// the last stop is done. The full tour of every tool stays on the Tour button.
//
// It is deliberately not a modal: it sits in a corner card and leaves the page
// working underneath, so nothing (the upload button, the assistant's message
// box) is ever blocked while it runs. If something the visitor focuses sits
// under the card, the card moves to the other corner.
import {FIRST_RUN} from './steps.js';
import {drip} from './drip.js';
import {setStill, isStill, jitter, pop} from './kit.js';

export const DONE_KEY = 'cutline-first-run-done';
const STEP_KEY = 'cutline-first-run-step';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let card = null, stops = [], index = 0, frame = 0, stepStart = 0, poseKey = '';

function done() { try { return localStorage.getItem(DONE_KEY) === '1'; } catch { return false; } }
function savedStep() { try { return Number(sessionStorage.getItem(STEP_KEY)) || 0; } catch { return 0; } }
function saveStep(i) { try { sessionStorage.setItem(STEP_KEY, String(i)); } catch {} }
function esc(text) { return String(text).replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[ch])); }
function rendered(element) { return Boolean(element) && element.getClientRects().length > 0; }

function targetOf(stop) {
  for (const sel of stop.sel) {
    const element = document.querySelector(sel);
    if (rendered(element)) return element;
  }
  return null;
}

function clearSpot() {
  for (const old of document.querySelectorAll('.drip-spot')) old.classList.remove('drip-spot');
}

function build() {
  card = document.createElement('section');
  card.className = 'drip-coach';
  card.setAttribute('aria-label', 'Quick tour with Drip');
  card.innerHTML = `
    <svg class="drip-coach-guide" viewBox="0 0 240 250" aria-hidden="true"><g></g></svg>
    <div class="drip-coach-body">
      <p class="drip-coach-count"></p>
      <h2 class="drip-coach-title"></h2>
      <p class="drip-coach-text" aria-live="polite"></p>
      <div class="drip-coach-actions">
        <button type="button" class="drip-coach-back">Back</button>
        <button type="button" class="drip-coach-next">Next</button>
      </div>
      <button type="button" class="drip-coach-full" data-tour-open hidden>See every tool</button>
    </div>`;
  document.body.appendChild(card);
  card.querySelector('.drip-coach-back').addEventListener('click', () => show(index - 1, true));
  card.querySelector('.drip-coach-next').addEventListener('click', () => {
    if (index < stops.length - 1) show(index + 1, true);
    else finish();
  });
  card.querySelector('.drip-coach-full').addEventListener('click', () => finish(false));
  // Never sit on top of what the visitor is using.
  document.addEventListener('focusin', event => {
    if (!card || card.hidden || card.contains(event.target)) return;
    const a = card.getBoundingClientRect(), b = event.target.getBoundingClientRect?.();
    if (b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) card.classList.toggle('is-right');
  });
}

function show(i, moveFocus = false) {
  index = Math.max(0, Math.min(stops.length - 1, i));
  saveStep(index);
  const stop = stops[index];
  const last = index === stops.length - 1;
  card.querySelector('.drip-coach-count').textContent = `Quick tour · ${index + 1} of ${stops.length}`;
  card.querySelector('.drip-coach-title').textContent = stop.title;
  card.querySelector('.drip-coach-text').textContent = stop.text;
  card.querySelector('.drip-coach-back').disabled = index === 0;
  card.querySelector('.drip-coach-next').textContent = last ? 'Start editing' : 'Next';
  card.querySelector('.drip-coach-full').hidden = !last;
  card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in');

  clearSpot();
  const target = targetOf(stop);
  if (target) {
    target.classList.add('drip-spot');
    target.scrollIntoView({behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center'});
  }
  stepStart = performance.now();
  if (moveFocus) card.querySelector('.drip-coach-next').focus({preventScroll: true});
  tick(stepStart);
}

// Drip hops in on each stop (on twos), then idles with a bob and a blink.
function tick(now) {
  if (!card || card.hidden) return;
  const t = (now - stepStart) / 1000;
  const still = isStill();
  const stop = stops[index];
  const blink = !still && (t % 3.6) > 3.45;
  const key = `${stop.pose}|${blink}`;
  const g = card.querySelector('.drip-coach-guide g');
  if (key !== poseKey) { poseKey = key; g.innerHTML = drip(stop.pose, {blink}); }
  const s = still ? 1 : pop(t, 0);
  const bob = still ? 0 : Math.abs(jitter(31, t, 2.4, 4));
  g.setAttribute('transform', `translate(${(100 * (1 - s)).toFixed(1)} ${(226 * (1 - s) - bob).toFixed(1)}) scale(${s.toFixed(3)})`);
  if (!still) frame = requestAnimationFrame(tick);
}

function finish(scrollTop = true) {
  try { localStorage.setItem(DONE_KEY, '1'); sessionStorage.removeItem(STEP_KEY); } catch {}
  cancelAnimationFrame(frame);
  clearSpot();
  card.hidden = true;
  if (scrollTop) document.getElementById('studio')?.scrollIntoView({behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start'});
  document.querySelector('.topbar-tour')?.focus({preventScroll: true});
}

export function start() {
  if (done()) return false;
  const workspace = document.getElementById('studio-workspace');
  if (!workspace || workspace.hidden) return false;
  setStill(reducedMotion.matches);
  stops = FIRST_RUN.filter(stop => !stop.sel.length || targetOf(stop));
  if (!card) build();
  card.hidden = false;
  show(Math.min(savedStep(), stops.length - 1));
  return true;
}

// The full tour (Tour button) takes over while it is open.
document.addEventListener('cutline-tour-open', () => { if (card && !card.hidden) { card.hidden = true; clearSpot(); } });
document.addEventListener('cutline-tour-close', () => { if (card && !done()) { card.hidden = false; show(index); } });

function whenStudioShows() {
  if (card || done()) return;
  // Let the studio lay out first so the stops can find their parts.
  // Someone who asked for Insights gets the tour on their next visit instead of on top of it.
  setTimeout(() => { if (!card && !document.documentElement.dataset.holdTour) start(); }, 600);
}
const workspace = document.getElementById('studio-workspace');
if (workspace) new MutationObserver(() => { if (!workspace.hidden) whenStudioShows(); }).observe(workspace, {attributes: true, attributeFilter: ['hidden']});
if (workspace && !workspace.hidden) whenStudioShows();
