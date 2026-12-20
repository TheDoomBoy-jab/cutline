// The pictures for each stop of the studio tour, drawn in a 480 x 300 SVG.
// Each scene builds its pieces once, then draw(t) places them for time t in
// seconds (same t, same picture). The first ~4 seconds play once; after that
// only the hand-made wobble keeps going, like paper that is never quite still.
// Drip, the guide, is drawn by tour.js on a layer above, in the spot each
// step names, so scenes keep the bottom-left corner clear.
import {clamp, lerp, smooth, onTwos, jitter, pop, keys, countUp, hash, isStill} from './kit.js';
import {STOP_NAMES} from './steps.js';

const NS = 'http://www.w3.org/2000/svg';
const C = {blue: '#2d4bff', yellow: '#ffd23f', pink: '#ff7eb6', green: '#3fbf6f', orange: '#ff5a1f', violet: '#6b5bff', cyan: '#37c8f0', red: '#e8384f'};

function esc(text) {
  return String(text).replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[ch]));
}
function group(parent, markup = '', cls = '') {
  const g = document.createElementNS(NS, 'g');
  if (cls) g.setAttribute('class', cls);
  g.innerHTML = markup;
  parent.appendChild(g);
  return g;
}
// Place a piece: translate, rotate (deg), scale; opacity 0 hides it.
function put(g, x, y, s = 1, r = 0, o = 1) {
  g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${r.toFixed(2)}) scale(${Math.max(0, s).toFixed(3)})`);
  g.style.opacity = o >= 1 ? '' : String(clamp(o));
}
// A sticker card: hard black shadow + outlined body. `fill` may be a class
// ("paper") so dark mode can recolour it.
function card(x, y, w, h, fill = 'paper', rx = 10) {
  const body = fill === 'paper' ? 'class="tk-paper"' : `fill="${fill}"`;
  return `<rect x="${x + 4}" y="${y + 4}" width="${w}" height="${h}" rx="${rx}" fill="#000"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ${body} stroke="#000" stroke-width="3"/>`;
}
function text(x, y, value, {size = 12, display = false, anchor = 'start', fill = '', weight = 700} = {}) {
  const cls = `${display ? 'tk-d' : 'tk-b'}${fill ? '' : ' tk-ink'}`;
  return `<text x="${x}" y="${y}" class="${cls}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}"${fill ? ` fill="${fill}"` : ''}>${esc(value)}</text>`;
}
// A label strip that slaps on (centred on 0,0 so it can pop from its middle).
function strip(value, {size = 13, bg = C.yellow, fg = '#000'} = {}) {
  const w = Math.round(value.length * size * 0.62 + 22), h = size + 14;
  return `<rect x="${-w / 2 + 3}" y="${-h / 2 + 3}" width="${w}" height="${h}" fill="#000"/>` +
    `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="${bg}" stroke="#000" stroke-width="3"/>` +
    `<text x="0" y="${size * 0.36}" class="tk-d" font-size="${size}" text-anchor="middle" fill="${fg}">${esc(value)}</text>`;
}
function phone(w = 70, h = 124, fill = C.violet) {
  return card(-w / 2, -h / 2, w, h, '#111', 12) +
    `<rect x="${-w / 2 + 6}" y="${-h / 2 + 6}" width="${w - 12}" height="${h - 12}" rx="7" fill="${fill}"/>` +
    `<circle cx="${-w / 6}" cy="${-h / 8}" r="${w / 7}" fill="${C.yellow}" stroke="#000" stroke-width="2.5"/>` +
    `<path d="M${-w / 2 + 6} ${h / 2 - 22}l${w / 3} -${h / 5} ${w / 4} ${h / 9} ${w / 4} -${h / 6} ${w / 6 - 2} ${h / 10}V${h / 2 - 6}H${-w / 2 + 6}Z" fill="${C.green}" stroke="#000" stroke-width="2"/>`;
}
const tick = '<path d="M-6 0l4 5 8 -10" class="tk-line" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>';
const glove = (k = 1) => `<g transform="scale(${k})"><circle cx="8" cy="-7" r="6" fill="#fff" stroke="#000" stroke-width="3.5"/><circle r="11" fill="#fff" stroke="#000" stroke-width="4"/></g>`;

// ---------------------------------------------------------------- scenes

// The whole studio as an exploded view: five layers lift apart and each gets
// a leader line and a numbered label (after the /breakdown skill).
function welcome(root) {
  const layers = [
    ['Start', 'Smart merge', C.pink],
    ['Edit', 'Timeline, Review cuts, Captions, Music', C.blue],
    ['Shape', 'Story structure, Series notes', C.green],
    ['Publish', 'Cover, Audience Sim', C.yellow],
    ['Learn', 'My Explorer, Creators', C.violet]
  ];
  const slabs = layers.map(([, , color], i) => group(root,
    `<path d="M-62 4L-30 -14H66L34 4Z" fill="#000" transform="translate(3 3)"/>` +
    `<path d="M-62 4L-30 -14H66L34 4Z" fill="${color}" stroke="#000" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M-62 4V12H34V4ZM34 4V12L66 -6V-14Z" fill="${color}"/><path d="M-62 4V12H34V4ZM34 4V12L66 -6V-14Z" fill="#000" fill-opacity=".22" stroke="#000" stroke-width="3" stroke-linejoin="round"/>` +
    (i === 1 ? '<rect x="-20" y="-9" width="40" height="8" rx="2" fill="#fff" stroke="#000" stroke-width="2"/>' : '')));
  const lines = layers.map(() => group(root, ''));
  const labels = layers.map(([name, note, color], i) => group(root,
    `<circle r="13" fill="${color}" stroke="#000" stroke-width="3"/>` +
    `<text x="0" y="5" class="tk-d" font-size="12" text-anchor="middle" fill="${i === 1 || i === 4 ? '#fff' : '#000'}">0${i + 1}</text>` +
    text(20, -1, name, {size: 15, display: true}) + text(20, 14, note, {size: 10.5, weight: 600})));
  return t => {
    const tt = onTwos(t);
    slabs.forEach((g, i) => {
      const lift = smooth(0.5 + i * 0.12, 1.3 + i * 0.12, tt);
      const y = lerp(150 + i * 9, 44 + i * 50, lift);
      put(g, 150 + jitter(i, t, 0.8), y + jitter(i + 9, t, 0.8), pop(t, 0.05 + i * 0.08));
    });
    lines.forEach((g, i) => {
      const k = smooth(1.5 + i * 0.16, 1.9 + i * 0.16, tt), y = 44 + i * 50;
      const x0 = 202, x1 = lerp(x0, 244, k);
      g.innerHTML = k > 0 ? `<path d="M${x0} ${y - 4}H${x1}" class="tk-line" stroke-width="2"/><circle cx="${x0}" cy="${y - 4}" r="3.5" class="tk-dot"/>` : '';
    });
    labels.forEach((g, i) => put(g, 258 + jitter(i + 20, t, 0.6), 40 + i * 50 + jitter(i + 30, t, 0.6), pop(t, 1.75 + i * 0.16)));
  };
}

