// "Check our work": the nine takes as a table whose totals are added up in the page.
import {animate, inView, stagger} from './vendor/motion-15.1.0/motion.js';
import {TAKES, kept, seconds, takesCsv, totals} from './take-proof.js';

const $ = selector => document.querySelector(selector);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const COLOURS = ['yellow', 'pink', 'green', 'cyan', 'orange', 'yellow', 'pink', 'green', 'cyan'];
const longest = Math.max(...TAKES.map(t => t.filmed));
const percent = (value, of) => `${(value / of * 100).toFixed(3)}%`;

function cell(row, tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  row.append(node);
  return node;
}

const body = $('#takes-body');
const rows = TAKES.map((take, index) => {
  const row = document.createElement('tr');
  cell(row, 'th', take.take).scope = 'row';
  const holder = cell(row, 'td', '', 'check-bar');
  const bar = document.createElement('span');
  bar.className = 'check-take';
  bar.style.width = percent(take.filmed, longest);
  const keep = document.createElement('span');
  keep.className = `board-keep is-${COLOURS[index]}`;
  keep.style.left = percent(take.from, take.filmed);
  keep.style.width = percent(kept(take), take.filmed);
  const said = document.createElement('span');
  said.className = 'check-said';
  said.textContent = `From ${seconds(take.from)} to ${seconds(take.to)} seconds`;
  bar.append(keep);
  holder.append(bar, said);
  cell(row, 'td', `${seconds(take.filmed)} s`);
  cell(row, 'td', `${seconds(take.filmed - kept(take))} s`);
  cell(row, 'td', `${seconds(kept(take))} s`, 'check-kept');
  body.append(row);
  return {row, bar, keep};
});
const total = totals();
const foot = document.createElement('tr');
cell(foot, 'th', 'All').scope = 'row';
cell(foot, 'td', 'Added before rounding, so the rounded rows can differ by 0.1', 'check-bar');
for (const value of [total.filmed, total.trimmed, total.kept]) cell(foot, 'td', `${seconds(value)} s`);
$('#takes-foot').append(foot);

const csv = $('#takes-csv');
csv.href = URL.createObjectURL(new Blob([takesCsv()], {type: 'text/csv'}));

function show(sum) {
  $('[data-sum-filmed]').textContent = seconds(sum.filmed);
  $('[data-sum-cut]').textContent = seconds(sum.trimmed);
  $('[data-sum-kept]').textContent = seconds(sum.kept);
}
show(total);

// Adds the rows one by one, top to bottom.
let adding = 0;
$('#add-up').addEventListener('click', async () => {
  const mine = ++adding;
  if (still.matches) return show(total);
  for (const {row} of rows) row.classList.remove('is-counted');
  show(totals([]));
  for (const [index, {row, bar}] of rows.entries()) {
    const before = totals(TAKES.slice(0, index)), after = totals(TAKES.slice(0, index + 1));
    row.classList.add('is-counted');
    animate(bar, {x: [0, 10, 0]}, {duration: 0.35});
    await animate(0, 1, {duration: 0.3, ease: 'easeOut', onUpdate: t => {
      if (mine !== adding) return;
      const mix = key => before[key] + (after[key] - before[key]) * t;
      show({filmed: mix('filmed'), trimmed: mix('trimmed'), kept: mix('kept')});
    }});
    if (mine !== adding) return;
  }
  show(total);
  animate('.check-total', {scale: [1, 1.05, 1]}, {duration: 0.35});
  setTimeout(() => { if (mine === adding) for (const {row} of rows) row.classList.remove('is-counted'); }, 900);
});

if (!still.matches) {
  const keeps = rows.map(({keep}) => keep);
  // Each take starts whole, then its ends are trimmed away.
  const starts = TAKES.map((take, i) => animate(keeps[i], {left: '0%', width: '100%'}, {duration: 0}));
  inView('.check-scroll', () => {
    for (const start of starts) start.cancel();
    TAKES.forEach((take, i) => animate(keeps[i],
      {left: ['0%', percent(take.from, take.filmed)], width: ['100%', percent(kept(take), take.filmed)]},
      {delay: 0.15 + i * 0.07, type: 'spring', duration: 0.8, bounce: 0.3}));
  }, {amount: 0.3});
  inView('.check-kinds', section => { animate(section.querySelectorAll('.check-kind'), {rotate: [-7, 0], scale: [0.86, 1]}, {delay: stagger(0.1), type: 'spring', duration: 0.7, bounce: 0.45}); }, {amount: 0.3});
  inView('.check-score', mark => { animate(mark, {rotate: [-30, 8], scale: [0.4, 1]}, {type: 'spring', duration: 1, bounce: 0.6}); });
}
