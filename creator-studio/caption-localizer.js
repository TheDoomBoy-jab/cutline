// Asks Lingo Bridge (https://lingo-bridge-271272218381.us-central1.run.app), an agentic
// site Cutline does not own, to adapt caption lines for another audience. The captions
// panel and the assistant's caption_localizer agent send the same request, through the
// same check, consent card and receipt. Only caption text is ever sent.
import {DeadlineClock} from './runtime/runner.js';

// The languages and styles Lingo Bridge lists in its own catalog.
export const LANGUAGES = {
  es: 'Spanish', pt: 'Portuguese', fr: 'French', de: 'German',
  en: 'English', ja: 'Japanese', ko: 'Korean', 'zh-CN': 'Chinese (Simplified)',
};
export const REGISTERS = {casual: 'Casual', business: 'Polite', idiomatic: 'Idiomatic', technical: 'Technical'};
export const MAX_LINES = 80, MAX_LINE_CHARS = 240, MAX_TOTAL_CHARS = 4000;
// Lingo Bridge normally adds notes; this fixed line gets an answer that maps back to cues.
export const REPLY_FORMAT = 'Localize every caption line for short on-screen video captions. Reply with only a JSON array of strings: one localized caption per line, same order and count, no notes.';
const KEYS = ['lines', 'register', 'reply_format', 'target_language', 'task'];

const clean = text => String(text ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();

/** The exact request for these captions, or an Error that says what to change. */
export function buildLocalizeRequest(lines, language, register = 'casual') {
  const list = (lines || []).map(clean);
  if (!list.length) throw Error('Make captions first, then adapt them.');
  if (!Object.hasOwn(LANGUAGES, language)) throw Error('Choose a language Lingo Bridge supports.');
  if (!Object.hasOwn(REGISTERS, register)) throw Error('Choose a tone Lingo Bridge supports.');
  if (list.some(line => !line)) throw Error('Fill in or remove the empty caption lines first.');
  if (list.length > MAX_LINES || list.some(l => l.length > MAX_LINE_CHARS) || list.join('').length > MAX_TOTAL_CHARS) {
    throw Error(`Lingo Bridge can adapt up to ${MAX_LINES} caption lines (${MAX_TOTAL_CHARS} characters) at a time.`);
  }
  return {task: 'localize_captions', target_language: language, register, lines: list, reply_format: REPLY_FORMAT};
}

/**
 * Accepts a request only if it is exactly what Cutline would build from the captions now
 * on the page, so an agent cannot slip in notes, history or anything else.
 */
export function validateLocalizeRequest(requestText, captionLines) {
  let request;
  try { request = JSON.parse(requestText); } catch { return null; }
  if (!request || typeof request !== 'object' || Array.isArray(request)) return null;
  if (JSON.stringify(Object.keys(request).sort()) !== JSON.stringify(KEYS)) return null;
  try {
    const expected = buildLocalizeRequest(captionLines, request.target_language, request.register);
    return KEYS.every(key => JSON.stringify(request[key]) === JSON.stringify(expected[key])) ? expected : null;
  } catch { return null; }
}

/** Reads the adapted lines from the partner's answer. Throws unless there is one per caption. */
export function parseLocalizedLines(text, count) {
  const source = String(text || '');
  for (let from = source.indexOf('['); from >= 0; from = source.indexOf('[', from + 1)) {
    for (let to = source.lastIndexOf(']'); to > from; to = source.lastIndexOf(']', to - 1)) {
      let list;
      try { list = JSON.parse(source.slice(from, to + 1)); } catch { continue; }
      if (!Array.isArray(list) || !list.every(line => typeof line === 'string')) continue;
      const lines = list.map(line => clean(line).slice(0, MAX_LINE_CHARS));
      if (lines.length === count && lines.every(Boolean)) return lines;
    }
  }
  throw Error('Lingo Bridge’s answer did not match your caption lines, so nothing was changed. Try again.');
}

let captionSource = () => [];
let connection = null;
/** The editor says where the current caption lines are. */
export function setCaptionSource(read) { captionSource = read; }
export function currentCaptionLines() { return captionSource().map(clean); }
/** site.js connects the running agent engine once its consent card is in place. */
export function connectLocalizer(engine, networkUrl) { connection = {engine, networkUrl}; }

/** What the caption_localizer agent reads: the ready-made request, never timings or footage. */
export function captionRequestForAgent({target_language: language, register} = {}) {
  try {
    const request = buildLocalizeRequest(captionSource(), language, register);
    return {ok: true, lineCount: request.lines.length, request: JSON.stringify(request)};
  } catch (error) { return {ok: false, reason: error.message}; }
}

/** Runs one approved Lingo Bridge call. Returns null when the visitor declines. */
export async function adaptCaptions(language, register, {seconds = 90} = {}) {
  const request = buildLocalizeRequest(captionSource(), language, register);
  if (!connection) throw Error('The assistant is still loading. Try again in a moment.');
  const {engine, networkUrl} = connection;
  if (typeof engine.onConsent !== 'function') throw Error('The approval card is unavailable, so nothing was sent.');
  if (!engine.top) await engine.loadTop();
  const text = JSON.stringify(request);
  const composition = {
    remoteCalls: 0, peerCalls: new Map(), maxRemoteCalls: 1, maxCallsPerPeer: 1,
    agentCalls: 0, maxAgentCalls: 8, deadline: Date.now() + seconds * 1000,
  };
  composition.clock = new DeadlineClock(composition);
  try {
    const decision = await engine.requestConsent({
      kind: 'network', peerLabel: 'Lingo Bridge', peerOrigin: new URL(networkUrl).host, requestText: text,
    }, composition);
    if (decision !== 'allow' && decision !== 'always') return null;
    // resolveRemote applies the manifest's closed allowed_peers policy before any contact.
    const session = await engine.resolveRemote(networkUrl, [], undefined, engine.top.manifest);
    const {result} = await session.invoke({user_message: {text}, sly_data: {}}, {composition});
    return {original: request.lines, adapted: parseLocalizedLines(result?.text, request.lines.length)};
  } finally { composition.clock.end(); }
}