// Three raw clips; a retake gets stamped out and the rest join into one video.
function merge(root) {
  const tiles = [C.pink, C.violet, C.cyan].map((color, i) => group(root,
    phone(58, 100, color) + `<g transform="translate(0 68)">${strip(`take ${i + 1}`, {size: 10, bg: '#fff'})}</g>`));
  const stamp = group(root, `<g transform="rotate(-14)"><rect x="-44" y="-16" width="88" height="32" rx="4" fill="none" stroke="${C.red}" stroke-width="4"/>` +
    `<text x="0" y="7" class="tk-d" font-size="17" text-anchor="middle" fill="${C.red}">RETAKE</text></g>`);
  const bar = group(root, '');
  const label = group(root, strip('One clean video', {size: 14, bg: C.green}));
  return t => {
    const tt = onTwos(t);
    const join = smooth(2.3, 3.1, tt);
    const fan = [[180, 112, -8], [262, 100, 3], [344, 112, 10]];
    tiles.forEach((g, i) => {
      const [fx, fy, fr] = fan[i];
      const drop = i === 1 ? smooth(2.2, 2.9, tt) : 0;
      const tx = [178, 0, 300][i];
      const x = i === 1 ? fx : lerp(fx, tx, join), y = i === 1 ? fy + drop * 220 : lerp(fy, 112, join);
      put(g, x + jitter(i, t, 0.8), y, pop(t, 0.1 + i * 0.18) * (i === 1 ? 1 : lerp(1, 0.9, join)), (i === 1 ? fr + drop * 50 : lerp(fr, 0, join)) + jitter(i + 5, t, 0.6), i === 1 ? 1 - drop : 1);
    });
    put(stamp, 262, 100, pop(t, 1.3), jitter(3, t, 1), 1 - smooth(2.2, 2.6, tt));
    const w = 280 * smooth(2.9, 3.5, tt);
    bar.innerHTML = w > 2 ? `<rect x="104" y="232" width="${w}" height="20" rx="6" fill="#000"/><rect x="100" y="228" width="${w}" height="20" rx="6" fill="${C.cyan}" stroke="#000" stroke-width="3"/>` +
      (w > 120 ? `<path d="M${100 + w * 0.5} 228v20" stroke="#000" stroke-width="3"/>` : '') : '';
    put(label, 380, 200, pop(t, 3.4), -4 + jitter(7, t, 1));
  };
}

