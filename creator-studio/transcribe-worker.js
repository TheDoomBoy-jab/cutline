import {hasCaptionAudio} from './captions-ai.js';
const HALLUCINATION_RE = /^(the|a|an|you|thank you|thanks for watching|thank you for watching|bye|subtitles by|amara\.org|mbc|pandemic|\.+|\s)+$/i;

function computeRms(samples, startIdx, endIdx) {
  let sum = 0;
  const len = Math.max(1, endIdx - startIdx);
  for (let i = startIdx; i < endIdx; i++) {
    const v = samples[i] || 0;
    sum += v * v;
  }
  return Math.sqrt(sum / len);
}

function isLikelyHallucination(text, chunkRms) {
  const trimmed = (text || '').trim();
  if (!trimmed || trimmed.length < 2) return true;
  if (chunkRms < 0.008) return true;
  if (HALLUCINATION_RE.test(trimmed)) return true;
  const words = trimmed.toLowerCase().split(/\s+/);
  if (words.length >= 3 && new Set(words).size === 1) return true;
  return false;
}

self.onmessage = async ({data}) => {
  try {
    const {pipeline, env} = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
    env.allowLocalModels = false;
    env.backends.onnx.wasm.numThreads = 1;
    // Multilingual Whisper Base supports 99+ languages (Hindi, Hinglish, English, etc.) without forcing English
    const transcribe = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base', {device: 'wasm', dtype: 'q8'});
    const result = await transcribe(data.samples, {
      return_timestamps: true,
      chunk_length_s: 20,
      stride_length_s: 4,
      task: 'transcribe',
    });
    const sampleRate = 16000;
    const chunks = Array.isArray(result?.chunks) ? result.chunks : [];
    const cues = chunks.map(chunk => {
      const start = Math.max(0, Number(chunk.timestamp?.[0] ?? 0));
      const end = Math.min(data.duration, Number(chunk.timestamp?.[1] ?? data.duration));
      const rms = computeRms(data.samples, Math.floor(start * sampleRate), Math.min(data.samples.length, Math.ceil(end * sampleRate)));
      return {start, end, text: (chunk.text || '').trim(), rms};
    }).filter(c => c.end > c.start && !isLikelyHallucination(c.text, c.rms) && hasCaptionAudio(data.samples,c.start,c.end))
      .map(({start, end, text}) => ({start, end, text}));
    self.postMessage({cues, provider: 'whisper-base-multilingual'});
  } catch {
    self.postMessage({error: 'Could not generate captions. Check your connection for the multilingual speech model download, or add captions by hand.'});
  }
};
