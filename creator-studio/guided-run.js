// "Watch Cutline work": one guided pass through the studio on the bundled sample.
// It presses the same buttons a creator would and waits on the same status lines,
// so every number on screen is measured, not scripted.

const $ = selector => document.querySelector(selector);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, timeout = 60000, every = 200) {
  const started = Date.now();
  for (;;) {
    const value = check();
    if (value) return value;
    if (Date.now() - started > timeout) throw Error('A step took too long.');
    await wait(every);
  }
}
const focus = element => element?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center'});

const STEPS = [
  {label: 'Load and measure the sample Reel', run: async () => {
    $('#load-sample').click();
    await until(() => /Analysis complete/.test($('#status')?.textContent || ''), 90000);
    focus($('#findings'));
    return `${$('#finding-count')?.textContent || 'Findings'} measured in the browser`;
  }},
  {label: 'Stress-test with simulated viewers', run: async () => {
    $('[data-stage="audience-sim"]')?.click();
    const status = $('#sim-status');
    const before = status.textContent;
    $('#sim-run').click();
    await until(() => status.textContent !== before && /Simulated/.test(status.textContent));
    focus($('#sim-canvas'));
    return status.textContent.split('·')[0].trim();
  }},
  {label: 'Build the full edit', run: async () => {
    const out = $('#sim-auto-status');
    const before = out.textContent;
    $('#sim-full-edit').click();
    await until(() => out.textContent !== before && /applied|Load and analyze|stopped|could not/i.test(out.textContent), 120000);
    return out.textContent.split('·').slice(0, 2).join('·').trim();
  }},
  {label: 'Ask the agent network', run: async (note) => {
    const deck = $('.agent-deck');
    focus(deck || $('#agent-app'));
    // Prefer the question that sends the director to Pattern Atlas, the partner site.
    const chips = [...(deck?.querySelectorAll('.agent-chip') || [])];
    const chip = chips.find(c => /pattern atlas/i.test(c.textContent)) || chips[0];
    if (!chip || $('#ns-send')?.disabled) return 'Open AI model settings to connect a model, then ask away';
    await wait(600);
    chip.click();
    await until(() => deck.classList.contains('is-running'), 8000).catch(() => null);
    // Contacting another site always needs the visitor's OK; say so instead of stalling quietly.
    const asked = until(() => document.querySelector('dialog[open]'), 90000).then(() => note('Waiting for your OK on the consent card to contact Pattern Atlas'), () => null);
    await until(() => !deck.classList.contains('is-running'), 180000);
    asked.catch(() => null);
    return deck.querySelector('.agent-deck-stats')?.textContent || 'Answered';
  }},
];

function hud() {
  let box = $('#guided-run');
  if (box) return box;
  box = document.createElement('aside');
  box.id = 'guided-run';
  box.className = 'guided-run';
  box.setAttribute('aria-live', 'polite');
  box.innerHTML = '<div class="guided-run-head"><strong>Watching Cutline work</strong><button type="button" class="guided-run-close" aria-label="Close">×</button></div><ol></ol>';
  box.querySelector('.guided-run-close').onclick = () => box.remove();
  document.body.append(box);
  return box;
}

let running = false;
export async function startGuidedRun() {
  if (running) return;
  running = true;
  const box = hud();
  const list = box.querySelector('ol');
  list.replaceChildren(...STEPS.map(step => {
    const item = document.createElement('li');
    item.dataset.state = 'todo';
    item.innerHTML = '<span class="guided-run-label"></span><small></small>';
    item.querySelector('.guided-run-label').textContent = step.label;
    return item;
  }));
  try {
    for (const [index, step] of STEPS.entries()) {
      const item = list.children[index];
      item.dataset.state = 'doing';
      try {
        item.querySelector('small').textContent = await step.run(text => { item.querySelector('small').textContent = text; });
        item.dataset.state = 'done';
      } catch (error) {
        item.querySelector('small').textContent = error.message;
        item.dataset.state = 'failed';
        break;
      }
    }
  } finally {
    running = false;
  }
}

document.addEventListener('click', event => {
  if (event.target.closest('[data-guided-run]')) { event.preventDefault(); startGuidedRun(); }
});
