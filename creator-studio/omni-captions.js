// OmniASR CTC v2 consumes normalized 16 kHz mono and emits a character every 20 ms.
const RATE = 16000;
export function normalizeWindow(samples) {
  let sum = 0, squares = 0;
  for (const value of samples) { sum += value; squares += value * value; }
  const mean = sum / samples.length;
  const scale = Math.sqrt(Math.max(0, squares / samples.length - mean * mean) + 1e-7);
  return Float32Array.from(samples, value => (value - mean) / scale);
}

export function frameTokens(output, tokens, offset, from, to) {
  const [, frames, size] = output.dims;
  if (size !== tokens.length) throw Error('Caption vocabulary does not match this model.');
  const result = [];
  let previous = -1;
  for (let frame = 0; frame < frames; frame++) {
    const start = offset + frame * .02;
    if (start >= to) break;
    const row = frame * size;
    let best = 0;
    for (let i = 1; i < size; i++) {
      if (output.data[row + i] > output.data[row + best]) best = i;
    }
    if (start >= from && best !== previous && best >= 4) {
      result.push({text: tokens[best], start, end: Math.min(to, start + .02)});
    }
    previous = best;
  }
  return result;
}

export function captionLines(chars, duration) {
  const cues = [];
  let line = '', start = 0, last = 0;
  function finish() {
    if (line.trim()) cues.push({start, end: Math.min(duration, last + .22), text: line.trim()});
    line = '';
  }
  for (const char of chars) {
    if (line && (char.start - last > .65 ||
        (char.text === ' ' && (line.trim().split(/\s+/u).length >= 5 || char.start - start > 3)) ||
        (line.length >= 24 && !line.includes(' ') && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(char.text)))) finish();
    if (!line && !char.text.trim()) continue;
    if (!line) {
      start = char.start;
      if (cues.length) cues.at(-1).end = Math.min(cues.at(-1).end, start);
    }
    line += char.text;
    last = char.end;
  }
  finish();
  return cues;
}

export async function recognizeWindows(samples, infer, tokens, audible, progress) {
  return captionLines(await recognizeChars(samples, infer, tokens, audible, progress), samples.length / RATE);
}

// Character timings (spaces included) for re-matching caption words against the audio.
export async function recognizeChars(samples, infer, tokens, audible, progress = () => {}) {
  const chars = [];
  // Each frame belongs to one 8-second block. Adjacent audio supplies acoustic context.
  for (let first = 0; first < samples.length; first += RATE * 8) {
    const end = Math.min(first + RATE * 8, samples.length);
    const from = first / RATE, to = end / RATE;
    const firstChar = chars.length;
    if (audible(samples, from, to)) {
      const offset = Math.max(0, first - RATE);
      const slice = samples.subarray(offset, Math.min(samples.length, end + RATE));
      const output = await infer(normalizeWindow(slice));
      try { chars.push(...frameTokens(output, tokens, offset / RATE, from, to)); }
      finally { output.dispose?.(); }
    }
    progress(to, captionLines(chars.slice(firstChar), to));
  }
  return chars;
}
