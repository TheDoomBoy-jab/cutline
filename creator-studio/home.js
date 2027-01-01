// Welcome page: the cutting board, the two-site scene and the drop-your-clips start.
import {animate, inView, scroll} from './vendor/motion-15.1.0/motion.js';
import {mountBoard} from './take-board.js';
import {filesFromDrop} from './drop-files.js';

const $ = selector => document.querySelector(selector);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const page = $('#page1');

/* ---------- Eyes that watch the work ---------- */

const eyes = $('#home-eyes');
const pupils = eyes ? [...eyes.querySelectorAll('[data-pupil]')] : [];
function lookAt(x, y) {
  if (still.matches || !pupils.length) return;
  const box = eyes.getBoundingClientRect();
  const dx = x - (box.left + box.width / 2), dy = y - (box.top + box.height / 2);
  const far = Math.hypot(dx, dy) || 1, pull = Math.min(1, far / 160);
  for (const pupil of pupils) pupil.style.transform = `translate(${(dx / far * 12 * pull).toFixed(1)}px, ${(dy / far * 17 * pull).toFixed(1)}px)`;
}

/* ---------- Cutting board ---------- */

const board = $('#take-board');
if (board) {
  mountBoard(board, {
    glove: $('#home-glove'),
    floor: () => {
      const box = page.getBoundingClientRect();
      return {top: box.bottom - 64};
    },
    onGlove: box => lookAt(box.left + box.width / 2, box.top + box.height / 2),
  });
  page.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' && !board.classList.contains('is-playing')) lookAt(event.clientX, event.clientY);
  });
}

/* ---------- Stickers drift apart as the page scrolls ---------- */

if (!still.matches && page) {
  for (const sticker of page.querySelectorAll('[data-drift]')) {
    scroll(animate(sticker, {y: [0, Number(sticker.dataset.drift)]}, {ease: 'linear'}), {target: page, offset: ['start start', 'end start']});
  }
}

/* ---------- Why it takes two sites ---------- */

const scene = $('#two-scene');
if (scene) {
  const part = name => scene.querySelector(`[data-part="${name}"]`);
  const [video, numbers, wall, sheet, note] = ['video', 'numbers', 'wall', 'sheet', 'note'].map(part);
  let running = null;
  const play = () => {
    running?.cancel();
    for (const node of [video, numbers, wall, sheet, note]) { node.style.transform = ''; node.style.opacity = ''; }
    const box = node => node.getBoundingClientRect();
    const middle = box(wall).left + box(wall).width / 2;
    const reach = {video: box(wall).left - box(video).right, numbers: box(wall).right - box(numbers).left};
    const from = {sheet: box(scene).left + box(scene).width * 0.2 - box(sheet).left, note: box(scene).left + box(scene).width * 0.72 - box(note).left};
    const bonk = (node, distance, at) => [
      [node, {x: [0, -distance * 0.25, distance, distance * 0.9, 0], scaleX: [1, 1, 0.8, 1, 1], rotate: [0, 0, distance > 0 ? 4 : -4, 0, 0]},
        {at, duration: 1.05, times: [0, 0.22, 0.48, 0.6, 1], ease: 'easeInOut'}],
      [wall, {x: [0, distance > 0 ? 9 : -9, distance > 0 ? -5 : 5, 0]}, {at: at + 0.49, duration: 0.35}],
    ];
    running = animate([
      [sheet, {opacity: [0, 0]}, {at: 0, duration: 2.1}],
      [note, {opacity: [0, 0]}, {at: 0, duration: 3.3}],
      ...bonk(video, reach.video, 0.15),
      ...bonk(numbers, reach.numbers, 1.05),
      [sheet, {opacity: [0, 1, 1], x: [from.sheet, middle - box(sheet).left - box(sheet).width / 2, 0], rotate: [-14, 0, 3]}, {at: 2.1, duration: 1.1, times: [0, 0.5, 1], ease: 'easeInOut'}],
      [numbers, {scale: [1, 1.06, 1]}, {at: 3.1, duration: 0.3}],
      [note, {opacity: [0, 1, 1], x: [from.note, middle - box(note).left - box(note).width / 2, 0], rotate: [12, 0, -5]}, {at: 3.3, duration: 1.1, times: [0, 0.5, 1], ease: 'easeInOut'}],
      [video, {scale: [1, 1.07, 1]}, {at: 4.25, duration: 0.35}],
    ]);
  };
  if (!still.matches) inView(scene, () => { play(); }, {amount: 0.55});
}

/* ---------- Drop your clips ---------- */

const status = $('#home-drop-status');
const isVideo = file => /^video\//.test(file.type) || /\.(mp4|mov|m4v|webm|mkv)$/i.test(file.name);

async function start(files) {
  const videos = [...files].filter(isVideo);
  if (!videos.length) {
    status.textContent = 'No videos in there. Cutline reads MP4, MOV, M4V, WebM and MKV files.';
    return;
  }
  status.textContent = 'Opening the studio…';
  try {
    const [{enterGuestStudio}, {select}] = await Promise.all([import('./reel-vault.js'), import('./studio-modes.js')]);
    // Someone who arrives with clips gets to work on them first; the tour waits.
    document.documentElement.dataset.holdTour = 'true';
    enterGuestStudio();
    if (videos.length === 1) {
      document.dispatchEvent(new CustomEvent('cutline-load-video', {detail: {file: videos[0], source: 'welcome'}}));
      $('#active-reel-bar')?.scrollIntoView({block: 'start'});
    } else {
      await select('merge');
      $('#smart-merge-root, [data-start-panel="merge"] .smart-merge').dispatchEvent(new CustomEvent('cutline-add-clips', {detail: {files: videos}}));
    }
    status.textContent = '';
  } catch {
    status.textContent = 'The studio could not open. Reload the page and try again.';
  }
}

const picker = $('#home-clips');
picker?.addEventListener('change', () => { const files = [...picker.files]; picker.value = ''; if (files.length) start(files); });
if (page) {
  let depth = 0;
  const hasFiles = event => [...event.dataTransfer?.types || []].includes('Files');
  const over = on => page.classList.toggle('is-dropping', on);
  page.addEventListener('dragenter', event => { if (hasFiles(event)) { event.preventDefault(); depth++; over(true); } });
  page.addEventListener('dragover', event => { if (hasFiles(event)) event.preventDefault(); });
  page.addEventListener('dragleave', event => { if (hasFiles(event) && --depth <= 0) { depth = 0; over(false); } });
  page.addEventListener('drop', async event => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    depth = 0;
    over(false);
    start(await filesFromDrop(event.dataTransfer));
  });
}