// Video + a timeline that colours in as a playhead sweeps; findings pin on.
function timeline(root) {
  const vid = group(root, phone(84, 148, C.blue) +
    `<rect x="-32" y="-64" width="64" height="128" rx="4" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 4"/>`);
  const segs = [[0, 0.12, C.red], [0.12, 0.5, C.green], [0.5, 0.78, C.yellow], [0.78, 1, C.green]];
  const X0 = 110, W = 350, Y = 214;
  const bar = group(root, `<rect x="${X0 + 4}" y="${Y + 4}" width="${W}" height="26" rx="6" fill="#000"/><rect x="${X0}" y="${Y}" width="${W}" height="26" rx="6" class="tk-paper" stroke="#000" stroke-width="3"/>`);
  const fill = group(root, '');
  const head = group(root, `<path d="M0 -8V30" stroke="#000" stroke-width="3"/><path d="M-7 -14h14l-7 8z" fill="#000"/>`);
  const pins = [['No sound', X0 + W * 0.06, C.red], ['Same shot for a while', X0 + W * 0.64, C.yellow]].map(([label, x, color]) =>
    ({g: group(root, `<path d="M0 0V-18" stroke="#000" stroke-width="3"/>` + `<g transform="translate(0 -32)">${strip(label, {size: 11, bg: color})}</g>`), x}));
  const btn = group(root, strip('Review video', {size: 13, bg: C.pink}));
  return t => {
    const tt = onTwos(t);
    put(vid, 190 + jitter(1, t, 0.6), 96 + jitter(2, t, 0.6), pop(t, 0.05), -3 + jitter(3, t, 0.5));
    const press = t > 0.7 && t < 0.95 ? 0.9 : pop(t, 0.3);
    put(btn, 360, 70, press, 3 + jitter(4, t, 0.8));
    put(bar, 0, 0);
    const k = smooth(1, 2.6, tt);
    fill.innerHTML = segs.map(([a, b, color]) => {
      const w = clamp(k - a, 0, b - a) * W;
      return w > 0 ? `<rect x="${X0 + a * W + 3}" y="${Y + 3}" width="${Math.max(0, w - (b === 1 ? 6 : 0))}" height="20" rx="3" fill="${color}"/>` : '';
    }).join('');
    put(head, X0 + k * W, Y, 1, 0, k > 0 && k < 1 ? 1 : 0);
    pins.forEach(({g, x}, i) => put(g, x, Y - 2, pop(t, 2.7 + i * 0.35), jitter(10 + i, t, 1.2)));
  };
}

