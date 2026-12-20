// "Drip", the studio tour's guide: the water-drop mascot from the sticker
// theme (sticker/img/drip.svg) with rubber-hose arms, legs and sneakers.
// drip(pose) returns an SVG <g> string drawn in a 200 x 240 box, feet at y≈226.
// Limbs carry a .drip-rim underlay: transparent in light mode, a light rim in
// dark mode so black arms still read on a dark card.
// Poses only move limbs, eyes, mouth and props, so every pose is the same
// character and the tour can tween between them.

const INK = '#000';

export const POSES = {
  hello:   {armL: [30, 176], armR: [176, 62], look: [0, 0], mouth: 'open', props: ['wave']},
  point:   {armL: [34, 178], armR: [194, 118], look: [5, -1], mouth: 'smile', props: ['pointer']},
  snip:    {armL: [30, 176], armR: [178, 150], look: [4, 2], mouth: 'grin', props: ['scissors']},
  think:   {armL: [30, 178], armR: [112, 184], look: [3, -4], mouth: 'flat', props: ['question']},
  tada:    {armL: [18, 60], armR: [182, 60], look: [0, -1], mouth: 'open', hop: 14, props: ['sparkles']},
  bye:     {armL: [36, 178], armR: [180, 84], look: [-2, 0], mouth: 'smile', wink: true}
};

function arm(from, to, side) {
  const [x0, y0] = from, [x1, y1] = to;
  // A rubber-hose bend: the control point bows away from the body.
  const cx = (x0 + x1) / 2 + side * 16, cy = (y0 + y1) / 2 + 14;
  const d = `M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`;
  return `<path class="drip-rim" d="${d}" fill="none" stroke-width="11" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>` +
    `<g transform="translate(${x1} ${y1})"><circle cx="${side * 9}" cy="-7" r="6" fill="#fff" stroke="${INK}" stroke-width="4"/>` +
    `<circle r="12" fill="#fff" stroke="${INK}" stroke-width="5"/>` +
    `<path d="M-5 -3q5 -5 10 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`;
}

function mouth(kind) {
  if (kind === 'open') return `<path d="M86 160q14 18 28 0z" fill="#e8384f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  if (kind === 'grin') return `<path d="M84 158h32q-4 14 -16 14t-16 -14z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  if (kind === 'flat') return `<path d="M90 162h18" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  if (kind === 'o') return `<ellipse cx="100" cy="163" rx="7" ry="9" fill="#e8384f" stroke="${INK}" stroke-width="4"/>`;
  return `<path d="M88 158q12 12 24 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
}

function eyes([lx, ly], wink, blink) {
  if (blink) return `<path d="M68 132q14 8 28 0M104 132q14 8 28 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  const pupil = (cx) => `<ellipse cx="${cx + lx}" cy="${132 + ly}" rx="7" ry="10" fill="${INK}"/><circle cx="${cx + lx + 2}" cy="${127 + ly}" r="2.6" fill="#fff"/>`;
  const left = `<ellipse cx="82" cy="130" rx="15" ry="20" fill="#fff" stroke="${INK}" stroke-width="4"/>${pupil(84)}`;
  const right = wink
    ? `<path d="M104 132q14 -10 28 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
    : `<ellipse cx="118" cy="130" rx="15" ry="20" fill="#fff" stroke="${INK}" stroke-width="4"/>${pupil(120)}`;
  return left + right;
}

function prop(name) {
  if (name === 'scissors') return `<g transform="translate(184 144) rotate(-20)">
    <path d="M0 -6L46 -2M0 6L46 2" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
    <path d="M0 -6L46 -2M0 6L46 2" stroke="#d7def2" stroke-width="4" stroke-linecap="round"/>
    <circle cx="-12" cy="-12" r="10" fill="#ff7eb6" stroke="${INK}" stroke-width="5"/><circle cx="-12" cy="12" r="10" fill="#ff7eb6" stroke="${INK}" stroke-width="5"/></g>`;
  if (name === 'question') return `<g transform="translate(158 40)"><circle r="22" fill="#ffd23f" stroke="${INK}" stroke-width="4"/>
    <text y="10" text-anchor="middle" font-family="Bowlby One, Arial Black, sans-serif" font-size="28" fill="${INK}">?</text>
    <circle cx="-20" cy="30" r="6" fill="#ffd23f" stroke="${INK}" stroke-width="3"/><circle cx="-30" cy="44" r="3.5" fill="#ffd23f" stroke="${INK}" stroke-width="3"/></g>`;
  if (name === 'pointer') return `<g fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"><path d="M214 106l10 -6M216 120h12M214 134l10 6"/></g>`;
  if (name === 'wave') return `<g fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"><path d="M188 36q8 8 4 20"/><path d="M196 28q14 14 6 34"/></g>`;
  if (name === 'sparkles') return ['20 30 1', '178 24 .8', '30 110 .6', '176 104 .7'].map(s => {
    const [x, y, k] = s.split(' ');
    return `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -16Q3 -3 16 0Q3 3 0 16Q-3 3 -16 0Q-3 -3 0 -16Z" fill="#ffd23f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  }).join('');
  return '';
}

export function drip(poseName = 'hello', overrides = {}) {
  const p = {...POSES[poseName], ...overrides};
  const hop = p.hop || 0;
  const body = `<g transform="translate(22 ${18 - hop}) scale(1.3)">
    <path d="M60 6C60 6 14 62 14 92a46 46 0 0 0 92 0C106 62 60 6 60 6Z" fill="#37c8f0" stroke="${INK}" stroke-width="4.6" stroke-linejoin="round"/>
    <path d="M34 84c0-14 8-28 16-38" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`;
  const legs = `<g transform="translate(0 ${-hop})"><path class="drip-rim" d="M84 196v20M116 196v20" stroke-width="11" stroke-linecap="round"/><path d="M84 196v20M116 196v20" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
    <path d="M68 216h26q6 0 6 6v4H66v-4q0-6 2-6zM106 216h26q6 0 6 6v4h-34v-4q0-6 2-6z" fill="#ffd23f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g>`;
  const shadow = `<ellipse cx="100" cy="230" rx="${46 - hop}" ry="6" fill="${INK}" opacity=".18"/>`;
  const face = `<g transform="translate(0 ${-hop})">${eyes(p.look, p.wink, p.blink)}
    <ellipse cx="66" cy="156" rx="8" ry="4.5" fill="#ff7eb6"/><ellipse cx="134" cy="156" rx="8" ry="4.5" fill="#ff7eb6"/>${mouth(p.mouth)}</g>`;
  const arms = p.arms === false ? '' : `<g transform="translate(0 ${-hop})">${arm([48, 150], p.armL, -1)}${arm([152, 150], p.armR, 1)}</g>`;
  const props = (p.props || []).map(prop).join('');
  return `<g class="drip">${shadow}${legs}${body}${face}${arms}${props}</g>`;
}
