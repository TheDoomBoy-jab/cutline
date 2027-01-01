// Smart merge planner: turns several raw clips (each with word timings) into
// one ordered list of kept ranges, with a plain reason for every cut.
//
// It removes: repeated lines (keeps the strongest take), false starts,
// stutters, standalone fillers ("um", "uh") and dead air. "Delivery cues"
// are measurable audio signals only (pace, mid-line pauses, fillers,
// volume, trailing off). They are not a judgment of how the speaker feels.
// Pure functions, no DOM, so the planner runs in Node tests and browsers.

export const FILLERS = new Set(['um', 'umm', 'uh', 'uhh', 'uhm', 'erm', 'er', 'ah', 'ahh', 'hmm', 'mm', 'mmm',
  // Hindi hesitation sounds as Whisper writes them in Devanagari. Only sounds
  // that are never a real word: "हम" (we), "आ" (come) and "तो" (so) stay.
  'अं', 'अम', 'अम्म', 'उम', 'उम्म', 'उं', 'हम्म', 'ह्म्म', 'हम्मम', 'उह', 'अह', 'एह', 'ऍ', 'म्म']);
const SOFT_FILLERS = new Set(['like', 'basically', 'actually', 'literally', 'so', 'मतलब', 'यानी', 'वैसे']);
// A sentence ends at . ! ? or the Hindi danda (। ॥).
const SENTENCE_END = /[.!?।॥]["')\]]*$/;
// Words English speakers repeat only when they stumble; "that that" and "had had" can be right.
const NEVER_DOUBLED = new Set(['i', 'im', 'the', 'a', 'an', 'we', 'he', 'she', 'they', 'to', 'of', 'and', 'but', 'my', 'your', 'if', 'for', 'with']);

export const DEFAULTS = Object.freeze({
  phraseGap: 0.55,        // a pause longer than this ends a line
  repeatSimilarity: 0.6,  // share of words two lines must have in common to count as retakes
  minRepeatWords: 3,      // shorter lines ("okay", "so yeah") are never treated as retakes
  keepPause: 0.2,         // breathing room kept around each line
  wordPad: [0.08, 0.14],  // every kept word is protected by this much before/after
  deadAir: 0.5,           // pauses longer than this are tightened
  minSegment: 0.25,       // kept ranges shorter than this are dropped
  minCut: 0.3,            // silent gaps shorter than this are left in
});

export function naturalCompare(a, b) {
  return String(a).localeCompare(String(b), undefined, {numeric: true, sensitivity: 'base'});
}

export function normalizeWord(text) {
  // Keep combining marks: in Hindi the vowel signs carry meaning, so "है",
  // "हूँ" and "हो" must stay three different words, not all "ह".
  return String(text || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}']+/gu, '').replace(/^'+|'+$/g, '');
}

// Whisper sometimes gives only phrase-level chunks. Spread their words evenly
// so the rest of the planner can still work at word level.
export function wordsFromChunks(chunks = []) {
  const words = [];
  for (const chunk of chunks) {
    const start = Number(chunk.start ?? chunk.timestamp?.[0]);
    const end = Number(chunk.end ?? chunk.timestamp?.[1]);
    const parts = String(chunk.text || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length || !Number.isFinite(start) || !(end > start)) continue;
    const step = (end - start) / parts.length;
    parts.forEach((text, i) => words.push({text, start: start + i * step, end: start + (i + 1) * step}));
  }
  return words;
}

export function cleanWords(words = [], duration = Infinity) {
  return words
    .map(w => ({text: String(w.text ?? '').trim(), start: Number(w.start ?? w.timestamp?.[0]), end: Number(w.end ?? w.timestamp?.[1]), ...(w.quiet ? {quiet: true} : {})}))
    .filter(w => w.text && Number.isFinite(w.start) && Number.isFinite(w.end))
    .map(w => ({...w, start: Math.max(0, Math.min(w.start, duration)), end: Math.max(0, Math.min(Math.max(w.end, w.start + 0.04), duration)), norm: normalizeWord(w.text)}))
    .filter(w => w.end > w.start)
    .sort((a, b) => a.start - b.start);
}

// Whisper often stretches a word over the silence before or after it (the
// first word after a pause can "start" a second early). Pull each word's
// edges in to where there is actual sound, using the loudness envelope.
export function snapWordsToAudio(words, envelope) {
  if (!envelope?.values?.length || !(envelope.rate > 0)) return words;
  const sorted = [...envelope.values].sort((a, b) => a - b);
  const loud = sorted[Math.floor(sorted.length * 0.9)] || 0;
  // A low floor: only true silence counts, so soft consonants and quiet
  // words keep their edges.
  const floor = Math.max(0.004, loud * 0.05);
  const voiced = t => (envelope.values[Math.floor(t * envelope.rate)] ?? 0) >= floor;
  const step = 1 / envelope.rate;
  return words.map(w => {
    let start = w.start, end = w.end;
    while (start + step < end - 0.08 && !voiced(start)) start += step;
    while (end - step > start + 0.08 && !voiced(end - step)) end -= step;
    return start === w.start && end === w.end ? w : {...w, start, end};
  });
}

export function phrasesFromWords(words, {phraseGap = DEFAULTS.phraseGap} = {}) {
  const phrases = [];
  let current = [];
  const flush = () => {
    if (!current.length) return;
    phrases.push({
      start: current[0].start,
      end: current.at(-1).end,
      words: current,
      text: current.map(w => w.text).join(' '),
      tokens: current.map(w => w.norm).filter(t => t && !FILLERS.has(t)),
    });
    current = [];
  };
  for (const word of words) {
    const previous = current.at(-1);
    if (previous && (word.start - previous.end > phraseGap || SENTENCE_END.test(previous.text))) flush();
    current.push(word);
  }
  flush();
  return phrases;
}

function lcsLength(a, b) {
  const row = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = 0;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = a[i - 1] === b[j - 1] ? diagonal + 1 : Math.max(row[j], row[j - 1]);
      diagonal = above;
    }
  }
  return row[b.length];
}

