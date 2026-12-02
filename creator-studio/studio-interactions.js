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
