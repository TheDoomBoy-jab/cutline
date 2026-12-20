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

  const wav = buildWavFile(samples, 16000);
  const form = new FormData();
  form.append('file', wav, 'audio.wav');

  if (provider === 'groq') {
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
    form.append('model', 'saarika:v2.5');
    form.append('with_timestamps', 'true');
    const langCode = isHindiCode(language) ? 'hi-IN' : (language === 'en' ? 'en-IN' : 'unknown');
    form.append('language_code', langCode);
    const res = await fetchImpl(SARVAM_ENDPOINT, {
      method: 'POST',
      headers: {'api-subscription-key': key},
      body: form,
      signal,
    });
    if (!res.ok) throw Error(`Sarvam transcription failed (HTTP ${res.status}). Check your API key and quota.`);
    return parseSarvamResponse(await res.json(), duration);
  }

  throw Error(`Unsupported cloud transcription provider: ${provider}`);
}
