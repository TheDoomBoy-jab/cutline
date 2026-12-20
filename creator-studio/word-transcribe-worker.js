// Shared on-device word-level transcription (Whisper via transformers.js).
// Audio never leaves the browser; only the model files are downloaded.
//
// Message in:  {id, samples: Float32Array (16 kHz mono), duration}
// Message out: {id, words: [{text,start,end}], text, provider} or {id, error}
//              {id, progress: 'loading-model' | 'transcribing'}
import {hasCaptionAudio} from './captions-ai.js';

const RATE = 16000;
const MODELS = [
  // Cross-attention alignment heads give real per-word timings.
  {name: 'onnx-community/whisper-base_timestamped', words: true},
  // Fallback: phrase timings spread evenly over the words.
  {name: 'Xenova/whisper-base', words: false},
];
let loaded = null;
let loadPromise = null;

async function load() {
  if (loaded) return loaded;
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    const {pipeline, env} = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
    env.allowLocalModels = false;
    env.backends.onnx.wasm.numThreads = 1;
    let lastError;
    for (const model of MODELS) {
      try {
        const run = await pipeline('automatic-speech-recognition', model.name, {device: 'wasm', dtype: 'q8'});
        loaded = {run, model};
        return loaded;
      } catch (error) { lastError = error; }
    }
    throw lastError;
  })().catch(error => { loadPromise = null; throw error; });
  return loadPromise;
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
      await load();
      self.postMessage({id: data.id, warmed: true});
    } catch {
      self.postMessage({id: data.id, warmed: false});
    }
    return;
  }
  const {id, samples, duration, keepQuiet} = data;
  try {
    self.postMessage({id, progress: 'loading-model'});
    const {run, model} = await load();
    self.postMessage({id, progress: 'transcribing'});
    const result = await run(samples, {
      return_timestamps: model.words ? 'word' : true,
      chunk_length_s: 30,
      stride_length_s: 5,
      task: 'transcribe',
    });
    const chunks = Array.isArray(result?.chunks) ? result.chunks : [];
    const raw = model.words
      ? chunks.map(c => ({text: String(c.text || '').trim(), start: Number(c.timestamp?.[0]), end: Number(c.timestamp?.[1] ?? c.timestamp?.[0])}))
      : spread(chunks);
    const words = raw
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
    self.postMessage({id, words, text: words.map(w => w.text).join(' '), provider: model.name});
  } catch {
    self.postMessage({id, error: 'Could not transcribe this clip on your device. Check your connection for the one-time speech model download.'});
  }
};
