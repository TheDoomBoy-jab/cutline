// Spoken-language helpers shared by the speech worker, captions and the clip merger.
// Pure functions: they run in the browser, in workers and in node tests.

// Hindi and Urdu are one spoken language (Hindustani); Whisper often scores
// Hindi speech as Urdu. Captions for both are written in Devanagari, like
// YouTube's Hindi auto-captions.
const HINDI_CODES = new Set(['hi', 'ur']);

// The choices offered in the UI. 'auto' listens first and decides.
export const SPEECH_LANGUAGES = Object.freeze([
  {code: 'auto', label: 'Detect automatically'},
  {code: 'hi', label: 'Hindi / Hinglish (देवनागरी)'},
  {code: 'en', label: 'English'},
]);

export function isHindiCode(code) {
  return HINDI_CODES.has(String(code || '').toLowerCase());
}

// scores: {code: logit}. Returns the best code, with Urdu folded into Hindi.
export function pickLanguage(scores = {}) {
  let best = null, bestScore = -Infinity;
  for (const [code, score] of Object.entries(scores)) {
    if (Number.isFinite(score) && score > bestScore) { best = code; bestScore = score; }
  }
  if (!best) return null;
  // Hindi speech regularly scores a close second to Urdu: treat a near tie as Hindi.
  if (best === 'ur' && Number.isFinite(scores.hi) && bestScore - scores.hi < 3) return 'hi';
  return isHindiCode(best) ? 'hi' : best;
}

export function hasDevanagari(text) {
  return /\p{Script=Devanagari}/u.test(String(text || ''));
}

// Visible characters (grapheme clusters), so "प्रकृति" counts as 4, not 7 code points.
export function visibleLength(text) {
  const value = String(text || '');
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    let n = 0;
    for (const _ of new Intl.Segmenter(undefined, {granularity: 'grapheme'}).segment(value)) n++;
    return n;
  }
  return value.replace(/\p{M}/gu, '').length;
}

// Whisper sometimes returns sentence punctuation (। , ?) as a word of its own.
// Glue it onto the word before so every word has letters and real timings.
export function attachPunctuation(words = []) {
  const out = [];
  for (const word of words) {
    const text = String(word?.text ?? '').trim();
    if (!text) continue;
    if (!/[\p{L}\p{N}]/u.test(text)) {
      const last = out.at(-1);
      if (last) last.text += text;
      continue;
    }
    out.push({...word, text});
  }
  return out;
}