// The five review steps light up; scissors snip the slow part out.
function cuts(root) {
  const names = ['Watch', 'Trim', 'Start', 'Extras', 'Download'];
  const steps = names.map((name, i) => group(root,
    `<circle r="15" fill="${[C.blue, C.pink, C.green, C.yellow, C.violet][i]}" stroke="#000" stroke-width="3"/>` +
    `<text y="5" class="tk-d" font-size="14" text-anchor="middle" fill="${i === 0 || i === 4 ? '#fff' : '#000'}">${i + 1}</text>` +
    text(0, 32, name, {size: 11, anchor: 'middle'})));
  const left = group(root, card(0, 0, 140, 34, C.green, 6));
  const slow = group(root, card(0, 0, 70, 34, C.red, 6) + text(35, 22, 'slow', {size: 12, anchor: 'middle', fill: '#fff'}));
  const right = group(root, card(0, 0, 120, 34, C.green, 6));
  const scissors = group(root, `<g transform="rotate(90)"><path d="M0 -6L46 -2M0 6L46 2" stroke="#000" stroke-width="9" stroke-linecap="round"/><path d="M0 -6L46 -2M0 6L46 2" stroke="#d7def2" stroke-width="4" stroke-linecap="round"/>` +
    `<circle cx="-12" cy="-12" r="10" fill="${C.pink}" stroke="#000" stroke-width="5"/><circle cx="-12" cy="12" r="10" fill="${C.pink}" stroke="#000" stroke-width="5"/></g>`);
  const note = group(root, strip('Never cuts mid-word', {size: 11, bg: '#fff'}));
  const scraps = [0, 1, 2, 3, 4].map(i => group(root, `<rect x="-5" y="-4" width="10" height="8" fill="${i % 2 ? C.red : C.yellow}" stroke="#000" stroke-width="2"/>`));
  return t => {
    const tt = onTwos(t);
    const active = Math.min(4, Math.floor(clamp((tt - 0.3) / 0.45, 0, 5)));
    steps.forEach((g, i) => put(g, 150 + i * 72, 48, (i <= active ? 1 : 0.8) * pop(t, 0.05 + i * 0.08), jitter(i, t, 1), i <= active ? 1 : 0.45));
    const cut = smooth(2.5, 3.3, tt);
    put(left, 120, 150 + jitter(6, t, 0.5));
    put(slow, 262, 150 + cut * 160, 1, cut * 40, 1 - cut);
    put(right, lerp(334, 264, smooth(2.9, 3.6, tt)), 150 + jitter(7, t, 0.5));
    const snip = keys([[0, 0], [1.4, 0], [1.8, 1], [2.4, 1], [2.6, 0]], tt);
    put(scissors, 297, 104 + snip * 22, pop(t, 1.3), jitter(8, t, 2) + (Math.floor(t * 6) % 2 ? 6 : -6) * (tt > 1.8 && tt < 2.5 ? 1 : 0), 1 - smooth(2.6, 2.9, tt));
    scraps.forEach((g, i) => {
      const age = clamp(tt - 2.45, 0, 2);
      put(g, 297 + (hash(i) - 0.5) * 90 * age, 167 + age * (-60 + 120 * age) + hash(i + 7) * 10, 1, hash(i + 3) * 360 * age, age > 0 && age < 1.2 ? 1 : 0);
    });
    put(note, 344, 236, pop(t, 3.7), -3 + jitter(9, t, 1));
  };
}

// Words pop into a caption; an unsure word gets checked; then it is dragged.
function captions(root) {
  const vid = group(root, phone(120, 212, C.pink));
  const words = ['cut', 'the', 'slow', 'bits'];
  const cap = group(root, '');
  const hand = group(root, glove(1.1));
  const trail = group(root, '');
  const lang = group(root, strip('हिंदी + English', {size: 12, bg: C.yellow}));
  const second = group(root, strip('Second listen', {size: 11, bg: '#fff'}));
  return t => {
    const tt = onTwos(t);
    put(vid, 250, 150, pop(t, 0.05), jitter(1, t, 0.5));
    const shown = clamp(Math.floor((tt - 0.5) / 0.35) + 1, 0, 4);
    const checked = tt > 2.6;
    const move = smooth(3.2, 4.1, tt);
    const cy = lerp(205, 150, move);
    let x = 0;
    const parts = words.slice(0, shown).map(word => {
      const w = word.length * 10 + 10;
      const unsure = word === 'slow' && !checked && tt > 1.6;
      const out = `<g transform="translate(${x} 0)">${unsure ? `<rect x="-2" y="-15" width="${w}" height="21" fill="${C.yellow}" stroke="#000" stroke-width="2"/>` : ''}` +
        `<text x="${w / 2 - 2}" y="0" class="tk-d" font-size="16" text-anchor="middle" fill="${unsure ? '#000' : '#fff'}" stroke="#000" stroke-width="${unsure ? 0 : 4}" paint-order="stroke">${word}</text></g>`;
      x += w;
      return out;
    }).join('');
    cap.innerHTML = `<g transform="translate(${250 - x / 2} ${cy})">${parts}</g>`;
    put(second, 380, 186, pop(t, 1.7), 4 + jitter(3, t, 1), checked ? 0 : 1);
    if (checked) put(second, 380, 186, 1, 4, 0);
    put(hand, 250 + 46, cy + 6, pop(t, 3.0), jitter(4, t, 2), tt > 2.95 && tt < 4.6 ? 1 : 0);
    trail.innerHTML = move > 0 ? `<path d="M296 211V${cy + 18}" fill="none" class="tk-line" stroke-width="2.5" stroke-dasharray="5 5"/>` : '';
    put(lang, 120 + 30, 60, pop(t, 0.9), -6 + jitter(5, t, 1));
  };
}

