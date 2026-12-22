// Shared on-device word-level transcription (Whisper via transformers.js).
// This worker sends no audio anywhere; it only downloads the model files.
//
// Message in:  {id, samples: Float32Array (16 kHz mono), duration, language?: 'auto'|'hi'|'en'|code}
// Message out: {id, words: [{text,start,end}], text, provider, language} or {id, error}
//              {id, progress: 'loading-model' | 'detecting-language' | 'loading-hindi-model' | 'transcribing'}
//
// Whisper is told which language it hears. Without that, transformers.js
// assumes English and *translates* Hindi speech into English words.
// Hindi uses Whisper large-v3 turbo (base writes Hindi as broken Roman
// letters); everything else uses the small base model.
import {hasCaptionAudio} from './captions-ai.js';
import {pickLanguage, isHindiCode, attachPunctuation} from './speech-language.js';
import {wasmThreadCount, canUseWebGPU} from './speech-runtime.js';

const RATE = 16000;
const LIBRARY = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js';
const MODELS = [
  // Cross-attention alignment heads give real per-word timings.
  {name: 'onnx-community/whisper-base_timestamped', words: true, dtype: 'q8'},
  // Fallback: phrase timings spread evenly over the words.
  {name: 'Xenova/whisper-base', words: false, dtype: 'q8'},
];
// Measured on Google FLEURS Hindi (8 clips, language forced to Hindi):
// base 205% word error (Roman letters), small 87% (repeats itself), turbo 25%.
const HINDI_MODEL = {name: 'onnx-community/whisper-large-v3-turbo_timestamped', words: true, dtype: 'q4', hindi: true};

let library = null;
async function lib() {
  if (!library) {
    library = import(LIBRARY).then(mod => {
      mod.env.allowLocalModels = false;
      mod.env.backends.onnx.wasm.numThreads = wasmThreadCount({
        crossOriginIsolated: Boolean(self.crossOriginIsolated),
        hardwareConcurrency: self.navigator?.hardwareConcurrency,
      });
      return mod;
    }).catch(error => { library = null; throw error; });
  }
  return library;
}

let loaded = null;
let loadPromise = null;
async function load() {
  if (loaded) return loaded;
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    const {pipeline} = await lib();
    let lastError;
    for (const model of MODELS) {
      try {
        const run = await pipeline('automatic-speech-recognition', model.name, {device: 'wasm', dtype: model.dtype});
        loaded = {run, model};
        return loaded;
      } catch (error) { lastError = error; }
    }
    throw lastError;
  })().catch(error => { loadPromise = null; throw error; });
  return loadPromise;
}

let hindi = null;
async function loadHindi() {
  if (!hindi) {
    hindi = (async () => {
      const {pipeline} = await lib();
      // WebGPU is many times faster where the browser has it; the same q4 files work on both.
      if (await canUseWebGPU(self.navigator)) {
        try {
          return {run: await pipeline('automatic-speech-recognition', HINDI_MODEL.name, {device: 'webgpu', dtype: HINDI_MODEL.dtype}), model: HINDI_MODEL};
        } catch {}
      }
      return {run: await pipeline('automatic-speech-recognition', HINDI_MODEL.name, {device: 'wasm', dtype: HINDI_MODEL.dtype}), model: HINDI_MODEL};
    })().catch(error => { hindi = null; throw error; });
  }
  return hindi;
}

// Whisper's own language guess: one decoder step after <|startoftranscript|>,
// read the scores of the language tokens. Uses the 30 s with the most speech.
async function detectLanguage(run, samples) {
  const {Tensor} = await lib();
  const window = RATE * 30;
  let from = 0;
  if (samples.length > window) {
    let best = -1;
    for (let start = 0; start + RATE < samples.length; start += RATE * 10) {
      let energy = 0;
      const end = Math.min(samples.length, start + window);
      for (let i = start; i < end; i += 4) energy += samples[i] * samples[i];
      if (energy > best) { best = energy; from = start; }
    }
  }
  const {input_features} = await run.processor(samples.subarray(from, from + window));
  const config = run.model.generation_config;
  const start = BigInt(config.decoder_start_token_id ?? 50258);
  const output = await run.model({input_features, decoder_input_ids: new Tensor('int64', BigInt64Array.from([start]), [1, 1])});
  const size = output.logits.dims.at(-1);
  const row = output.logits.data.subarray(output.logits.data.length - size);
  const scores = {};
  for (const [token, id] of Object.entries(config.lang_to_id || {})) scores[token.replace(/[<|>]/g, '')] = row[id];
  return pickLanguage(scores);
}

