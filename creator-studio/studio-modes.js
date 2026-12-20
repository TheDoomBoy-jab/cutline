// "What are you starting with?" at the top of the studio.
//   single   - one finished video (the existing upload flow)
//   merge    - many raw clips -> Smart merge -> the merged video opens in the studio
// Extra tools plug in the same way: add a button with data-start-mode="<name>"
// and a section with data-start-panel="<name>", then register a mount function
// in MOUNTS. The captions tool has a reserved slot (data-start-mode="captions",
// hidden until it ships).
const MOUNTS = {
  merge: async panel => {
    const {mountSmartMerge} = await import('./smart-merge.js');
    mountSmartMerge(panel.querySelector('.smart-merge'), {
      onUse: file => {
        document.dispatchEvent(new CustomEvent('cutline-load-video', {detail: {file, source: 'smart-merge'}}));
        select('single');
        document.querySelector('#active-reel-bar')?.scrollIntoView({behavior: 'smooth', block: 'start'});
      },
    });
  },
};
const mounted = new Set();

function buttons() { return [...document.querySelectorAll('[data-start-mode]')]; }
function panels() { return [...document.querySelectorAll('[data-start-panel]')]; }

export async function select(mode) {
  for (const button of buttons()) button.setAttribute('aria-pressed', String(button.dataset.startMode === mode));
  for (const panel of panels()) panel.hidden = panel.dataset.startPanel !== mode;
  const panel = panels().find(p => p.dataset.startPanel === mode);
  if (panel && MOUNTS[mode] && !mounted.has(mode)) {
    mounted.add(mode);
    try { await MOUNTS[mode](panel); }
    catch { mounted.delete(mode); panel.querySelector('.smart-merge')?.replaceChildren('This tool could not load. Reload the page and try again.'); }
  }
  if (panel) panel.scrollIntoView({behavior: 'smooth', block: 'start'});
}

for (const button of buttons()) button.addEventListener('click', () => select(button.dataset.startMode));
if (location.hash === '#merge') select('merge');
window.addEventListener('hashchange', () => { if (location.hash === '#merge') select('merge'); });