// A record spins on twos, three song picks fan out, a window picks the part.
function music(root) {
  const disc = group(root, `<circle r="58" fill="#111" stroke="#000" stroke-width="3"/><circle r="44" fill="none" stroke="#333" stroke-width="2"/><circle r="32" fill="none" stroke="#333" stroke-width="2"/>` +
    `<circle r="18" fill="${C.pink}" stroke="#000" stroke-width="3"/><circle r="3" fill="#000"/><path d="M-4 -48a48 48 0 0 1 30 10" stroke="#555" stroke-width="4" fill="none" stroke-linecap="round"/>`);
  const picks = ['Upbeat pick', 'Chill pick', 'Hype pick'].map((name, i) => group(root,
    card(-64, -18, 128, 36, [C.yellow, C.cyan, C.pink][i], 8) + text(-50, 5, `♪ ${name}`, {size: 12, fill: '#000'})));
  const bars = Array.from({length: 46}, (_, i) => 8 + Math.round(hash(i + 40) * 22 + Math.sin(i / 3) * 6));
  const wave = group(root, bars.map((h, i) => `<rect x="${110 + i * 7.4}" y="${250 - h}" width="4.6" height="${h * 2 - 14}" rx="2" class="tk-ink-fill"/>`).join(''));
  const win = group(root, '');
  const label = group(root, strip('The part you like', {size: 11, bg: C.yellow}));
  return t => {
    const tt = onTwos(t);
    put(disc, 180, 104, pop(t, 0.05), Math.floor(t * 12) * 15);
    picks.forEach((g, i) => put(g, 370 + jitter(i, t, 0.6), 56 + i * 50, pop(t, 0.7 + i * 0.25), [-4, 3, -2][i] + jitter(i + 4, t, 0.8)));
    put(wave, 0, 0, 1, 0, smooth(1.4, 1.8, tt));
    const wx = lerp(130, 300, smooth(2.2, 3.4, tt)) + Math.sin(t * 0.8) * 4 * smooth(3.4, 4, tt);
    win.innerHTML = tt > 2 ? `<rect x="${wx}" y="222" width="96" height="52" rx="6" fill="${C.yellow}" fill-opacity=".35" stroke="#000" stroke-width="3"/>` : '';
    put(label, wx + 48, 210, pop(t, 2.2), jitter(7, t, 1));
  };
}

// Beats on a line, your moments fall onto it, a gap is flagged, payoff moves first.
function story(root) {
  const beats = [['Hook', C.yellow], ['Setup', C.cyan], ['Turn', C.green], ['Payoff', C.pink]];
  const chips = beats.map(([name, color]) => group(root, strip(name, {size: 12, bg: color})));
  const line = group(root, `<path d="M110 160H460" class="tk-line" stroke-width="3"/>`);
  const dots = [0.1, 0.3, 0.42, 0.85, 0.93].map(() => group(root, `<circle r="7" fill="${C.blue}" stroke="#000" stroke-width="2.5"/>`));
  const gap = group(root, strip('gap', {size: 11, bg: C.red, fg: '#fff'}));
  const meter = group(root, '');
  const tag = group(root, strip('Payoff first', {size: 13, bg: C.pink}));
  const X = [150, 240, 330, 420];
  return t => {
    const tt = onTwos(t);
    put(line, 0, 0);
    const swap = smooth(3.0, 3.6, tt);
    chips.forEach((g, i) => {
      let x = X[i], y = 120;
      if (i === 3) { x = lerp(X[3], X[0], swap); y = 120 - Math.sin(swap * Math.PI) * 60; }
      else x = lerp(X[i], X[i + 1 > 3 ? 3 : i + 1], swap);
      put(g, x + jitter(i, t, 0.6), y + jitter(i + 5, t, 0.6), pop(t, 0.1 + i * 0.12), jitter(i + 9, t, 1.5));
    });
    [0.1, 0.3, 0.42, 0.85, 0.93].forEach((f, i) => {
      const fall = smooth(0.8 + i * 0.15, 1.2 + i * 0.15, tt);
      put(dots[i], 110 + f * 350, lerp(40, 160, fall), 1, 0, fall > 0 ? 1 : 0);
    });
    put(gap, 330, 192, pop(t, 2.0), jitter(14, t, 2), 1 - swap);
    const fit = smooth(1.8, 2.8, tt);
    meter.innerHTML = `<g transform="translate(110 232)">${text(0, 0, 'Fit', {size: 12})}<rect x="32" y="-12" width="200" height="14" rx="7" class="tk-paper" stroke="#000" stroke-width="2.5"/>` +
      `<rect x="34" y="-10" width="${Math.max(0, 196 * fit * 0.8 + 196 * 0.2 * swap - 2)}" height="10" rx="5" fill="${C.green}"/></g>`;
    put(tag, 404, 198, pop(t, 3.6), -4 + jitter(15, t, 1));
  };
}

