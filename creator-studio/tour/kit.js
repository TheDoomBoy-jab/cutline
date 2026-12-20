// Tiny animation kit for the studio tour.
// Borrowed from the paper-collage and exploded-view skills in
// github.com/artemnovitckii/claude-animation-skills (vox, breakdown), rewritten
// for a live page instead of an mp4 render:
//   - draw(t) gives the same picture for the same t (no Math.random, no frame
//     counters), so a scene can be replayed or frozen on its last frame;
//   - paper moves "on twos": 12 poses a second, with a tiny hand-made shift
//     that changes on every step, like a cut-out pushed around by hand;
//   - labels slap on with a hand-written overshoot (POP).
export const STEP = 12;

let still = false;
// Reduced motion: every scene is drawn at its final pose with no wobble.
export function setStill(value) { still = Boolean(value); }
export function isStill() { return still; }

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export function smooth(a, b, t) {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
}
export const onTwos = t => Math.floor(t * STEP) / STEP;

// Seeded 0..1 noise, same answer for the same n.
export function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
// The small shift a hand leaves: new on every step, zero when still.
export function jitter(id, t, amount = 1, rate = 6) {
  if (still) return 0;
  return (hash(id * 97.3 + Math.floor(t * rate)) - 0.5) * 2 * amount;
}

// A hinge or sticker that snaps on: one value per step from t0.
export const POP = [0, 0.62, 1.18, 0.94, 1.04, 1];
export function poses(list, t, t0) {
  if (t < t0) return list[0];
  return list[Math.min(list.length - 1, Math.floor((t - t0) * STEP))];
}
export const pop = (t, t0) => poses(POP, t, t0);

// Piecewise-linear keys: [[t, v], ...]
export function keys(pairs, t) {
  if (t <= pairs[0][0]) return pairs[0][1];
  for (let i = 1; i < pairs.length; i++) {
    const [t1, v1] = pairs[i];
    if (t <= t1) {
      const [t0, v0] = pairs[i - 1];
      return lerp(v0, v1, smooth(t0, t1, t));
    }
  }
  return pairs[pairs.length - 1][1];
}

export const countUp = (t, t0, dur, to) => Math.round(to * smooth(t0, t0 + dur, onTwos(t)));
