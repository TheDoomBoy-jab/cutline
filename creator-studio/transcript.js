// Shared word-level transcript helpers (captions + smart merge).
// A word is {text, start, end}. Times are seconds in the source clip.
// Everything here is pure so it runs in the browser, in workers and in node tests.
import {visibleLength} from './speech-language.js';

export function normalizeWord(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[^\p{L}\p{M}\p{N}']+/gu, '')
    .replace(/^'+|'+$/g, '');
}

// Letters and digits only, for comparing spellings across engines.
function letters(text) {
  return normalizeWord(text).replace(/'/g, '');
}

export function editDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

// 1 = same letters, 0 = nothing in common. Spaces and punctuation are ignored.
export function spellingSimilarity(a, b) {
  const x = letters(String(a).replace(/\s+/g, '')), y = letters(String(b).replace(/\s+/g, ''));
  if (!x && !y) return 1;
  if (!x || !y) return 0;
  return 1 - editDistance(x, y) / Math.max(x.length, y.length);
}

function cleanWord(word) {
  const text = String(word?.text ?? '').trim();
  const start = Number(word?.start), end = Number(word?.end);
  if (!text || !Number.isFinite(start) || !Number.isFinite(end) || start < 0) return null;
  return {text, start: round(start), end: round(Math.max(end, start + 0.04))};
}

const round = value => Math.round(value * 1000) / 1000;

// Whisper word chunks: {text, timestamp:[start, end]}.
export function wordsFromChunks(chunks = [], duration = Infinity) {
  const out = [];
  for (const chunk of Array.isArray(chunks) ? chunks : []) {
    const [start, end] = chunk?.timestamp || [];
    const word = cleanWord({text: chunk?.text, start, end: Number.isFinite(Number(end)) ? Math.min(Number(end), duration) : duration});
    if (word && word.end > word.start && normalizeWord(word.text)) out.push(word);
  }
  return out.sort((a, b) => a.start - b.start);
}

// Phrase cues without word times: spread each phrase's span over its words by length.
export function wordsFromCues(cues = []) {
  const out = [];
  for (const cue of Array.isArray(cues) ? cues : []) {
    if (Array.isArray(cue?.words) && cue.words.length) {
      for (const w of cue.words) { const word = cleanWord(w); if (word) out.push({...w, ...word}); }
      continue;
    }
    const start = Number(cue?.start), end = Number(cue?.end);
    const parts = String(cue?.text || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length || !Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
    const total = parts.reduce((sum, p) => sum + p.length + 1, 0);
    let cursor = start;
    for (const part of parts) {
      const next = cursor + (end - start) * (part.length + 1) / total;
      out.push({text: part, start: round(cursor), end: round(next)});
      cursor = next;
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

// Roll character timings from a CTC model (one entry per emitted character,
// spaces included) up into words.
export function wordsFromChars(chars = []) {
  const out = [];
  let text = '', start = 0, end = 0, last = -Infinity;
  const flush = () => { if (normalizeWord(text)) out.push({text: text.trim(), start: round(start), end: round(end)}); text = ''; };
  for (const char of Array.isArray(chars) ? chars : []) {
    const value = String(char?.text ?? '');
    const at = Number(char?.start);
    if (!Number.isFinite(at)) continue;
    if (!value.trim() || at - last > 0.6) flush();
    if (value.trim()) {
      if (!text) start = at;
      text += value;
      end = Number.isFinite(Number(char.end)) ? Number(char.end) : at + 0.02;
    }
    last = at;
  }
  flush();
  return out;
}

const SPACE = ' ';

function heardStream(chars) {
  const stream = [];
  for (const char of chars) {
    const at = Number(char?.start);
    if (!Number.isFinite(at)) continue;
    const value = letters(char?.text);
    if (!value) {
      if (stream.length && stream.at(-1).c !== SPACE) stream.push({c: SPACE, start: at, end: at});
      continue;
    }
    for (const c of value) stream.push({c, start: at, end: Number.isFinite(Number(char.end)) ? Number(char.end) : at + 0.02});
  }
  while (stream.at(-1)?.c === SPACE) stream.pop();
  return stream;
}

// Global character alignment (edit distance with traceback). Returns, for each
// caption character, the index of the heard character it lines up with or -1.
// near(k, h) says whether caption character k and heard character h are close in time.
function alignChars(said, heard, near = () => true) {
  const n = said.length, m = heard.length;
  const width = m + 1;
  const cost = new Uint32Array((n + 1) * width);
  const move = new Uint8Array((n + 1) * width); // 0 diag, 1 up (caption only), 2 left (heard only)
  const gap = c => (c === SPACE ? 0.5 : 1);
  // Costs are doubled to keep half-cost space gaps in integers.
  for (let j = 1; j <= m; j++) { cost[j] = cost[j - 1] + gap(heard[j - 1].c) * 2; move[j] = 2; }
  for (let i = 1; i <= n; i++) {
    cost[i * width] = cost[(i - 1) * width] + gap(said[i - 1]) * 2;
    move[i * width] = 1;
    for (let j = 1; j <= m; j++) {
      // Matches far from where the caption puts the word cost extra; a substitution
      // costs less than two gaps so similar spellings line up letter by letter.
      const far = near(i - 1, j - 1) ? 0 : 2;
      const diag = cost[(i - 1) * width + j - 1] + (said[i - 1] === heard[j - 1].c ? far : 3 + far);
      const up = cost[(i - 1) * width + j] + gap(said[i - 1]) * 2;
      const left = cost[i * width + j - 1] + gap(heard[j - 1].c) * 2;
      let best = diag, how = 0;
      if (up < best) { best = up; how = 1; }
      if (left < best) { best = left; how = 2; }
      cost[i * width + j] = best;
      move[i * width + j] = how;
    }
  }
  const link = new Int32Array(n).fill(-1);
  const extra = []; // heard indexes with no caption character
  let i = n, j = m;
  while (i > 0 || j > 0) {
    const how = i === 0 ? 2 : j === 0 ? 1 : move[i * width + j];
    if (how === 0) { link[i - 1] = j - 1; i--; j--; }
    else if (how === 1) i--;
    else { extra.push(j - 1); j--; }
  }
  return {link, extra: extra.reverse()};
}

// Split the clip into windows at pauses so alignment memory stays small.
function windows(words, limitSeconds = 30) {
  const groups = [];
  let group = [];
  for (let i = 0; i < words.length; i++) {
    group.push(i);
    const next = words[i + 1];
    if (next && words[i].end - words[group[0]].start > limitSeconds) {
      groups.push({items: group, until: (words[i].end + next.start) / 2});
      group = [];
    }
  }
  if (group.length) groups.push({items: group, until: Infinity});
  return groups;
}

/**
 * Re-match caption words against what a second, acoustic-only model heard.
 * words: [{text,start,end}] (e.g. Whisper). heardChars: CTC characters
 * [{text,start,end}] with spaces as separate entries.
 * Returns {words, heardOnly, summary}. Each word gets:
 *   check: 'confirmed' | 'close' | 'disputed' | 'unheard'
 *   match: 0..1 spelling agreement, heard: what the second model wrote there.
 */
export function rematchWords(words = [], heardChars = [], {limitSeconds = 30} = {}) {
  const clean = (Array.isArray(words) ? words : []).map(w => ({...w, ...cleanWord(w)})).filter(w => w.text);
  const heardAll = heardStream([...(Array.isArray(heardChars) ? heardChars : [])].sort((a, b) => a.start - b.start));
  const out = clean.map(w => ({...w, check: 'unheard', match: 0, heard: ''}));
  const heardOnly = [];
  let from = -Infinity, cursor = 0;
  for (const group of windows(clean, limitSeconds)) {
    const heard = [];
    while (cursor < heardAll.length && heardAll[cursor].start < group.until) {
      if (heardAll[cursor].start >= from) heard.push(heardAll[cursor]);
      cursor++;
    }
    from = group.until;
    while (heard[0]?.c === SPACE) heard.shift();
    while (heard.at(-1)?.c === SPACE) heard.pop();
    let said = '';
    const owner = [];
    for (const index of group.items) {
      const value = letters(clean[index].text);
      if (!value) continue;
      if (said) { said += SPACE; owner.push(-1); }
      for (const c of value) { said += c; owner.push(index); }
    }
    const {link, extra} = alignChars(said, heard, (k, h) => {
      const word = clean[owner[k] < 0 ? owner[k + 1] ?? owner[k - 1] : owner[k]];
      return !word || (heard[h].start >= word.start - 0.6 && heard[h].start <= word.end + 0.6);
    });
    const spans = new Map();
    for (let k = 0; k < said.length; k++) {
      const index = owner[k];
      if (index < 0) continue;
      const span = spans.get(index) || {hits: 0, first: Infinity, last: -1, anyFirst: Infinity, anyLast: -1};
      const h = link[k];
      if (h >= 0) {
        span.anyFirst = Math.min(span.anyFirst, h);
        span.anyLast = Math.max(span.anyLast, h);
        if (heard[h].c === said[k]) {
          span.hits++;
          span.first = Math.min(span.first, h);
          span.last = Math.max(span.last, h);
        }
      }
      spans.set(index, span);
    }
    for (const index of group.items) {
      const span = spans.get(index);
      const word = out[index];
      const said = letters(word.text);
      if (!span || span.anyLast < 0 || !said) continue;
      // The heard span runs between matched letters; with no matches, between substitutions.
      const piece = span.last >= 0 ? heard.slice(span.first, span.last + 1) : heard.slice(span.anyFirst, span.anyLast + 1);
      const heardText = piece.map(h => h.c).join('').trim();
      const heardLetters = heardText.replace(/\s+/g, '');
      word.heard = heardText;
      word.match = round(span.hits / Math.max(said.length, heardLetters.length));
      const middle = (piece[0].start + piece.at(-1).end) / 2;
      const drift = Math.abs(middle - (word.start + word.end) / 2);
      // A match far from where the caption places the word is weaker evidence.
      const score = drift > 1.2 ? word.match * 0.5 : word.match;
      word.check = score >= 0.8 ? 'confirmed' : score >= 0.5 ? 'close' : heardLetters ? 'disputed' : 'unheard';
    }
    // Runs of heard-only letters long enough to be a word, e.g. a repeat Whisper dropped.
    // Only whole heard words count: a run must start and end at a word boundary.
    let run = [];
    const flush = () => {
      if (run.length) {
        const first = run[0], last = run.at(-1);
        const bounded = (heard[first - 1]?.c ?? SPACE) === SPACE || heard[first].c === SPACE;
        const closed = (heard[last + 1]?.c ?? SPACE) === SPACE || heard[last].c === SPACE;
        const text = run.map(h => heard[h].c).join('').trim();
        if (bounded && closed && text.replace(/\s+/g, '').length >= 2) heardOnly.push({text, start: round(heard[first].start), end: round(heard[last].end)});
      }
      run = [];
    };
    let previous = -2;
    for (const h of extra) {
      if (h !== previous + 1) flush();
      run.push(h);
      previous = h;
    }
    flush();
  }
  return {words: out, heardOnly, summary: checkSummary(out)};
}

export function checkSummary(words = []) {
  const summary = {total: 0, confirmed: 0, close: 0, disputed: 0, unheard: 0, fixed: 0, edited: 0, unchecked: 0};
  for (const word of words) {
    summary.total++;
    const key = word?.check in summary ? word.check : 'unchecked';
    summary[key]++;
  }
  summary.needsListen = summary.close + summary.disputed + summary.unheard + summary.unchecked;
  return summary;
}

// Plain-language line for the UI. Never claims everything is correct.
export function describeCheck(summary) {
  if (!summary?.total) return 'No words to check yet.';
  const agreed = summary.confirmed + summary.fixed;
  const parts = [`Both speech models agree on ${agreed} of ${summary.total} words.`];
  if (summary.fixed) parts.push(`${summary.fixed} of those were corrected to match the audio.`);
  if (summary.needsListen) parts.push(`${summary.needsListen} ${summary.needsListen === 1 ? 'word needs' : 'words need'} a listen (highlighted).`);
  if (summary.edited) parts.push(`${summary.edited} edited by you.`);
  parts.push('Agreement makes a mistake less likely, not impossible.');
  return parts.join(' ');
}

// Sentence ends, including the Hindi danda (। ॥).
const SENTENCE_END = /[.!?…।॥]["')\]]*$/;

// Group words into short caption cues that each carry their words.
export function wordsToCues(words = [], {maxWords = 5, maxChars = 30, maxGap = 0.6, maxSeconds = 3.2} = {}) {
  const cues = [];
  let current = [];
  const flush = () => {
    if (!current.length) return;
    cues.push({start: current[0].start, end: current.at(-1).end, text: current.map(w => w.text).join(' '), words: current});
    current = [];
  };
  for (const word of words) {
    const last = current.at(-1);
    if (last) {
      // Visible letters, so Hindi vowel signs and conjuncts don't count double.
      const chars = current.reduce((n, w) => n + visibleLength(w.text) + 1, 0) + visibleLength(word.text);
      if (current.length >= maxWords || chars > maxChars || word.start - last.end > maxGap
        || word.end - current[0].start > maxSeconds || SENTENCE_END.test(last.text)) flush();
    }
    current.push({...word});
  }
  flush();
  for (let i = 1; i < cues.length; i++) if (cues[i - 1].end > cues[i].start) cues[i - 1].end = cues[i].start;
  return cues.filter(cue => cue.end > cue.start);
}

// After a person edits a caption line, keep word timings where the words line up
// and spread the rest evenly. Edited words are marked as the person's.
export function retimeCueWords(cue, text = cue?.text) {
  const parts = String(text || '').trim().split(/\s+/).filter(Boolean);
  const start = Number(cue?.start), end = Number(cue?.end);
  if (!parts.length || !Number.isFinite(start) || !Number.isFinite(end) || end <= start) return [];
  const old = Array.isArray(cue?.words) ? cue.words : [];
  if (old.length === parts.length && old.every(w => Number.isFinite(w.start) && w.start >= start - 0.01 && w.end <= end + 0.01)) {
    return parts.map((part, i) => part === old[i].text ? {...old[i]} : {...old[i], text: part, check: 'edited'});
  }
  const step = (end - start) / parts.length;
  return parts.map((part, i) => {
    const same = old.find(w => w.text === part);
    return {text: part, start: round(start + i * step), end: round(start + (i + 1) * step), check: same?.check || 'edited'};
  });
}
