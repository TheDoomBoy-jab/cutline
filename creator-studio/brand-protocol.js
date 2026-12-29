// The two messages Cutline and Brand Desk exchange, and nothing else.
// Cutline sends a cut sheet: timings and caption text of the edited video.
// Brand Desk answers with notes or an approval for that exact cut.
// Both sites ship this same file (tests/brand-desk.test.mjs keeps them identical).
import {canonicalJson, sha256Hex} from './receipts.js';

export const MAX_LINES = 80, MAX_LINE_CHARS = 240, MAX_SECONDS = 600, MAX_NOTES = 12, MAX_NOTE_CHARS = 240;
export const NOTE_KINDS = ['product_by', 'first_line_by', 'max_length', 'avoid_phrase', 'other'];

const SHEET_KEYS = ['duration_seconds', 'lines', 'product_at', 'version'];
const LINE_KEYS = ['end', 'start', 'text'];
const NOTE_KEYS = ['kind', 'line', 'line_to', 'seconds', 'text'];
const REPLY_KEYS = ['cut_id', 'decision', 'notes', 'version'];
const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const hasOnly = (value, keys) => isObject(value) && Object.keys(value).every(key => keys.includes(key));
const round2 = value => Math.round(value * 100) / 100;
const clean = (text, max) => String(text ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const inside = (value, max) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;

/** Checks a cut sheet from anywhere and returns a clean copy, or throws a plain reason. */
export function readCutSheet(input) {
  if (!hasOnly(input, SHEET_KEYS) || input.version !== 1) throw Error('This is not a cut sheet Brand Desk can read.');
  const duration = input.duration_seconds;
  if (!inside(duration, MAX_SECONDS) || duration < 0.5) throw Error(`The video must be between 0.5 and ${MAX_SECONDS} seconds.`);
  if (!Array.isArray(input.lines) || input.lines.length > MAX_LINES) throw Error(`A cut sheet holds up to ${MAX_LINES} caption lines.`);
  const lines = input.lines.map((line, i) => {
    if (!hasOnly(line, LINE_KEYS) || !inside(line.start, duration) || !inside(line.end, duration + 0.05) || line.end <= line.start) {
      throw Error(`Caption line ${i + 1} has a time outside the video.`);
    }
    const text = clean(line.text, MAX_LINE_CHARS);
    if (typeof line.text !== 'string' || !text) throw Error(`Caption line ${i + 1} is empty.`);
    return {start: round2(line.start), end: round2(line.end), text};
  });
  if (input.product_at !== null && !inside(input.product_at, duration)) throw Error('The product time is outside the video.');
  return {
    version: 1,
    duration_seconds: round2(duration),
    product_at: input.product_at === null ? null : round2(input.product_at),
    lines: lines.sort((a, b) => a.start - b.start),
  };
}

/** Names one exact cut. Any change to a time or a word gives a different id. */
export const cutId = sheet => sha256Hex(canonicalJson(readCutSheet(sheet))).slice(0, 16);

/** Checks an answer and that it is about this cut, or throws a plain reason. */
export function readReply(input, sheet) {
  if (!hasOnly(input, REPLY_KEYS) || input.version !== 1 || !['changes', 'approved'].includes(input.decision)) {
    throw Error('This is not an answer from Brand Desk.');
  }
  if (input.cut_id !== cutId(sheet)) throw Error('This answer is about a different version of your edit. Send the current one to the brand.');
  if (!Array.isArray(input.notes) || input.notes.length > MAX_NOTES) throw Error('This answer has too many notes.');
  if ((input.decision === 'approved') !== (input.notes.length === 0)) throw Error('This answer both approves the cut and asks for changes.');
  const notes = input.notes.map(note => {
    if (!hasOnly(note, NOTE_KEYS) || !NOTE_KINDS.includes(note.kind)) throw Error('This answer has a note Cutline does not understand.');
    const text = typeof note.text === 'string' ? clean(note.text, MAX_NOTE_CHARS) : '';
    if (!text) throw Error('This answer has an empty note.');
    const out = {kind: note.kind, text};
    if (['product_by', 'first_line_by', 'max_length'].includes(note.kind)) {
      if (!inside(note.seconds, MAX_SECONDS)) throw Error('A note in this answer is missing its time.');
      out.seconds = round2(note.seconds);
    }
    if (note.kind === 'avoid_phrase') {
      const last = sheet.lines.length - 1;
      if (!Number.isInteger(note.line) || !Number.isInteger(note.line_to) || note.line < 0 || note.line_to < note.line || note.line_to > last) {
        throw Error('A note in this answer points to a caption that is not there.');
      }
      Object.assign(out, {line: note.line, line_to: note.line_to});
    }
    return out;
  });
  return {version: 1, cut_id: input.cut_id, decision: input.decision, notes};
}

/** Text that is safe in a link or a chat message. */
export function pack(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function unpack(text) {
  const code = String(text ?? '').trim();
  if (!code || code.length > 100000 || !/^[\w-]+$/.test(code)) throw Error('That text is incomplete. Copy all of it and try again.');
  try {
    const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(Uint8Array.from(binary, c => c.charCodeAt(0))));
  } catch { throw Error('That text is incomplete. Copy all of it and try again.'); }
}