// Whisper names languages in English ("hindi") or by code ("hi"); both work.
function whisperLanguage(code) {
  return isHindiCode(code) ? 'hindi' : code;
}

function spread(chunks) {
  const words = [];
  for (const chunk of chunks) {
    const [start, end] = chunk.timestamp || [];
    const parts = String(chunk.text || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length || !Number.isFinite(start) || !(end > start)) continue;
    const step = (end - start) / parts.length;
    parts.forEach((text, i) => words.push({text, start: start + i * step, end: start + (i + 1) * step}));
  }
  return words;
}

self.onmessage = async ({data}) => {
  if (data?.action === 'warmup') {
    try {
      const lang = String(data.language || 'auto').toLowerCase();
      // Skip downloading/compiling whisper-base when Hindi is already chosen.
      if (isHindiCode(lang)) await loadHindi();
      else await load();
      self.postMessage({id: data.id, warmed: true, language: lang});
    } catch {
      self.postMessage({id: data.id, warmed: false, language: String(data.language || 'auto').toLowerCase()});
    }
    return;
  }
  const {id, samples, duration, keepQuiet} = data;
  try {
    self.postMessage({id, progress: 'loading-model'});
    let language = data.language && data.language !== 'auto' ? String(data.language).toLowerCase() : null;
    let engine;
    if (!language) {
      const base = await load();
      self.postMessage({id, progress: 'detecting-language'});
      // The fallback model has no language scores we trust; it keeps English.
      language = base.model.words ? await detectLanguage(base.run, samples).catch(() => null) : null;
      engine = base;
    }
    if (isHindiCode(language)) {
      self.postMessage({id, progress: 'loading-hindi-model'});
      engine = await loadHindi().catch(error => {
        error.userMessage = 'The Hindi speech model (about 760 MB, downloaded once) could not load on this device. Close other tabs and try again, or use a desktop browser.';
        throw error;
      });
    } else if (!engine) {
      engine = await load();
    }
    const {run, model} = engine;
    self.postMessage({id, progress: 'transcribing'});
    const options = {
      return_timestamps: model.words ? 'word' : true,
      chunk_length_s: 30,
      stride_length_s: 5,
      task: 'transcribe',
    };
    if (language) options.language = whisperLanguage(language);
    const result = await run(samples, options);
    const chunks = Array.isArray(result?.chunks) ? result.chunks : [];
    const raw = model.words
      ? chunks.map(c => ({text: String(c.text || '').trim(), start: Number(c.timestamp?.[0]), end: Number(c.timestamp?.[1] ?? c.timestamp?.[0])}))
      : spread(chunks);
    const words = attachPunctuation(raw)
      .filter(w => w.text && Number.isFinite(w.start))
      .map(w => ({text: w.text, start: Math.max(0, w.start), end: Math.min(duration, Math.max(w.end, w.start + 0.05))}))
      // Whisper invents words over silence; keep only words with real sound under them.
      // Whisper also stretches short words over a pause before or after them, so a
      // word stays if either its first or its last 0.5 s has sound.
      .map(w => {
        const end = samples.length / RATE;
        const head = hasCaptionAudio(samples, Math.max(0, w.start - 0.1), Math.min(end, Math.min(w.end, w.start + 0.5) + 0.1));
        const heard = head || hasCaptionAudio(samples, Math.max(0, Math.max(w.start, w.end - 0.5) - 0.1), Math.min(end, w.end + 0.1));
        return heard ? w : {...w, quiet: true};
      })
      // Captions drop those words. The clip merger keeps them (keepQuiet): a
      // softly spoken word must never be cut just because it is quiet.
      .filter(w => keepQuiet || !w.quiet);
    self.postMessage({id, words, text: words.map(w => w.text).join(' '), provider: model.name, language: isHindiCode(language) ? 'hi' : (language || 'en')});
  } catch (error) {
    self.postMessage({id, error: error?.userMessage || 'Could not transcribe this clip on your device. Check your connection for the one-time speech model download.'});
  }
};
