// Cover review panel: runs when a cover is loaded or grabbed (app.js fires
// cutline-cover-ready) and again on "Review again".
import {measureCover, quickChecks, requestCoverReview, reviewSize, COVER_REVIEW_LIMITS} from './cover-review.js';

const $ = s => document.querySelector(s);
const box = $('#cover-review');
let current = null, controller = null, reviewedTitle = null;

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text != null) node.textContent = text;
  return node;
}

function prepare(image) {
  const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
  const small = document.createElement('canvas');
  small.width = 96; small.height = Math.max(1, Math.round(96 * height / width));
  const sctx = small.getContext('2d', {willReadFrequently: true});
  sctx.drawImage(image, 0, 0, small.width, small.height);
  const measures = measureCover(sctx.getImageData(0, 0, small.width, small.height).data, small.width, small.height, width, height);
  const {w, h} = reviewSize(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  canvas.getContext('2d').drawImage(image, 0, 0, w, h);
  let imageUrl = canvas.toDataURL('image/jpeg', 0.82);
  if (imageUrl.length > COVER_REVIEW_LIMITS.maxDataUrl) imageUrl = canvas.toDataURL('image/jpeg', 0.6);
  return {measures, imageUrl};
}

function list(title, items, cls) {
  if (!items.length) return null;
  const wrap = el('div', {class: `cover-review-block ${cls}`});
  wrap.append(el('h4', {}, title));
  const ul = el('ul');
  for (const item of items) ul.append(el('li', {}, item));
  wrap.append(ul);
  return wrap;
}

function render({review, reason, checks}) {
  box.replaceChildren();
  box.classList.remove('empty');
  box.dataset.state = review ? 'ai' : 'checks';
  const head = el('div', {class: 'cover-review-head'});
  if (review) {
    head.append(el('span', {class: 'cover-score', 'aria-label': `AI score ${review.score} out of 10`}, `${review.score}/10`));
    head.append(el('p', {class: 'cover-headline'}, review.headline));
  } else {
    const why = {limit: 'The free AI allowance is used up for now.', 'unclear-reply': 'The AI answer could not be read.', offline: 'AI review is offline.'}[reason] || 'The AI reviewer could not answer just now.';
    head.append(el('p', {class: 'cover-headline'}, `${why} Here are the on-device checks.`));
  }
  box.append(head);
  if (review) {
    for (const part of [list('What works', review.works, 'works'), list('Fix first', review.fixes, 'fixes')]) if (part) box.append(part);
    if (review.cropRisk) {
      const crop = el('div', {class: 'cover-review-block crop'});
      crop.append(el('h4', {}, 'Crops'), el('p', {}, review.cropRisk));
      box.append(crop);
    }
    if (review.titleIdeas.length) {
      const wrap = el('div', {class: 'cover-review-block titles'});
      wrap.append(el('h4', {}, 'Title ideas'));
      const row = el('div', {class: 'cover-title-ideas'});
      for (const idea of review.titleIdeas) {
        const b = el('button', {type: 'button', class: 'button small'}, idea);
        b.addEventListener('click', () => {
          const input = $('#cover-title');
          input.value = idea.slice(0, Number(input.maxLength) > 0 ? input.maxLength : 45);
          input.dispatchEvent(new Event('input', {bubbles: true}));
        });
        row.append(b);
      }
      wrap.append(row);
      box.append(wrap);
    }
  }
  const checkItems = checks.map(c => c.text);
  const checksBlock = list(review ? 'Measured on your device' : 'Checks', checkItems, 'checks');
  if (checksBlock) box.append(checksBlock);
  else if (!review) box.append(el('p', {}, 'No problems found in size, brightness, contrast or crops.'));
  if (review) box.append(el('p', {class: 'small muted'}, 'AI opinion of the image and title, not a prediction of views.'));
  $('#cover-review-again').disabled = false;
}

async function run() {
  if (!current || !box) return;
  controller?.abort();
  controller = new AbortController();
  const title = $('#cover-title')?.value || '';
  reviewedTitle = title;
  const checks = quickChecks(current.measures, title);
  box.classList.remove('empty');
  box.dataset.state = 'loading';
  box.replaceChildren(el('p', {class: 'cover-headline'}, 'Reviewing your cover…'));
  $('#cover-review-again').disabled = true;
  $('#cover-review-status').textContent = '';
  const {review, reason} = await requestCoverReview({
    imageUrl: current.imageUrl,
    title,
    niche: $('#niche')?.value || '',
    goal: $('#goal')?.value || '',
    measures: current.measures,
  }, {signal: controller.signal});
  if (reason === 'aborted') return;
  render({review, reason, checks});
}

addEventListener('cutline-cover-ready', event => {
  const image = event.detail?.image;
  if (!image || !box) return;
  try { current = prepare(image); } catch { current = null; return; }
  run();
});

$('#cover-review-again')?.addEventListener('click', run);
$('#cover-title')?.addEventListener('input', () => {
  if (!current || reviewedTitle === null) return;
  $('#cover-review-status').textContent = $('#cover-title').value === reviewedTitle ? '' : 'Title changed. Review again to check it.';
});
