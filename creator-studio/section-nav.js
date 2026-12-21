// Top navigation bar ("Studio · Smart merge · Library · Edit help · Insights").
// Plain #hash links were not enough:
//   - Library and Insights are separate views (studio-views.js), hidden until opened.
//   - "Smart merge" has no #merge element; it is a mode switch, and clicking it a
//     second time fired no hashchange.
// This module makes every link open its section, scroll to it below the sticky
// bar and move keyboard focus there.
import {select as selectStartMode} from './studio-modes.js';
import {showView, viewForElement, viewForHash} from './studio-views.js';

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
  const target = sectionTarget(hash);
  if (!target) return false;
  showView(viewForElement(target) || 'studio');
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

if (nav) {
  markCurrent({library: '#reel-library', insights: '#live-insights'}[viewForHash(location.hash)] || '#studio');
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
    if (!location.hash) { markCurrent('#studio'); showView('studio'); return; }
    markCurrent(location.hash);
    goToSection(location.hash, {smooth: false});
  });
}
