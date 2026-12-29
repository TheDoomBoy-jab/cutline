// What this brand keeps to itself: its Reel numbers and its rules. Saved only in
// this browser. checkCut() runs here, on Brand Desk's own site, so a creator's
// studio gets the notes the brand approves and never the numbers or the rule list.
import {MAX_NOTES, MAX_NOTE_CHARS} from './brand-protocol.js';

const KEY = 'brand-desk-v1', LOG_KEY = 'brand-desk-log-v1';
export const MAX_REELS = 24, MAX_PHRASES = 30;
/** A checkpoint still counts as "most of the audience you will get" at one viewer in three. */
export const ENOUGH_VIEWERS = 100 / 3;

// Real Reel numbers from one brand, which is not named. Read by eye from Instagram's
// retention charts, so approximate. The rules below them are made-up samples.
export const SAMPLE = {
  sample: true,
  reels: [
    {name: 'Reel A', at3: 43, at10: 24, end: 5},
    {name: 'Reel B', at3: 43, at10: 19, end: 3},
    {name: 'Reel C', at3: 42, at10: 18, end: 4},
    {name: 'Reel D', at3: 39, at10: 19, end: 5},
    {name: 'Reel E', at3: 39, at10: 18, end: 5},
    {name: 'Reel F', at3: 30, at10: 10, end: 3},
  ],
  rules: {
    product_by: {on: true, seconds: 3},
    first_line_by: {on: true, seconds: 1},
    max_length: {on: true, seconds: 60},
    avoid: ['guaranteed results', 'best in the world', 'risk free'],
  },
};

const number = (value, min, max, fallback) => {
  const n = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 10) / 10)) : fallback;
};
const text = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export function cleanDesk(input) {
  const rules = input?.rules || {};
  const timed = (rule, sample, max) => ({on: Boolean(rule?.on), seconds: number(rule?.seconds, 0.5, max, sample.seconds)});
  return {
    sample: input?.sample === true,
    reels: (Array.isArray(input?.reels) ? input.reels : []).slice(0, MAX_REELS).map((reel, i) => ({
      name: text(reel?.name, 40) || `Reel ${i + 1}`,
      at3: number(reel?.at3, 0, 100, 0), at10: number(reel?.at10, 0, 100, 0), end: number(reel?.end, 0, 100, 0),
    })),
    rules: {
      product_by: timed(rules.product_by, SAMPLE.rules.product_by, 600),
      first_line_by: timed(rules.first_line_by, SAMPLE.rules.first_line_by, 600),
      max_length: timed(rules.max_length, SAMPLE.rules.max_length, 600),
      avoid: [...new Set((Array.isArray(rules.avoid) ? rules.avoid : []).map(p => text(p, 60).toLowerCase()).filter(p => words(p).length))].slice(0, MAX_PHRASES),
    },
  };
}

export function loadDesk(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(KEY));
    if (saved) return cleanDesk(saved);
  } catch {}
  return cleanDesk(SAMPLE);
}
/** Returns false when this browser refuses to keep it. */
export function saveDesk(desk, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(cleanDesk(desk))); return true; } catch { return false; }
}
export function resetDesk(storage = globalThis.localStorage) { try { storage.removeItem(KEY); } catch {} return loadDesk(storage); }

export function loadLog(storage = globalThis.localStorage) {
  try { const log = JSON.parse(storage.getItem(LOG_KEY)); return Array.isArray(log) ? log.slice(0, 20) : []; } catch { return []; }
}
export function logAnswer(caller, reply, storage = globalThis.localStorage) {
  const entry = {at: new Date().toISOString(), caller, cut_id: reply.cut_id, decision: reply.decision, notes: reply.notes.length};
  try { storage.setItem(LOG_KEY, JSON.stringify([entry, ...loadLog(storage)].slice(0, 20))); } catch {}
}

/** Average share still watching at each checkpoint, or null with no Reels. */
export function averages(reels) {
  if (!reels.length) return null;
  const mean = key => Math.round(reels.reduce((sum, reel) => sum + reel[key], 0) / reels.length);
  return {at3: mean('at3'), at10: mean('at10'), end: mean('end')};
}

/** The latest checkpoint a third of viewers still reach. Null when even 3 s is too late to say. */
export function suggestedDeadline(reels) {
  const average = averages(reels);
  if (!average) return null;
  if (average.at10 >= ENOUGH_VIEWERS) return 10;
  return average.at3 >= ENOUGH_VIEWERS ? 3 : null;
}

export const words = value => String(value).toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}%]+/gu) || [];
export const seconds = value => `${Number(value.toFixed(1))} s`;

/** Every place a phrase is said, even when captions split it over two lines. */
export function findPhrase(lines, phrase) {
  const wanted = words(phrase);
  const said = lines.flatMap((line, index) => words(line.text).map(word => ({word, index})));
  const hits = [];
  for (let i = 0; wanted.length && i + wanted.length <= said.length; i++) {
    if (wanted.every((word, k) => said[i + k].word === word)) hits.push({line: said[i].index, line_to: said[i + wanted.length - 1].index});
  }
  return hits;
}

const SLACK = 0.05;

/** Holds a cut against the brand's rules. Plain code, so the same cut always gets the same result. */
export function checkCut(sheet, rules) {
  const checks = [];
  const add = (label, note) => checks.push({label, ok: !note, note: note || null});
  if (rules.product_by.on) {
    const limit = rules.product_by.seconds, at = sheet.product_at;
    add(`Product on screen by ${seconds(limit)}`, at === null
      ? {kind: 'product_by', seconds: limit, text: `Show the product by ${seconds(limit)}. This cut does not say when it first appears.`}
      : at > limit + SLACK && {kind: 'product_by', seconds: limit, text: `Show the product by ${seconds(limit)}. It first appears at ${seconds(at)}.`});
  }
  if (rules.first_line_by.on && sheet.lines.length) {
    const limit = rules.first_line_by.seconds, at = sheet.lines[0].start;
    add(`First words by ${seconds(limit)}`, at > limit + SLACK
      && {kind: 'first_line_by', seconds: limit, text: `Start talking by ${seconds(limit)}. The first line is at ${seconds(at)}.`});
  }
  if (rules.max_length.on) {
    const limit = rules.max_length.seconds;
    add(`No longer than ${seconds(limit)}`, sheet.duration_seconds > limit + SLACK
      && {kind: 'max_length', seconds: limit, text: `Keep it to ${seconds(limit)}. This cut runs ${seconds(sheet.duration_seconds)}.`});
  }
  if (sheet.lines.length) for (const phrase of rules.avoid) {
    const hits = findPhrase(sheet.lines, phrase);
    if (!hits.length) add(`Never says “${phrase}”`);
    for (const hit of hits) add(`Never says “${phrase}”`, {kind: 'avoid_phrase', ...hit, text: `Please don't say “${phrase}”. It is at ${seconds(sheet.lines[hit.line].start)}.`});
  }
  const failed = checks.filter(check => check.note);
  // The answer holds a limited number of notes; the rest show up on the next round.
  return {checks, notes: failed.slice(0, MAX_NOTES - 1).map(check => ({...check.note, text: check.note.text.slice(0, MAX_NOTE_CHARS)}))};
}