// 0..1 share of words, in order, that two lines have in common.
export function lineSimilarity(a, b) {
  if (!a.length || !b.length) return 0;
  return 2 * lcsLength(a, b) / (a.length + b.length);
}

// How much of `short` appears, in order, inside `long` (1 = fully contained).
export function containment(short, long) {
  if (!short.length) return 0;
  return lcsLength(short, long) / short.length;
}

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Root-mean-square loudness for a time range, from an optional envelope
// {rate, values} (one value per 1/rate seconds).
export function loudness(envelope, start, end) {
  if (!envelope?.values?.length || !(envelope.rate > 0)) return null;
  const from = Math.max(0, Math.floor(start * envelope.rate));
  const to = Math.min(envelope.values.length, Math.max(from + 1, Math.ceil(end * envelope.rate)));
  let sum = 0, count = 0;
  for (let i = from; i < to; i++) { sum += envelope.values[i] ** 2; count++; }
  return count ? Math.sqrt(sum / count) : null;
}

// Measurable delivery cues for one line. Score is 0-100; higher = steadier.
export function deliveryCues(phrase, baseline = {}, envelope = null) {
  const words = phrase.words;
  const notes = [];
  let score = 100;
  const spoken = words.filter(w => !FILLERS.has(w.norm));
  const fillers = words.length - spoken.length;
  const soft = words.filter(w => SOFT_FILLERS.has(w.norm)).length;
  if (fillers) { score -= Math.min(30, fillers * 12); notes.push(fillers === 1 ? '1 filler word' : `${fillers} filler words`); }
  if (soft >= 3) { score -= 6; notes.push('several "like/so/basically"'); }
  let hesitation = 0;
  for (let i = 1; i < words.length; i++) {
    const gap = words[i].start - words[i - 1].end;
    if (gap > 0.35) hesitation += gap;
  }
  if (hesitation > 0.3) { score -= Math.min(25, Math.round(hesitation * 20)); notes.push(`${hesitation.toFixed(1)}s of mid-line pauses`); }
  const talking = Math.max(0.2, phrase.end - phrase.start);
  const pace = spoken.length / talking;
  if (baseline.pace && spoken.length >= 3) {
    if (pace < baseline.pace * 0.7) { score -= 12; notes.push('slower than this speaker usually talks'); }
    else if (pace > baseline.pace * 1.45) { score -= 6; notes.push('faster than this speaker usually talks'); }
  }
  const level = loudness(envelope, phrase.start, phrase.end);
  if (level !== null && baseline.level) {
    if (level < baseline.level * 0.55) { score -= 12; notes.push('quieter than the rest'); }
    const tailStart = phrase.start + talking * 0.7;
    const head = loudness(envelope, phrase.start, tailStart);
    const tail = loudness(envelope, tailStart, phrase.end);
    if (head && tail !== null && talking > 1.2 && tail < head * 0.45) { score -= 10; notes.push('trails off at the end'); }
  }
  score = Math.max(0, Math.min(100, Math.round(score)));
  const label = score >= 80 ? 'steady' : score >= 55 ? 'some hesitation' : 'hesitant';
  return {score, label, notes, pace: Number(pace.toFixed(2)), fillers};
}

