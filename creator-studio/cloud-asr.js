// Optional, opt-in BYOK fast speech-to-text providers.
// On-device transcription remains the default; keys and audio go directly from
// the visitor's browser to the provider they pick, never to Cutline servers.
import {encodeWavPcm16} from './wav-utils.js';
import {attachPunctuation, isHindiCode} from './speech-language.js';

export const ASR_PROVIDERS = Object.freeze([
  {id: 'local', label: 'On-device (private, default)', keyLabel: '', placeholder: ''},
  {id: 'groq', label: 'Groq Whisper turbo (BYOK · fastest)', keyLabel: 'Groq API key', placeholder: 'gsk_…'},
  {id: 'sarvam', label: 'Sarvam AI (BYOK · Hindi / Hinglish)', keyLabel: 'Sarvam API key', placeholder: 'Enter Sarvam subscription key'},
]);

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/audio/transcriptions';
const SARVAM_ENDPOINT = 'https://api.sarvam.ai/speech-to-text';

function spreadText(text, start, end) {
  const parts = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length || !(end > start)) return [];
  const step = (end - start) / parts.length;
  return parts.map((w, i) => ({
    text: w,
    start: +(start + i * step).toFixed(3),
    end: +(start + (i + 1) * step).toFixed(3),
  }));
}

function clampWords(words, duration) {
  const limit = Number.isFinite(duration) && duration > 0 ? duration : Infinity;
  return attachPunctuation(words)
    .filter(w => w.text && Number.isFinite(w.start))
    .map(w => {
      const start = Math.max(0, Math.min(limit, Number(w.start)));
      const rawEnd = Number.isFinite(w.end) ? Number(w.end) : start + 0.05;
      const end = Math.min(limit, Math.max(start + 0.05, rawEnd));
      return {text: w.text, start: +start.toFixed(3), end: +end.toFixed(3)};
    });
}

export function parseGroqResponse(data, duration = 0) {
  const rawWords = Array.isArray(data?.words) && data.words.length
    ? data.words.map(w => ({text: String(w.word ?? w.text ?? '').trim(), start: Number(w.start), end: Number(w.end)}))
    : Array.isArray(data?.segments) && data.segments.length
      ? data.segments.flatMap(s => spreadText(s.text, Number(s.start) || 0, Number(s.end) || duration))
      : spreadText(data?.text, 0, duration);
  const words = clampWords(rawWords, duration || Number(data?.duration) || 0);
  const lang = String(data?.language || '').toLowerCase();
  const language = isHindiCode(lang) || lang === 'hindi' ? 'hi' : (lang === 'english' ? 'en' : lang);
  return {words, text: words.map(w => w.text).join(' '), language, provider: 'groq-whisper-large-v3-turbo'};
}

export function parseSarvamResponse(data, duration = 0) {
  const ts = data?.timestamps;
  let rawWords = [];
  if (Array.isArray(ts?.words) && Array.isArray(ts?.start_time_seconds) && Array.isArray(ts?.end_time_seconds)) {
    rawWords = ts.words.map((text, i) => ({
      text: String(text || '').trim(),
      start: Number(ts.start_time_seconds[i]),
      end: Number(ts.end_time_seconds[i]),
    }));
  } else {
    rawWords = spreadText(data?.transcript || data?.text, 0, duration);
  }
  const words = clampWords(rawWords, duration);
  const code = String(data?.language_code || '').toLowerCase();
  const language = code.startsWith('hi') ? 'hi' : (code.startsWith('en') ? 'en' : '');
  return {words, text: words.map(w => w.text).join(' '), language, provider: 'sarvam-saarika-v2.5'};
}

function buildWavFile(samples, sampleRate = 16000) {
  const bytes = encodeWavPcm16([samples], sampleRate);
  return new Blob([bytes], {type: 'audio/wav'});
}

// Sarvam's synchronous speech-to-text accepts at most 30 s per request.
export const SARVAM_MAX_SECONDS = 30;
const SARVAM_TARGET_SECONDS = 28;
const SARVAM_SEARCH_SECONDS = 4;