// A notebook writes itself; sticky notes pin on; checks tick.
function lore(root) {
  const book = group(root, card(0, 0, 180, 220, 'paper', 8) + `<path d="M24 0V220" stroke="${C.red}" stroke-width="2"/>` +
    Array.from({length: 9}, (_, i) => `<path d="M0 ${34 + i * 21}H180" class="tk-rule" stroke-width="1.2"/>`).join(''));
  const ink = group(root, '');
  const notes = [['Recurring prop', C.yellow], ['Episode 3 callback', C.cyan], ['Open question?', C.pink]].map(([label, color]) =>
    group(root, card(-64, -22, 128, 44, color, 4) + text(0, 5, label, {size: 11, anchor: 'middle', fill: '#000'})));
  const checks = [0, 1, 2].map(() => group(root, `<rect x="-11" y="-11" width="22" height="22" rx="4" class="tk-paper" stroke="#000" stroke-width="3"/>`));
  const ticks = [0, 1, 2].map(() => group(root, tick));
  return t => {
    const tt = onTwos(t);
    put(book, 110 + jitter(1, t, 0.5), 40 + jitter(2, t, 0.5), 1, -2);
    const lens = [120, 140, 90, 130, 70, 110];
    ink.innerHTML = lens.map((len, i) => {
      const w = len * smooth(0.4 + i * 0.3, 0.7 + i * 0.3, tt);
      return w > 1 ? `<path d="M${144} ${64 + i * 21}h${w}" class="tk-line" stroke-width="5" stroke-linecap="round" transform="rotate(-2 110 40)"/>` : '';
    }).join('');
    notes.forEach((g, i) => put(g, 390 + jitter(i, t, 0.8), 60 + i * 64, pop(t, 1.2 + i * 0.35), [5, -4, 3][i] + jitter(i + 5, t, 1)));
    checks.forEach((g, i) => put(g, 300, 60 + i * 64, pop(t, 1.2 + i * 0.35)));
    ticks.forEach((g, i) => put(g, 300, 60 + i * 64, pop(t, 2.6 + i * 0.3) * 1.2));
  };
}

// Grab a frame (flash), three crops, an AI review card.
function cover(root) {
  const frame = group(root, phone(96, 170, C.cyan) + `<g transform="translate(0 50)">${text(0, 0, 'THE FIX', {size: 16, display: true, anchor: 'middle', fill: '#fff'})}</g>`);
  const flash = group(root, `<rect x="-60" y="-95" width="120" height="190" rx="12" fill="#fff"/>`);
  const crops = [['9:16', 54, 96], ['3:4', 66, 88], ['1:1', 76, 76]].map(([name, w, h]) => group(root,
    card(-w / 2, -h / 2, w, h, C.cyan, 6) + `<circle cx="-6" cy="-8" r="${w / 6}" fill="${C.yellow}" stroke="#000" stroke-width="2"/>` +
    `<g transform="translate(0 ${h / 2 + 16})">${text(0, 0, name, {size: 12, display: true, anchor: 'middle'})}</g>`));
  const review = group(root, card(-92, -40, 184, 80, 'paper', 10) +
    text(-80, -18, 'AI cover review', {size: 12, display: true}) +
    `<g transform="translate(-72 2)">${tick}</g>` + text(-58, 7, 'Face is clear', {size: 11}) +
    `<g transform="translate(-72 26)"><path d="M-6 0h10m-4 -5l5 5 -5 5" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" class="tk-line"/></g>` + text(-58, 31, 'Make the title bigger', {size: 11}));
  return t => {
    const tt = onTwos(t);
    put(frame, 170, 120, pop(t, 0.05), -3 + jitter(1, t, 0.6));
    put(flash, 170, 120, 1, -3, tt > 0.7 && tt < 1.0 ? 0.9 - (tt - 0.7) * 3 : 0);
    crops.forEach((g, i) => put(g, 290 + i * 70, 96 + jitter(i, t, 0.6), pop(t, 1.2 + i * 0.2), jitter(i + 4, t, 1)));
    put(review, 360, 236, pop(t, 2.4), 2 + jitter(8, t, 0.8));
  };
}