// Union-find over lines that look like retakes of the same sentence.
function groupRetakes(lines, {repeatSimilarity, minRepeatWords}) {
  const parent = lines.map((_, i) => i);
  const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < lines.length; i++) {
    const a = lines[i].tokens;
    if (a.length < minRepeatWords) continue;
    for (let j = i + 1; j < lines.length; j++) {
      const b = lines[j].tokens;
      if (b.length < minRepeatWords) continue;
      // Short lines share common words by chance, so they must match more closely.
      const needed = Math.min(a.length, b.length) < 6 ? Math.max(repeatSimilarity, 0.8) : repeatSimilarity;
      const similar = lineSimilarity(a, b) >= needed;
      // A shorter take fully inside a longer one ("Hi I'm Ria" vs "Hi I'm Ria and today...").
      const inside = Math.min(a.length, b.length) >= minRepeatWords + 1 &&
        containment(a.length <= b.length ? a : b, a.length <= b.length ? b : a) >= 0.85;
      if (similar || inside) parent[find(j)] = find(i);
    }
  }
  const groups = new Map();
  lines.forEach((line, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(i);
  });
  return [...groups.values()].filter(g => g.length > 1);
}

function fmt(seconds) {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
}

export function mergeRanges(ranges, joinGap = 0.05) {
  const sorted = ranges.filter(r => r.end > r.start).sort((a, b) => a.start - b.start);
  const out = [];
  for (const range of sorted) {
    const last = out.at(-1);
    if (last && range.start <= last.end + joinGap) last.end = Math.max(last.end, range.end);
    else out.push({start: range.start, end: range.end});
  }
  return out;
}

/**
 * Plan a smart merge.
 * clips: [{id, name, duration, words?: [{text,start,end}], chunks?, envelope?: {rate, values}, silent?: [{start,end}]}]
 * Returns {clips:[{id,name,duration,keep:[{start,end}],cuts:[{start,end,kind,reason}],lines:[...]}], takes, summary}
 */