// Split mono 16 kHz samples into pieces under Sarvam's limit, cutting at the
// quietest 20 ms frame in the last few seconds of each piece so words stay whole.
export function splitForSarvam(samples, sampleRate = 16000, {
  target = SARVAM_TARGET_SECONDS,
  search = SARVAM_SEARCH_SECONDS,
} = {}) {
  const total = samples?.length || 0;
  const pieces = [];
  const maxLen = Math.floor(target * sampleRate);
  const frame = Math.max(1, Math.floor(sampleRate * 0.02));
  let start = 0;
  while (start < total) {
    if (total - start <= maxLen) { pieces.push({start, end: total}); break; }
    const hardEnd = start + maxLen;
    const from = Math.max(start + frame, hardEnd - Math.floor(search * sampleRate));
    let best = hardEnd;
    let bestEnergy = Infinity;
    for (let f = from; f + frame <= hardEnd; f += frame) {
      let energy = 0;
      for (let i = f; i < f + frame; i++) energy += samples[i] * samples[i];
      if (energy < bestEnergy) { bestEnergy = energy; best = f + Math.floor(frame / 2); }
    }
    pieces.push({start, end: best});
    start = best;
  }
  return pieces;
}

export async function transcribeWithCloud({
  provider,
  samples,
  apiKey,
  language = 'auto',
  duration = samples.length / 16000,
  signal,
  fetchImpl = globalThis.fetch,
}) {
  const key = String(apiKey || '').trim();
  if (!key) throw Error('Enter your API key to use the optional fast cloud transcription.');
  if (!samples?.length) return {words: [], text: '', language: '', provider};

  if (provider === 'groq') {
    const form = new FormData();
    form.append('file', buildWavFile(samples, 16000), 'audio.wav');
    form.append('model', 'whisper-large-v3-turbo');
    form.append('response_format', 'verbose_json');
    form.append('timestamp_granularities[]', 'word');
    if (language && language !== 'auto') form.append('language', isHindiCode(language) ? 'hi' : language);
    const res = await fetchImpl(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {Authorization: `Bearer ${key}`},
      body: form,
      signal,
    });
    if (!res.ok) throw Error(`Groq transcription failed (HTTP ${res.status}). Check your API key and quota.`);
    return parseGroqResponse(await res.json(), duration);
  }

  if (provider === 'sarvam') {
    const langCode = isHindiCode(language) ? 'hi-IN' : (language === 'en' ? 'en-IN' : 'unknown');
    const pieces = splitForSarvam(samples, 16000);
    const words = [];
    let heardLanguage = '';
    // Sarvam's REST endpoint rejects audio over 30 s, so send each piece on its own
    // (in order, so a quota error stops early) and shift its timings back into place.
    for (const piece of pieces) {
      const pieceSamples = samples.subarray
        ? samples.subarray(piece.start, piece.end)
        : samples.slice(piece.start, piece.end);
      const offset = piece.start / 16000;
      const pieceDuration = pieceSamples.length / 16000;
      const pieceForm = new FormData();
      pieceForm.append('file', buildWavFile(pieceSamples, 16000), 'audio.wav');
      pieceForm.append('model', 'saarika:v2.5');
      pieceForm.append('with_timestamps', 'true');
      pieceForm.append('language_code', langCode);
      const res = await fetchImpl(SARVAM_ENDPOINT, {
        method: 'POST',
        headers: {'api-subscription-key': key},
        body: pieceForm,
        signal,
      });
      if (!res.ok) throw Error(`Sarvam transcription failed (HTTP ${res.status}). Check your API key and quota.`);
      const part = parseSarvamResponse(await res.json(), pieceDuration);
      if (!heardLanguage && part.language) heardLanguage = part.language;
      for (const w of part.words) {
        words.push({text: w.text, start: +(w.start + offset).toFixed(3), end: +(w.end + offset).toFixed(3)});
      }
    }
    const limit = Number.isFinite(duration) && duration > 0 ? duration : Infinity;
    const clamped = words.map(w => ({...w, start: Math.min(w.start, limit), end: Math.min(w.end, limit)}));
    return {words: clamped, text: clamped.map(w => w.text).join(' '), language: heardLanguage, provider: 'sarvam-saarika-v2.5'};
  }

  throw Error(`Unsupported cloud transcription provider: ${provider}`);
}
