// Top navigation bar ("Insights · Studio · Smart merge · Library · Edit help · Export").
// Plain #hash links were not enough:
//   - "Focus studio view" (remembered in localStorage) hides Insights, Library and
//     Edit help, so their links went nowhere.
//   - "Smart merge" has no #merge element; it is a mode switch, and clicking it a
//     second time fired no hashchange.
// This module makes every link open its section, scroll to it below the sticky
// bar and move keyboard focus there.
import {select as selectStartMode} from './studio-modes.js';

const nav = document.querySelector('#studio-workspace nav[aria-label="Page sections"]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function isRendered(element) {
  return Boolean(element) && element.getClientRects().length > 0;
}

function barOffset() {
  const bar = nav?.closest('.topbar');
  if (!bar || getComputedStyle(bar).position !== 'sticky') return 0;
  return bar.getBoundingClientRect().height;
}

export function sectionTarget(hash) {
  if (hash === '#merge') return document.querySelector('[data-start-panel="merge"]');
  return document.getElementById(hash.slice(1));
}

export async function goToSection(hash, {smooth = true} = {}) {
  if (hash === '#merge') await selectStartMode('merge');
  let target = sectionTarget(hash);
  if (!target) return false;
  // Focus studio view hides the sections the link points to: leave it.
  if (!isRendered(target) && document.body.classList.contains('focus-mode')) {
    document.getElementById('focus-mode-toggle')?.click();
    target = sectionTarget(hash);
  }
  if (!isRendered(target)) return false;
  const top = target.getBoundingClientRect().top + scrollY - barOffset() - 12;
  scrollTo({top: Math.max(0, top), behavior: smooth && !reducedMotion.matches ? 'smooth' : 'auto'});
  const focusable = target.matches('h1,h2,h3') ? target : target.querySelector('h1,h2,h3') || target;
  if (!focusable.hasAttribute('tabindex')) focusable.tabIndex = -1;
  focusable.focus({preventScroll: true});
  return true;
}

function markCurrent(hash) {
  for (const link of nav.querySelectorAll('a[href^="#"]')) {
    if (link.getAttribute('href') === hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

// Phones: the links fold behind one Menu button (studio-guide.css).
const menuButton = document.getElementById('topbar-menu');
function setMenu(open) {
  if (!menuButton) return;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.closest('.topbar').classList.toggle('menu-open', open);
}
menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
menuButton?.closest('.topbar').addEventListener('keydown', event => {
  if (event.key !== 'Escape' || menuButton.getAttribute('aria-expanded') !== 'true') return;
  setMenu(false);
  menuButton.focus();
});
// Runs before the links' own handlers so sections are measured with the menu closed.
nav?.addEventListener('click', event => { if (event.target.closest('a, button')) setMenu(false); }, true);

if (nav) {
  nav.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const hash = link.getAttribute('href');
    if (location.hash !== hash) history.pushState(null, '', hash);
    markCurrent(hash);
    goToSection(hash);
  });
  // Back/forward between sections.
  window.addEventListener('popstate', () => {
    if (!location.hash) return;
    markCurrent(location.hash);
    goToSection(location.hash, {smooth: false});
  });
}
