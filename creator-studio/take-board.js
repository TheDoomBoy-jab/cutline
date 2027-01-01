// The cutting board on the welcome page: nine real takes get trimmed by the glove,
// the trimmings land on the floor and what is left becomes one video. Every length is
// true to take-proof.js. Without motion the board shows the finished state.
import {animate} from './vendor/motion-15.1.0/motion.js';
import {TAKES, kept, seconds, totals} from './take-proof.js';

const COLOURS = ['yellow', 'pink', 'green', 'cyan', 'orange', 'yellow', 'pink', 'green', 'cyan'];
const LONGEST = Math.max(...TAKES.map(t => t.filmed));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const percent = (value, of) => `${(value / of * 100).toFixed(3)}%`;

function el(tag, className, parent) {
  const node = document.createElement(tag);
  node.className = className;
  parent?.append(node);
  return node;
}

// The same scatter every time, so the floor looks the same on every visit.
function scatter(seed) {
  let state = seed;
  return (from, to) => {
    state = (state * 16807) % 2147483647;
    return from + (state / 2147483647) * (to - from);
  };
}

export function mountBoard(board, {glove, floor, onGlove = () => {}} = {}) {
  const rowsHost = board.querySelector('[data-rows]');
  const strip = board.querySelector('[data-strip]');
  const count = board.querySelector('[data-count]');
  const burst = board.querySelector('[data-burst]');
  const replay = board.querySelector('[data-replay]');
  const total = totals();

  let at = 0;
  const rows = TAKES.map((take, index) => {
    const row = el('div', 'board-row', rowsHost);
    const track = el('div', 'board-track', row);
    track.style.width = percent(take.filmed, LONGEST);
    const ghost = el('span', 'board-ghost', track);
    const body = el('div', 'board-take', track);
    const piece = (className, from, to) => {
      const node = el('span', className, body);
      node.style.left = percent(from, take.filmed);
      node.style.width = percent(to - from, take.filmed);
      return node;
    };
    const scraps = [piece('board-scrap', 0, take.from), piece('board-scrap', take.to, take.filmed)];
    const keep = piece(`board-keep is-${COLOURS[index]}`, take.from, take.to);
    const joined = el('span', `board-piece is-${COLOURS[index]}`, strip);
    joined.style.left = percent(at, total.kept);
    joined.style.width = percent(kept(take), total.kept);
    at += kept(take);
    return {take, ghost, body, scraps, keep, joined};
  });
  const scraps = rows.flatMap(row => row.scraps);
  const moving = [...rows.flatMap(row => [row.ghost, row.body, row.joined]), ...scraps, burst, count, ...(glove ? [glove] : [])];

  let controls = [];
  let run = 0;
  const setCount = value => { count.textContent = seconds(value); };

  function reset() {
    run++;
    for (const control of controls) control.cancel();
    controls = [];
    for (const node of moving) { node.style.transform = ''; node.style.opacity = ''; }
    board.classList.remove('is-playing', 'is-swept');
  }
  function finish({swept = false} = {}) {
    reset();
    setCount(total.kept);
    board.classList.toggle('is-swept', swept);
    replay.hidden = still.matches;
  }

  async function play() {
    if (still.matches) return finish({swept: true});
    reset();
    const mine = run;
    replay.hidden = true;
    board.classList.add('is-playing');
    setCount(total.filmed);

    // Measure everything before the first move.
    const rand = scatter(41);
    const box = rowsHost.getBoundingClientRect();
    const floorTop = floor().top;
    const scale = Math.min(1, innerWidth / 900);
    const places = rows.map(row => ({body: row.body.getBoundingClientRect(), keep: row.keep.getBoundingClientRect(), joined: row.joined.getBoundingClientRect()}));
    const falls = scraps.map(scrap => {
      const from = scrap.getBoundingClientRect();
      return {down: floorTop - from.bottom + rand(6, 40), across: rand(-70, 70) * scale, spin: rand(-200, 200)};
    });
    const home = glove?.getBoundingClientRect();
    const steps = [];
    const SORT = 0.95, CUT = 1.75, EACH = 0.1;

    // 1. The takes land in a pile, then sort themselves into rows.
    rows.forEach((row, i) => {
      const {body} = places[i];
      const x = box.left + box.width / 2 - (body.left + body.width / 2) + rand(-60, 60) * scale;
      const y = box.top + box.height / 2 - (body.top + body.height / 2) + rand(-34, 34);
      const tilt = rand(-34, 34);
      steps.push([row.body, {x: [x * 1.5, x], y: [y - 460, y], rotate: [tilt * 3, tilt], opacity: [0, 1]}, {at: i * 0.055, duration: 0.42, ease: [0.3, 0, 0.3, 1.25]}]);
      steps.push([row.body, {x: 0, y: 0, rotate: 0}, {at: SORT + i * 0.04, type: 'spring', duration: 0.75, bounce: 0.35}]);
      steps.push([row.ghost, {opacity: [0, 0]}, {at: 0, duration: CUT}]);
    });

    // 2. The glove snips up the starts and back down the ends.
    const cutTimes = [];
    const last = rows.length - 1;
    const order = [...rows.map((_, i) => [last - i, 0]), ...rows.map((_, i) => [i, 1])];
    const path = order.map(([i, side]) => {
      const keep = places[i].keep;
      return [side ? keep.right : keep.left, keep.top + keep.height / 2];
    });
    order.forEach(([i, side], n) => { cutTimes[i * 2 + side] = CUT + 0.22 + n * EACH + (side ? 0.18 : 0); });
    if (glove) {
      const tip = {x: home.left + home.width / 2, y: home.top + home.height * 0.12};
      const length = 0.22 + order.length * EACH + 0.18 + 0.5;
      const when = [0, ...order.map(([i, side]) => (cutTimes[i * 2 + side] - CUT) / length), 1];
      const size = Math.min(1.15, 84 / home.width);
      const reach = home.height * 0.88 * size;
      steps.push([glove, {
        x: [0, ...path.map(p => p[0] - tip.x), 0],
        // Fingers point up on the way up and down on the way down.
        y: [0, ...path.map((p, n) => p[1] - tip.y - home.height * 0.38 + (order[n][1] ? -reach / 2 : reach / 2)), 0],
        rotate: [0, ...order.map(([, side]) => side ? 180 : 0), 360],
        scale: [1, ...order.map(() => size), 1],
      }, {at: CUT, duration: length, times: when, ease: 'easeInOut'}]);
    }

    // 3. Each trimming drops to the floor as it is cut.
    scraps.forEach((scrap, n) => {
      const fall = falls[n];
      const time = 0.42 + Math.sqrt(Math.max(60, fall.down)) / 42;
      steps.push([scrap, {
        x: [0, fall.across * 0.15, fall.across, fall.across * 1.08, fall.across * 1.1],
        y: [0, -12, fall.down, fall.down - 16, fall.down],
        rotate: [0, fall.spin * 0.08, fall.spin * 0.94, fall.spin, fall.spin],
      }, {at: cutTimes[n], duration: time, times: [0, 0.14, 0.78, 0.89, 1], ease: ['easeOut', 'easeIn', 'easeOut', 'easeIn']}]);
      steps.push([rows[n >> 1].ghost, {opacity: 1}, {at: Math.max(cutTimes[(n >> 1) * 2], cutTimes[(n >> 1) * 2 + 1]), duration: 0.2}]);
    });

    // 4. What is left joins into one video.
    const JOIN = Math.max(...cutTimes) + 0.3;
    rows.forEach((row, i) => {
      const {keep, joined} = places[i];
      steps.push([row.joined, {opacity: [0, 0]}, {at: 0, duration: JOIN + i * 0.07}]);
      steps.push([row.joined, {
        opacity: [1, 1],
        x: [keep.left - joined.left, 0], y: [keep.top - joined.top, 0],
        scaleX: [keep.width / joined.width, 1], scaleY: [keep.height / joined.height, 1],
      }, {at: JOIN + i * 0.07, type: 'spring', duration: 0.7, bounce: 0.25}]);
    });
    const DONE = JOIN + last * 0.07 + 0.45;
    steps.push([burst, {scale: [0, 0]}, {at: 0, duration: DONE}]);
    steps.push([burst, {scale: [0, 1], rotate: [-120, 0]}, {at: DONE, type: 'spring', duration: 0.8, bounce: 0.5}]);
    steps.push([count, {scale: [1, 1.18, 1]}, {at: DONE, duration: 0.4}]);

    const sequence = animate(steps);
    const tally = animate(total.filmed, total.kept, {delay: Math.min(...cutTimes), duration: Math.max(...cutTimes) - Math.min(...cutTimes), ease: 'linear', onUpdate: value => { if (mine === run) setCount(value); }});
    controls = [sequence, tally];
    // The eyes follow the glove while it works.
    const follow = () => {
      if (mine !== run || !board.classList.contains('is-playing')) return;
      if (glove) onGlove(glove.getBoundingClientRect());
      requestAnimationFrame(follow);
    };
    follow();
    await sequence;
    if (mine !== run) return;
    setCount(total.kept);
    board.classList.remove('is-playing');
    replay.hidden = false;
  }

  // Trimmings on the floor hop when the pointer runs into them.
  scraps.forEach((scrap, n) => scrap.addEventListener('pointerenter', () => {
    if (still.matches || board.classList.contains('is-playing') || board.classList.contains('is-swept')) return;
    const y = Number(/translateY\((-?[\d.]+)px\)/.exec(scrap.style.transform)?.[1]);
    if (!Number.isFinite(y)) return;
    controls.push(animate(scrap, {y: [y, y - 60 - n % 4 * 12, y]}, {duration: 0.55, times: [0, 0.45, 1], ease: ['easeOut', 'easeIn']}));
  }));

  replay.addEventListener('click', play);
  // The trimmings are placed in pixels, so a new width sweeps the floor.
  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === width) return;
    width = innerWidth;
    if (played) finish({swept: true});
  });
  still.addEventListener('change', () => finish({swept: true}));

  let played = false;
  board.classList.add('is-ready', 'is-waiting');
  setCount(total.filmed);
  if (still.matches) { board.classList.remove('is-waiting'); played = true; finish({swept: true}); return; }
  new IntersectionObserver((entries, observer) => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    // Let the display face load first: it changes where everything sits.
    Promise.race([document.fonts.ready, new Promise(done => setTimeout(done, 1200))]).then(() => {
      played = true;
      board.classList.remove('is-waiting');
      play();
    });
  }, {threshold: 0.35}).observe(board);
}