// A practice audience: dots light up round by round as the share spreads.
function sim(root) {
  const nodes = Array.from({length: 34}, (_, i) => ({x: 130 + hash(i + 1) * 320, y: 30 + hash(i + 50) * 190, r: Math.floor(hash(i + 90) * 5)}));
  nodes[0] = {x: 290, y: 125, r: -1};
  const edges = [];
  nodes.forEach((n, i) => {
    if (i === 0) return;
    let best = 0, bestD = 1e9;
    nodes.forEach((m, j) => {
      if (j === i || m.r >= n.r) return;
      const d = (m.x - n.x) ** 2 + (m.y - n.y) ** 2;
      if (d < bestD) { bestD = d; best = j; }
    });
    edges.push([best, i]);
  });
  const lines = group(root, '');
  const dots = nodes.map((n, i) => group(root, `<circle r="${i === 0 ? 11 : 7}" stroke="#000" stroke-width="2.5"/>`));
  const counter = group(root, '');
  const note = group(root, strip('A practice run, not a forecast', {size: 11, bg: '#fff'}));
  return t => {
    const tt = onTwos(t);
    const round = Math.min(3.2, (tt - 0.6) / 0.6);
    lines.innerHTML = edges.map(([a, b]) => {
      const on = round >= nodes[b].r;
      return `<path d="M${nodes[a].x} ${nodes[a].y}L${nodes[b].x} ${nodes[b].y}" stroke="${on ? '#000' : '#999'}" stroke-width="${on ? 2.5 : 1}" stroke-dasharray="${on ? '' : '3 4'}"/>`;
    }).join('');
    let lit = 0;
    dots.forEach((g, i) => {
      const on = round >= nodes[i].r;
      if (on) lit++;
      g.firstChild.setAttribute('fill', i === 0 ? C.yellow : on ? C.pink : '#d9d4e8');
      put(g, nodes[i].x + jitter(i, t, 0.7), nodes[i].y + jitter(i + 40, t, 0.7), on ? pop(t, 0.6 + Math.max(0, nodes[i].r) * 0.6) : 0.8);
    });
    const shown = countUp(t, 0.6, 2.6, Math.round((lit / nodes.length) * 100));
    counter.innerHTML = `<g transform="translate(392 24)">${strip(`reached ${shown} of 100`, {size: 12, bg: C.yellow})}</g>`;
    put(note, 300, 274, pop(t, 3.2), -2 + jitter(3, t, 1));
  };
}

// A file explorer: account folder > Reel folder > insights file with a chart.
function explorer(root) {
  const win = group(root, card(0, 0, 340, 230, 'paper', 10) + `<rect x="0" y="0" width="340" height="28" rx="10" fill="${C.blue}" stroke="#000" stroke-width="3"/>` +
    `<circle cx="18" cy="14" r="5" fill="${C.pink}" stroke="#000" stroke-width="2"/><circle cx="34" cy="14" r="5" fill="${C.yellow}" stroke="#000" stroke-width="2"/><circle cx="50" cy="14" r="5" fill="${C.green}" stroke="#000" stroke-width="2"/>` +
    `<text x="70" y="19" class="tk-b" font-size="12" font-weight="700" fill="#fff">My Explorer</text>`);
  const folder = (label, color) => `<path d="M-26 -14h18l5 6h29v30h-52z" fill="${color}" stroke="#000" stroke-width="3" stroke-linejoin="round"/>` + text(0, 34, label, {size: 10.5, anchor: 'middle'});
  const level1 = ['@you', '@brand'].map((name, i) => group(root, folder(name, [C.yellow, C.cyan][i])));
  const level2 = ['Reel 1', 'Reel 2', 'Reel 3'].map(name => group(root, folder(name, C.pink)));
  const file = group(root, '');
  const path = group(root, '');
  return t => {
    const tt = onTwos(t);
    put(win, 120 + jitter(1, t, 0.4), 34 + jitter(2, t, 0.4));
    const open1 = tt > 1.6, open2 = tt > 2.8;
    level1.forEach((g, i) => put(g, 180 + i * 90, 110, pop(t, 0.4 + i * 0.2), jitter(i + 3, t, 1), open1 ? 0 : 1));
    level2.forEach((g, i) => put(g, 180 + i * 90, 110, open1 ? pop(t, 1.7 + i * 0.15) : 0, jitter(i + 6, t, 1), open1 && !open2 ? 1 : 0));
    path.innerHTML = `<text x="134" y="80" class="tk-b tk-ink" font-size="11" font-weight="700">${open2 ? '@you › Reel 1 › insights' : open1 ? '@you ›' : 'Accounts'}</text>`;
    const grow = smooth(3.0, 3.8, tt);
    const heights = [30, 46, 38, 70, 58, 84];
    file.innerHTML = open2 ? `<g transform="translate(150 100)">` + heights.map((h, i) => `<rect x="${i * 30}" y="${100 - h * grow}" width="20" height="${h * grow}" fill="${[C.blue, C.cyan, C.green, C.pink, C.yellow, C.violet][i]}" stroke="#000" stroke-width="2.5"/>`).join('') +
      `<path d="M-6 100H180" class="tk-line" stroke-width="3"/></g>` + `<g transform="translate(380 150) rotate(${-4 + jitter(9, t, 1)}) scale(${pop(t, 3.6)})">${strip('What to try next', {size: 11, bg: C.yellow})}</g>` : '';
  };
}