export function planSmartMerge(inputClips, options = {}) {
  const opts = {...DEFAULTS, ...options};
  const clips = [...inputClips].map((clip, index) => ({...clip, index}));
  if (!options.keepOrder) clips.sort((a, b) => naturalCompare(a.name, b.name));

  // 1. Lines per clip.
  const lines = [];
  for (const clip of clips) {
    const raw = clip.words?.length ? clip.words : wordsFromChunks(clip.chunks);
    clip.cleanWords = snapWordsToAudio(cleanWords(raw, clip.duration), clip.envelope);
    for (const phrase of phrasesFromWords(clip.cleanWords, opts)) lines.push({...phrase, clip});
  }

  // 2. Speaker baseline (median pace and loudness over every line).
  const baseline = {
    pace: median(lines.filter(l => l.tokens.length >= 3).map(l => l.tokens.length / Math.max(0.2, l.end - l.start))),
    level: median(lines.map(l => loudness(l.clip.envelope, l.start, l.end))),
  };
  lines.forEach((line, i) => { line.order = i; line.cues = deliveryCues(line, baseline, line.clip.envelope); });

  const cuts = new Map(clips.map(c => [c, []]));
  const cutLine = (line, kind, reason) => { line.cut = {kind, reason}; cuts.get(line.clip).push({start: line.start, end: line.end, kind, reason, wholeLine: true}); };

  // An editor pass (a language model reading the script like a human editor)
  // decides which whole lines go. Its decisions are already checked by
  // merge-editor.js; the rules below only run without it.
  const editor = Array.isArray(opts.editor) ? opts.editor : null;
  const takes = [];
  if (editor) {
    for (const d of editor) {
      const line = lines[d.i];
      if (!line || line.cut) continue;
      const kept = Number.isInteger(d.keep) ? lines[d.keep] : null;
      const where = kept ? (kept.clip === line.clip ? ` Kept the take at ${fmt(kept.start)}.` : ` Kept the take in ${kept.clip.name} at ${fmt(kept.start)}.`) : '';
      cutLine(line, d.kind, `${d.why}${where}`.trim());
      line.cut.by = 'editor';
      if (kept) {
        let take = takes.find(t => t.keptLine === kept);
        if (!take) takes.push(take = {keptLine: kept, text: kept.text, kept: {clip: kept.clip.id, start: kept.start, end: kept.end, score: kept.cues.score}, dropped: []});
        take.dropped.push({clip: line.clip.id, start: line.start, end: line.end, score: line.cues.score});
      }
    }
    takes.forEach(t => delete t.keptLine);
  }

  // 3. False starts: a short line that the very next line (same clip) restarts.
  for (let i = 0; !editor && i + 1 < lines.length; i++) {
    const a = lines[i], b = lines[i + 1];
    if (a.clip !== b.clip || a.cut || !a.tokens.length) continue;
    const head = b.tokens.slice(0, a.tokens.length);
    if (a.tokens.length < b.tokens.length && a.tokens.length <= 8 &&
        lineSimilarity(a.tokens, head) >= 0.75 && b.start - a.end < 3) {
      cutLine(a, 'false-start', `False start: "${a.text}" is restarted right after`);
    }
  }

  // 4. Retakes across all clips: keep the strongest take of each repeated line.
  const candidates = editor ? [] : lines.filter(l => !l.cut);
  for (const group of groupRetakes(candidates, opts)) {
    const members = group.map(i => candidates[i]);
    const longest = Math.max(...members.map(m => m.tokens.length));
    const rank = m => m.cues.score + 25 * (m.tokens.length / longest) + m.order * 0.01; // later take wins ties
    const best = members.reduce((a, b) => (rank(b) > rank(a) ? b : a));
    for (const m of members) {
      if (m === best) continue;
      const where = best.clip === m.clip ? `at ${fmt(best.start)}` : `in ${best.clip.name} at ${fmt(best.start)}`;
      const why = m.tokens.length < best.tokens.length * 0.8 ? 'it is more complete'
        : m.cues.score < best.cues.score ? `its delivery is steadier (${best.cues.score} vs ${m.cues.score})` : 'it is the later take';
      cutLine(m, 'repeat', `Repeated line. Kept the take ${where} because ${why}`);
    }
    takes.push({text: best.text, kept: {clip: best.clip.id, start: best.start, end: best.end, score: best.cues.score},
      dropped: members.filter(m => m !== best).map(m => ({clip: m.clip.id, start: m.start, end: m.end, score: m.cues.score}))});
  }

  // 5. Inside kept lines: restarts ("so today I so today I want"), stutters
  // ("I I I") and standalone fillers ("um").
  for (const line of lines) {
    if (line.cut) continue;
    const words = line.words.filter(w => !FILLERS.has(w.norm));
    for (const w of line.words) {
      if (FILLERS.has(w.norm) && w.end - w.start >= 0.12) {
        cuts.get(line.clip).push({start: w.start, end: w.end, kind: 'filler', reason: `Filler "${w.text.replace(/[^\p{L}\p{M}]/gu, '')}"`});
      }
    }
    for (let i = 0; i < words.length; i++) {
      for (let k = Math.min(6, (words.length - i) >> 1); k >= 1; k--) {
        let same = true;
        for (let j = 0; j < k && same; j++) same = Boolean(words[i + j].norm) && words[i + j].norm === words[i + k + j].norm;
        if (!same || words[i + k].start - words[i + k - 1].end > 1.2) continue;
        // One word said many times ("no no no no") is judged as a doubled word, not a restart.
        if (k > 1 && words.slice(i, i + k).every(w => w.norm === words[i].norm)) continue;
        if (k === 1 && words[i].norm.length > 6) continue;
        // People double words on purpose ("very very good", "धीरे धीरे"): it is only a
        // stutter when a hesitation separates the two, or the word is never doubled ("I I").
        if (k === 1 && !NEVER_DOUBLED.has(words[i].norm) && words[i + 1].start - words[i].end < 0.3) continue;
        const said = words.slice(i, i + k).map(w => w.text).join(' ');
        cuts.get(line.clip).push({start: words[i].start, end: words[i + k].start,
          kind: k === 1 ? 'stutter' : 'false-start', reason: k === 1 ? `Stutter: "${said} ${words[i + 1].text}"` : `Restart: "${said}" is said again right after`});
        i += k - 1;
        break;
      }
    }
  }

  // 6. Keep ranges per clip: spoken lines that survived, with a little air.
  const result = clips.map(clip => {
    const clipLines = lines.filter(l => l.clip === clip);
    const clipCuts = cuts.get(clip);
    let keep;
    if (clipLines.length) {
      keep = mergeRanges(clipLines.filter(l => !l.cut).map(l => ({
        start: Math.max(0, l.start - opts.keepPause), end: Math.min(clip.duration, l.end + opts.keepPause),
      })), opts.deadAir - 2 * opts.keepPause);
    } else if (clip.silent?.length) {
      // No speech found: fall back to removing long quiet stretches.
      const quiet = mergeRanges(clip.silent.filter(s => s.end - s.start >= 1));
      keep = invert(quiet, clip.duration);
      for (const q of quiet) clipCuts.push({start: q.start, end: q.end, kind: 'dead-air', reason: 'Quiet stretch with no speech'});
    } else {
      keep = [{start: 0, end: clip.duration}];
    }
    // Remove word-level cuts (fillers, stutters) from kept ranges.
    const inner = clipCuts.filter(c => ['filler', 'stutter', 'false-start'].includes(c.kind) && !c.wholeLine);
    // Never cut into a word that stays: every word of a kept line, outside the
    // word-level cuts, is protected with a little air either side.
    const keptWords = clipLines.filter(l => !l.cut).flatMap(l => l.words)
      .filter(w => !inner.some(c => w.start >= c.start - 1e-3 && w.end <= c.end + 1e-3 + 0.02 && w.start < c.end - 1e-3));
    const [padBefore, padAfter] = opts.wordPad;
    keep = mergeRanges([...keep, ...keptWords.map(w => ({start: Math.max(0, w.start - padBefore), end: Math.min(clip.duration, w.end + padAfter)}))]);
    keep = subtract(keep, inner);
    keep = mergeRanges([...keep, ...keptWords.map(w => ({start: w.start, end: w.end}))], 0.01)
      .filter(r => r.end - r.start >= opts.minSegment || keptWords.some(w => w.start < r.end && w.end > r.start));
    const removedWords = clipLines.filter(l => l.cut).flatMap(l => l.words);
    keep = settleEdges(keep, clip, keptWords, removedWords, inner);
    // A gap shorter than a beat that removes nothing but silence is not worth a
    // cut (it only risks a click): join those ranges back up.
    keep = keep.reduce((out, r) => {
      const last = out.at(-1);
      const hidesSomething = last && (removedWords.some(w => w.end > last.end && w.start < r.start) || inner.some(c => c.end > last.end && c.start < r.start));
      if (last && r.start - last.end < opts.minCut && !hidesSomething) last.end = r.end; else out.push({...r});
      return out;
    }, []);
    // Everything else not kept is dead air (lead-in, tail, long pauses).
    const explained = mergeRanges(clipCuts);
    for (const gap of invert(keep, clip.duration)) {
      for (const piece of subtract([gap], explained)) {
        if (piece.end - piece.start >= 0.3) clipCuts.push({start: piece.start, end: piece.end, kind: 'dead-air',
          reason: piece.start < 0.05 ? 'Lead-in before the first word' : piece.end > clip.duration - 0.05 ? 'Tail after the last word' : 'Long pause'});
      }
    }
    clipCuts.sort((a, b) => a.start - b.start);
    const round = ({wholeLine, ...r}) => ({...r, start: +r.start.toFixed(3), end: +r.end.toFixed(3)});
    return {
      id: clip.id, name: clip.name, duration: clip.duration,
      keep: keep.map(round), cuts: clipCuts.map(round),
      lines: clipLines.map(l => ({start: +l.start.toFixed(3), end: +l.end.toFixed(3), text: l.text,
        kept: !l.cut, cut: l.cut || null, delivery: l.cues, review: reviewNote(l), quiet: l.words.every(w => w.quiet) || undefined})),
    };
  });

  const total = result.reduce((s, c) => s + c.duration, 0);
  const kept = result.reduce((s, c) => s + c.keep.reduce((t, r) => t + r.end - r.start, 0), 0);
  const counts = {};
  for (const c of result.flatMap(r => r.cuts)) counts[c.kind] = (counts[c.kind] || 0) + 1;
  return {
    clips: result, takes,
    summary: {clips: result.length, sourceSeconds: +total.toFixed(2), mergedSeconds: +kept.toFixed(2),
      removedSeconds: +(total - kept).toFixed(2), counts, baseline: {pace: baseline.pace && +baseline.pace.toFixed(2)}, decidedBy: editor ? 'editor' : 'rules'},
  };
}

