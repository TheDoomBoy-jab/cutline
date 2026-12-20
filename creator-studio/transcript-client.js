// Browser entry points for the shared transcript (captions + smart merge).
// Audio never leaves the device: both speech models run in workers.
import {rematchWords, wordsFromCues, checkSummary} from './transcript.js';

// Decode any video/audio file to 16 kHz mono samples.
export async function decodeToMono16k(file) {
  const context = new AudioContext({sampleRate: 16000});
  try {
    const buffer = await context.decodeAudioData(await file.arrayBuffer());
    const samples = new Float32Array(buffer.length);
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < samples.length; i++) samples[i] += data[i] / buffer.numberOfChannels;
    }
    return {samples, duration: buffer.duration};
  } finally {
    await context.close().catch(() => {});
  }
}

function runWorker(url, message, {onMessage, signal} = {}) {
  const worker = new Worker(url, {type: 'module'});
  return new Promise((resolve, reject) => {
    const stop = () => { worker.terminate(); reject(Error('Stopped.')); };
    if (signal?.aborted) return stop();
    signal?.addEventListener('abort', stop, {once: true});
    worker.onerror = () => { worker.terminate(); reject(Error('The speech model could not start on this device.')); };
    worker.onmessage = ({data}) => {
      if (onMessage?.(data) === 'continue') return;
      worker.terminate();
      signal?.removeEventListener('abort', stop);
      data?.error ? reject(Error(data.error)) : resolve(data);
    };
    worker.postMessage(message);
  });
}

let nextId = 1;

/**
 * Word-level transcript.
 * engine 'whisper' (default): Whisper with word timings.
 * engine 'omni': Meta's acoustic model; words rolled up from character timings.
 * Returns {words:[{text,start,end}], language, provider, chars?}.
 */
export async function transcribeWords(samples, {engine = 'whisper', language = 'auto', duration = samples.length / 16000, onProgress = () => {}, signal} = {}) {
  if (engine === 'omni') {
    const heard = await hearChars(samples.slice(), {onProgress, signal});
    return {words: wordsFromCues(heard.cues).map(w => ({...w})), chars: heard.chars, language: heard.languages.join(', '), provider: 'meta-omnilingual-ctc'};
  }
  const id = nextId++;
  const data = await runWorker(new URL('./word-transcribe-worker.js', import.meta.url), {id, samples: samples.slice(), duration, language}, {
    signal,
    onMessage: data => {
      if (data?.id !== id) return 'continue';
      if (data.progress) { onProgress({stage: data.progress}); return 'continue'; }
      return 'done';
    },
  });
  return {words: data.words || [], language: data.language || '', provider: data.provider || 'whisper'};
}

// Second listen with Meta's acoustic-only model: character timings, no language model.
export async function hearChars(samples, {onProgress = () => {}, signal} = {}) {
  const data = await runWorker(new URL('./omni-worker.js', import.meta.url), {samples}, {
    signal,
    onMessage: data => {
      if (data?.type === 'partial') { onProgress({stage: 'listening', seconds: data.seconds}); return 'continue'; }
      return 'done';
    },
  });
  return {chars: data.chars || [], cues: data.cues || [], languages: data.languages || []};
}

/**
 * Verified transcript: Whisper words re-matched against what the acoustic model heard.
 * If the second model cannot run, words come back marked 'unchecked'.
 */
export async function transcribeVerified(samples, {duration = samples.length / 16000, language = 'auto', onProgress = () => {}, signal, check = true} = {}) {
  onProgress({stage: 'loading-model'});
  const first = await transcribeWords(samples, {duration, language, onProgress, signal});
  if (!check || !first.words.length) {
    const words = first.words.map(w => ({...w, check: 'unchecked'}));
    return {...first, words, heardOnly: [], summary: checkSummary(words), checked: false};
  }
  try {
    onProgress({stage: 'second-listen'});
    const heard = await hearChars(samples.slice(), {onProgress, signal});
    const result = rematchWords(first.words, heard.chars);
    return {...first, ...result, language: first.language || heard.languages.join(', '), heardLanguages: heard.languages, checked: true};
  } catch (error) {
    if (signal?.aborted) throw error;
    const words = first.words.map(w => ({...w, check: 'unchecked'}));
    return {...first, words, heardOnly: [], summary: checkSummary(words), checked: false, checkError: error.message};
  }
}