// Speech bubbles from the creators page, then the "What they cut" band.
function creators(root) {
  const quotes = [['Useful for UGC work', C.cyan], ['AI personas helped', C.pink], ['Everything in one place', C.green]];
  const bubbles = quotes.map(([label, color]) => group(root,
    `<path d="M-84 -26h168v46h-120l-18 16 2 -16h-32z" fill="#000" transform="translate(4 4)"/>` +
    `<path d="M-84 -26h168v46h-120l-18 16 2 -16h-32z" fill="${color}" stroke="#000" stroke-width="3" stroke-linejoin="round"/>` + text(0, 3, label, {size: 12, display: true, anchor: 'middle', fill: '#000'})));
  const band = group(root, `<g transform="rotate(-4)"><rect x="-170" y="-22" width="340" height="44" fill="#000" transform="translate(4 4)"/><rect x="-170" y="-22" width="340" height="44" fill="${C.yellow}" stroke="#000" stroke-width="3"/>` +
    text(0, 7, 'What they cut: 6 s and 4 s', {size: 17, display: true, anchor: 'middle', fill: '#000'}) + '</g>');
  return t => {
    bubbles.forEach((g, i) => put(g, [210, 380, 270][i] + jitter(i, t, 0.8), [56, 104, 160][i] + jitter(i + 4, t, 0.8), pop(t, 0.3 + i * 0.45), [-3, 4, -2][i] + jitter(i + 8, t, 1)));
    put(band, 300, 240, pop(t, 2.0), jitter(12, t, 0.6));
  };
}

// The route picker: a line draws itself through the tools for your case.
function pick(root, state) {
  const spots = [[150, 56], [300, 46], [420, 120], [320, 206], [180, 224]];
  const path = group(root, '');
  const stops = spots.map(() => group(root, ''));
  const colors = [C.yellow, C.cyan, C.pink, C.green, C.violet];
  let shownRoute = null, routeStart = 0;
  return t => {
    const route = state.route;
    if (route !== shownRoute) {
      shownRoute = route; routeStart = t;
      stops.forEach((g, i) => {
        const id = route?.stops[i];
        g.innerHTML = id ? strip(`${i + 1}. ${STOP_NAMES[id]}`, {size: 12, bg: colors[i]}) : '';
      });
    }
    if (!route) {
      path.innerHTML = '';
      stops.forEach(g => put(g, 0, 0, 0));
      return;
    }
    const n = route.stops.length, lt = isStill() ? 99 : onTwos(t - routeStart);
    const pts = spots.slice(0, n);
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
    let total = 0;
    for (let i = 1; i < n; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const k = smooth(0.1, 0.4 + n * 0.3, lt);
    path.innerHTML = `<path d="${d}" fill="none" stroke="${C.red}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${total}" stroke-dashoffset="${total * (1 - k)}"/>`;
    stops.forEach((g, i) => {
      if (i >= n) return put(g, 0, 0, 0);
      const [x, y] = spots[i];
      put(g, x + jitter(i, t, 0.6), y + jitter(i + 5, t, 0.6), pop(lt, 0.1 + i * 0.3), [-3, 2, -2, 3, -1][i] + jitter(i + 9, t, 1));
    });
  };
}

export const SCENES = {welcome, merge, timeline, cuts, captions, music, story, lore, cover, sim, explorer, creators, pick};
// How long the one-time part of each scene runs (s); Replay restarts it.
export const SCENE_LENGTH = 4.6;