// Move each cut point to the quietest moment near it, inside the pause, so a
// cut lands in silence rather than on a breath or the tail of a word. A cut
// never moves into a kept word, a removed word or a word-level cut.
export function settleEdges(keep, clip, keptWords = [], cutWords = [], inner = []) {
  const env = clip.envelope;
  if (!env?.values?.length || !(env.rate > 0)) return keep;
  const words = [...keptWords, ...cutWords];
  const level = t => env.values[Math.min(env.values.length - 1, Math.max(0, Math.floor(t * env.rate)))] ?? 0;
  const quietest = (from, to) => {
    if (!(to - from > 0.02)) return null;
    let best = null, bestLevel = Infinity;
    for (let t = from; t <= to; t += 1 / env.rate) { const v = level(t); if (v < bestLevel - 1e-6) { bestLevel = v; best = t; } }
    return best;
  };
  const blocked = (t) => words.some(w => t > w.start - 0.02 && t < w.end + 0.02) || inner.some(c => t > c.start && t < c.end);
  return keep.map(r => {
    let {start, end} = r;
    if (end < clip.duration - 0.05) {
      const lastWord = keptWords.filter(w => w.end <= end + 1e-3 && w.start < end).reduce((a, w) => (!a || w.end > a.end ? w : a), null);
      const nextWord = words.filter(w => w.start >= end - 1e-3).reduce((a, w) => (!a || w.start < a.start ? w : a), null);
      const from = (lastWord ? lastWord.end : end) + 0.06;
      const to = Math.min(end + 0.25, nextWord ? nextWord.start - 0.04 : clip.duration);
      const t = quietest(from, to);
      if (t !== null && !blocked(t)) end = Math.max(from, t);
    }
    if (start > 0.05) {
      const firstWord = keptWords.filter(w => w.start >= start - 1e-3 && w.end > start).reduce((a, w) => (!a || w.start < a.start ? w : a), null);
      const prevWord = words.filter(w => w.end <= start + 1e-3).reduce((a, w) => (!a || w.end > a.end ? w : a), null);
      const to = (firstWord ? firstWord.start : start) - 0.05;
      const from = Math.max(start - 0.25, prevWord ? prevWord.end + 0.04 : 0);
      const t = quietest(from, to);
      if (t !== null && !blocked(t)) start = Math.min(to, t);
    }
    return {start, end};
  }).reduce((out, r) => { const last = out.at(-1); if (last && r.start <= last.end) last.end = Math.max(last.end, r.end); else out.push(r); return out; }, []);
}

