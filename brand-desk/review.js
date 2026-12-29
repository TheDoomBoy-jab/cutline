// The approval screen. It opens in Brand Desk's own window when a creator's
// studio asks, and on the desk page for a cut that arrived as a link.
import {cutId, MAX_NOTES, MAX_NOTE_CHARS} from './brand-protocol.js';
import {averages, checkCut, seconds} from './desk.js';

export const el = (tag, className = '', text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const svg = (tag, attributes, text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
};

/**
 * The brand's audience and the creator's cut on one clock: how many viewers are left,
 * and what is on screen by then. Pass no sheet to draw the audience alone.
 */
export function audienceStrip(desk, sheet = null) {
  const W = 720, left = 58, right = 14, top = 26, base = 172, strip = 196, H = sheet ? 252 : 206;
  const length = sheet ? sheet.duration_seconds : 20;
  const x = t => left + Math.min(1, t / length) * (W - left - right);
  const y = percent => base - percent / 100 * (base - top);
  const average = averages(desk.reels);
  const root = svg('svg', {viewBox: `0 0 ${W} ${H}`, class: 'strip', role: 'img'});
  const deadline = desk.rules.product_by.on ? desk.rules.product_by.seconds : null;
  const said = [];
  if (average) said.push(`On your Reels about ${average.at3}% of viewers are still watching at 3 seconds, ${average.at10}% at 10 seconds and ${average.end}% at the end.`);
  if (deadline !== null) said.push(`You ask for the product by ${seconds(deadline)}.`);
  if (sheet) said.push(sheet.product_at === null ? 'This cut does not say when the product appears.' : `In this cut it appears at ${seconds(sheet.product_at)}.`);
  root.append(svg('title', {}, said.join(' ')));
  for (const percent of [0, 50, 100]) {
    root.append(svg('line', {x1: left, x2: W - right, y1: y(percent), y2: y(percent), class: 'grid'}),
      svg('text', {x: left - 8, y: y(percent) + 4, 'text-anchor': 'end', class: 'tick'}, `${percent}%`));
  }
  if (deadline !== null && deadline < length) {
    root.append(svg('rect', {x: left, y: top, width: x(deadline) - left, height: (sheet ? strip + 26 : base) - top, class: 'window'}),
      svg('text', {x: x(deadline) + 6, y: top - 10, class: 'deadline'}, `Product by ${seconds(deadline)}`));
  }
  if (average) {
    const points = [[0, 100], [3, average.at3], [10, average.at10]].filter(([t]) => t <= length);
    if (length > 10) points.push([length, average.end]);
    else if (length > 3 && length < 10) points.push([length, average.at3 + (average.at10 - average.at3) * (length - 3) / 7]);
    root.append(svg('polyline', {points: points.map(([t, p]) => `${x(t)},${y(p)}`).join(' '), class: 'curve'}));
    for (const [t, percent] of points.filter(([t]) => t === 3 || t === 10)) {
      root.append(svg('circle', {cx: x(t), cy: y(percent), r: 5, class: 'point'}),
        svg('text', {x: x(t) + 9, y: y(percent) - 8, class: 'value'}, `${percent}% at ${t} s`));
    }
  }
  if (sheet) {
    root.append(svg('rect', {x: left, y: strip, width: W - left - right, height: 26, rx: 3, class: 'tape'}));
    for (const line of sheet.lines) root.append(svg('rect', {x: x(line.start), y: strip + 7, width: Math.max(2, x(line.end) - x(line.start)), height: 12, rx: 2, class: 'said'}));
    if (sheet.product_at !== null) {
      const at = x(sheet.product_at), late = deadline !== null && sheet.product_at > deadline + 0.05;
      root.append(svg('line', {x1: at, x2: at, y1: top, y2: strip + 26, class: late ? 'product late' : 'product'}),
        svg('text', {x: at, y: strip + 44, 'text-anchor': at > W - 120 ? 'end' : at < 90 ? 'start' : 'middle', class: 'product-label'}, `Product appears ${seconds(sheet.product_at)}`));
    }
  }
  if (!sheet) root.append(svg('text', {x: W - right, y: base + 22, 'text-anchor': 'end', class: 'tick'}, 'End'), svg('text', {x: left, y: base + 22, class: 'tick'}, 'Start'));
  return root;
}

/**
 * Shows one cut against the desk's rules and waits for the brand. Calls onAnswer with
 * a reply for this exact cut, or with null when they close it without answering.
 */
export function mountReview(host, {sheet, desk, caller, onAnswer}) {
  const {checks, notes} = checkCut(sheet, desk.rules);
  const root = el('section', 'review');
  const heading = el('h1', '', notes.length ? 'This cut needs a few changes' : 'This cut fits your rules');
  heading.tabIndex = -1;
  root.append(heading, el('p', 'lede', `From ${caller}. You have its timings and captions, not the video.`), audienceStrip(desk, sheet));
  if (desk.sample) root.append(el('p', 'aside', 'This is the sample desk, with sample rules. Change them on the Brand Desk page.'));

  const captions = el('details', 'captions');
  const list = el('ol');
  for (const line of sheet.lines) { const item = el('li', '', line.text); item.prepend(el('span', 'time', seconds(line.start))); list.append(item); }
  captions.append(el('summary', '', sheet.lines.length ? `Read the ${sheet.lines.length} caption ${sheet.lines.length === 1 ? 'line' : 'lines'}` : 'No captions were sent, so only times were checked'), list);
  root.append(captions);

  const passed = checks.filter(check => check.ok);
  if (passed.length) {
    const kept = el('ul', 'passed');
    kept.append(...passed.map(check => el('li', '', check.label)));
    root.append(el('h2', '', 'Already fine'), kept);
  }

  root.append(el('h2', '', 'What the creator will read'));
  const rows = notes.map((note, i) => {
    const row = el('div', 'note'), tick = el('input'), input = el('textarea');
    tick.type = 'checkbox'; tick.checked = true; tick.setAttribute('aria-label', `Send note ${i + 1}`);
    input.rows = 2; input.value = note.text; input.maxLength = MAX_NOTE_CHARS; input.setAttribute('aria-label', `Note ${i + 1}`);
    row.append(tick, input);
    root.append(row);
    return {note, tick, input};
  });
  const extraLabel = el('label', 'extra', 'Add a note of your own'), extra = el('input');
  extra.type = 'text'; extra.maxLength = MAX_NOTE_CHARS;
  extraLabel.append(extra);
  root.append(extraLabel, el('p', 'stays', 'Only the notes above go back. Your Reel numbers and your rule list stay on this desk.'));

  const buttons = el('div', 'buttons'), send = el('button', 'send'), skip = el('button', 'quiet', 'Don’t answer');
  send.type = skip.type = 'button';
  const chosen = () => [
    ...rows.filter(row => row.tick.checked && row.input.value.trim()).map(row => ({...row.note, text: row.input.value.trim()})),
    ...(extra.value.trim() ? [{kind: 'other', text: extra.value.trim()}] : []),
  ].slice(0, MAX_NOTES);
  const update = () => {
    const count = chosen().length;
    send.textContent = count ? `Send ${count} ${count === 1 ? 'note' : 'notes'}` : 'Approve this cut';
    send.classList.toggle('approve', !count);
    for (const row of rows) row.input.disabled = !row.tick.checked;
  };
  root.addEventListener('input', update);
  update();
  let done = false;
  const finish = reply => { if (done) return; done = true; onAnswer(reply); };
  send.onclick = () => {
    const picked = chosen();
    finish({version: 1, cut_id: cutId(sheet), decision: picked.length ? 'changes' : 'approved', notes: picked});
  };
  skip.onclick = () => finish(null);
  buttons.append(send, skip);
  root.append(buttons);
  host.replaceChildren(root);
  heading.focus();
  return root;
}
