const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const running = new Map();

function reveal(element, offset = 18, delay = 0) {
  if (!element || reducedMotion.matches || !window.Motion?.animate) return;
  running.get(element)?.cancel();
  const animation = window.Motion.animate(element, {
    opacity: [0.25, 1], transform: ['translateY(' + offset + 'px)', 'translateY(0)']
  }, {duration: 0.42, delay, ease: [0.16, 1, 0.3, 1]});
  running.set(element, animation);
  animation.then(() => {
    if (running.get(element) === animation) running.delete(element);
  });
}

document.addEventListener('click', event => {
  const stage = event.target.closest('[data-stage]');
  if (stage) {
    const panel = document.getElementById(stage.dataset.stage);
    reveal(panel.querySelector('.section-title'), 24);
    reveal(Array.from(panel.children).find(child => !child.hidden && !child.matches('.section-title')), 32, 0.07);
  }
  if (event.target.closest('#load-sample')) {
    const verdict = document.querySelector('.verdict-panel');
    verdict?.scrollIntoView({block:'center'});
    reveal(verdict, 26);
  }
});
document.addEventListener('toggle', event => {
  if (event.target.matches?.('details[open]')) reveal(event.target.querySelector(':scope > :not(summary)') ?? event.target);
}, true);

const cursor = document.createElement('span');
cursor.className = 'studio-cursor';
cursor.hidden = true;
cursor.setAttribute('aria-hidden', 'true');
document.body.append(cursor);
function hideCursor() { cursor.hidden = true; }
document.addEventListener('pointermove', event => {
  const control = event.target.closest?.('a[href],button:enabled,summary,.upload-trigger');
  if (!control || control.querySelector('input:disabled') || event.pointerType !== 'mouse' || !finePointer.matches || reducedMotion.matches) {
    hideCursor();
    return;
  }
  cursor.style.transform = 'translate(' + event.clientX + 'px,' + event.clientY + 'px)';
  cursor.hidden = false;
});
document.documentElement.addEventListener('pointerleave', hideCursor);
document.addEventListener('keydown', hideCursor);
document.addEventListener('scroll', hideCursor, true);
window.addEventListener('blur', hideCursor);
finePointer.addEventListener('change', hideCursor);
reducedMotion.addEventListener('change', () => {
  hideCursor();
  for (const animation of running.values()) animation.cancel();
  running.clear();
});

const nameInput = document.querySelector('#studio-name-input');
const nameLabel = document.querySelector('#studio-name');
const defaultName = nameLabel.textContent;
try { nameInput.value = (localStorage.getItem('cutline-studio-name') || '').slice(0, 48); } catch {}
function showName() { nameLabel.textContent = nameInput.value.trim() || defaultName; }
showName();
nameInput.addEventListener('input', () => {
  showName();
  try { localStorage.setItem('cutline-studio-name', nameInput.value.trim()); } catch {}
});

// Fluid layer: panels rise in as they enter view, status lines cross-fade when
// they change, and measured numbers count up. All of it respects reduced motion.
const ease = [0.16, 1, 0.3, 1];
const animate = (element, keyframes, options) => {
  if (reducedMotion.matches || !element?.animate) return;
  return element.animate(keyframes, {duration: 420, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards', ...options});
};

const seen = new WeakSet();
const entering = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting || seen.has(entry.target)) continue;
    seen.add(entry.target);
    entering.unobserve(entry.target);
    const index = Number(entry.target.dataset.enterIndex) || 0;
    animate(entry.target, [{opacity: 0, transform: 'translateY(22px)'}, {opacity: 1, transform: 'none'}], {duration: 560, delay: Math.min(index, 4) * 60});
  }
}, {rootMargin: '0px 0px -8% 0px'});
function watchEntrances(root = document) {
  root.querySelectorAll('#studio-workspace .panel, #studio-workspace .section-title, .agent-deck, .metric, .finding').forEach((element, index) => {
    if (seen.has(element)) return;
    element.dataset.enterIndex = String(index % 5);
    entering.observe(element);
  });
}

const countUp = strong => {
  const match = /^(\d+)$/.exec(strong.textContent.trim());
  if (!match || reducedMotion.matches) return;
  const target = Number(match[1]);
  if (target < 2) return;
  const started = performance.now();
  const tick = now => {
    const t = Math.min(1, (now - started) / 650);
    strong.textContent = String(Math.round(target * (1 - Math.pow(1 - t, 3))));
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const statusSelector = '#status, #sim-status, #sim-auto-status, #assistant-status, #batch-status';
const lastText = new WeakMap();
new MutationObserver(records => {
  const added = new Set();
  for (const record of records) {
    const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
    const status = target?.closest?.(statusSelector);
    if (status && lastText.get(status) !== status.textContent) {
      lastText.set(status, status.textContent);
      animate(status, [{opacity: 0.35, transform: 'translateY(4px)'}, {opacity: 1, transform: 'none'}], {duration: 300});
    }
    for (const node of record.addedNodes) if (node.nodeType === 1) added.add(node);
  }
  for (const node of added) {
    if (node.matches?.('.metric')) node.querySelector('strong') && countUp(node.querySelector('strong'));
    if (node.matches?.('.finding, .metric')) animate(node, [{opacity: 0, transform: 'translateY(12px)'}, {opacity: 1, transform: 'none'}], {delay: [...node.parentElement.children].indexOf(node) * 55});
    else if (node.querySelector?.('.panel')) watchEntrances(node);
  }
}).observe(document.body, {subtree: true, childList: true, characterData: true});

watchEntrances();
new MutationObserver(() => watchEntrances()).observe(document.getElementById('studio-workspace') || document.body, {attributes: true, attributeFilter: ['hidden']});