// Whisper tends to tidy speech: a quick restart ("so today I, so today I want")
// can come back as one stretched word. Flag those lines for a listen
// instead of guessing what to cut.
export function reviewNote(line) {
  const long = line.words.find(w => w.end - w.start > 0.95 && w.norm.length <= 8);
  return long ? `“${long.text}” runs ${(long.end - long.start).toFixed(1)}s, so the speech model may have skipped a quick repeat here. Listen to this line.` : null;
}

export function invert(ranges, duration) {
  const out = [];
  let at = 0;
  for (const r of mergeRanges(ranges)) {
    if (r.start > at) out.push({start: at, end: Math.min(r.start, duration)});
    at = Math.max(at, r.end);
  }
  if (at < duration) out.push({start: at, end: duration});
  return out;
}

export function subtract(ranges, holes) {
  let out = ranges.map(r => ({...r}));
  for (const hole of holes) {
    const next = [];
    for (const r of out) {
      if (hole.end <= r.start || hole.start >= r.end) { next.push(r); continue; }
      if (hole.start > r.start) next.push({start: r.start, end: hole.start});
      if (hole.end < r.end) next.push({start: hole.end, end: r.end});
    }
    out = next;
  }
  return out;
}

// The merged timeline as an ordered list of {clipId, start, end}.
export function mergedTimeline(plan) {
  return plan.clips.flatMap(clip => clip.keep.map(r => ({clipId: clip.id, start: r.start, end: r.end})));
}

// ffmpeg arguments that render one clip's kept ranges as a normalized part
// (same size, frame rate and audio format for every part) so parts can be
// joined with the concat demuxer.
//
// Lip sync: every kept range is snapped to the output frame grid, its video is
// exactly round(duration * fps) frames and its audio is padded/trimmed to that
// same length, both measured from the range start (not from the first decoded
// frame). Parts carry PCM audio in a .mov, because AAC rounds each part up to
// whole 1024-sample frames and adds priming, which the concat demuxer turns
// into audio that drifts later with every clip. joinArgs encodes AAC once.
//
// The input is opened about a second before the first kept range, in whole
// seconds so timestamps shift exactly and the same frames are picked. Decoding
// is half of the export time, so footage cut from the start should not cost any.
// Only for MP4/MOV: in WebM and AVI, seeking moved the sound by 1-11 ms in tests.
export function partArgs({input, output, keep, width, height, fps = 30, hasAudio = true, crf = 23}) {
  const pieces = keep.map(r => ({start: Math.round(r.start * fps) / fps, end: Math.round(r.end * fps) / fps}))
    .map(r => ({...r, frames: Math.round((r.end - r.start) * fps)})).filter(r => r.frames > 0);
  if (!pieces.length) throw Error('Nothing to keep in this clip.');
  const n = pieces.length;
  const seek = /\.(mp4|mov|m4v)$/i.test(input) ? Math.max(0, Math.floor(Math.min(...pieces.map(r => r.start))) - 1) : 0;
  const v = [], a = [], labels = [];
  // Decode/scale only once per clip using split/asplit when keeping multiple ranges,
  // avoiding N redundant full-file decodes inside single-threaded FFmpeg.wasm.
  const vInputs = n > 1
    ? (v.push(`[0:v]split=${n}${pieces.map((_, i) => `[vs${i}]`).join('')}`), pieces.map((_, i) => `[vs${i}]`))
    : ['[0:v]'];
  const aInputs = hasAudio
    ? (n > 1
        ? (a.push(`[0:a]asplit=${n}${pieces.map((_, i) => `[as${i}]`).join('')}`), pieces.map((_, i) => `[as${i}]`))
        : ['[0:a]'])
    : pieces.map(() => '');

  pieces.forEach((r, i) => {
    const s = (r.start - seek).toFixed(3), e = (r.end - seek).toFixed(3), d = (r.frames / fps).toFixed(6);
    const vOut = n === 1 ? '[outv]' : `[v${i}]`;
    const aOut = n === 1 ? '[outa]' : `[a${i}]`;
    v.push(`${vInputs[i]}trim=start=${s}:end=${e},setpts=PTS-${s}/TB,scale=${width}:${height}:force_original_aspect_ratio=decrease:flags=fast_bilinear,` +
      `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${fps}:start_time=0,format=yuv420p,` +
      `tpad=stop_mode=clone:stop=${r.frames},trim=end_frame=${r.frames},setpts=PTS-STARTPTS${vOut}`);
    const fadeOut = Math.max(0, r.frames / fps - 0.02).toFixed(3);
    a.push(hasAudio
      ? `${aInputs[i]}atrim=start=${s}:end=${e},asetpts=PTS-${s}/TB,aresample=48000:async=1:first_pts=0,aformat=sample_fmts=fltp:channel_layouts=stereo,` +
        `apad=whole_dur=${d},atrim=duration=${d},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=${fadeOut}:d=0.02${aOut}`
      : `anullsrc=r=48000:cl=stereo,atrim=duration=${d},aformat=sample_fmts=fltp:channel_layouts=stereo${aOut}`);
    if (n > 1) labels.push(`[v${i}][a${i}]`);
  });
  const filter = (n === 1 ? [...v, ...a] : [...v, ...a, `${labels.join('')}concat=n=${n}:v=1:a=1[outv][outa]`]).join(';');
  return [...(seek ? ['-ss', String(seek)] : []), '-i', input, '-filter_complex', filter, '-map', '[outv]', '-map', '[outa]',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'zerolatency', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-r', String(fps),
    '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', '-f', 'mov', output];
}

// Join parts made by partArgs: copy the video, encode the audio to AAC once.
export function joinArgs({list, output}) {
  return ['-f', 'concat', '-safe', '0', '-i', list, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k',
    '-movflags', '+faststart', output];
}

export function concatList(parts) {
  return parts.map(p => `file '${String(p).replace(/'/g, "'\\''")}'`).join('\n') + '\n';
}

// Pick an output frame size: the most common orientation among clips,
// capped at shortSide (720 for fast draft export, 1080 for full quality), even numbers only.
export function outputSize(sizes = [], {shortSide = 1080} = {}) {
  const short = shortSide === 720 ? 720 : 1080;
  const long = short === 720 ? 1280 : 1920;
  const valid = sizes.filter(s => s?.width > 0 && s?.height > 0);
  if (!valid.length) return {width: short, height: long};
  const portrait = valid.filter(s => s.height >= s.width).length >= valid.length / 2;
  return portrait ? {width: short, height: long} : {width: long, height: short};
}
