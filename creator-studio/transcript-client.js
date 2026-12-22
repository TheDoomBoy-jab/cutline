// Browser entry points for the shared transcript (captions + smart merge).
// By default audio stays on the device: both speech models run in persistent workers
// so compiled WASM/WebGPU sessions stay warm across runs. Only the opt-in Groq and
// Sarvam engines (cloud-asr.js) send audio out.
import {rematchWords, wordsFromCues, checkSummary} from './transcript.js';
import {transcribeWithCloud} from './cloud-asr.js';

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

function createWorkerPool(url) {
  let worker = null;
  const pending = new Map();

  function failAll(error) {
    for (const job of pending.values()) {
      job.cleanup();
      job.reject(error);
    }
    pending.clear();
  }

  function reset(error) {
    if (worker) {
      try { worker.terminate(); } catch {}
      worker = null;
    }
    if (error) failAll(error);
  }

  function ensure() {
    if (worker) return worker;
    worker = new Worker(url, {type: 'module'});
    worker.onerror = () => reset(Error('The speech model could not start on this device.'));
    worker.onmessage = ({data}) => {
      const id = data?.id;
      const job = pending.get(id);
      if (!job) return;
      if (job.onMessage?.(data) === 'continue') return;
      pending.delete(id);
      job.cleanup();
      data?.error ? job.reject(Error(data.error)) : job.resolve(data);
    };
    return worker;
  }

  function call(message, {onMessage, signal} = {}) {
    const id = message.id;
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(Error('Stopped.'));
        return;
      }
      const onAbort = () => {
        pending.delete(id);
        // Terminate so in-flight inference stops immediately; next run creates a fresh worker.
        reset(Error('Stopped.'));
        reject(Error('Stopped.'));
      };
      const cleanup = () => signal?.removeEventListener('abort', onAbort);
      signal?.addEventListener('abort', onAbort, {once: true});
      pending.set(id, {resolve, reject, onMessage, cleanup});
      try {
        ensure().postMessage(message);
      } catch (error) {
        pending.delete(id);
        cleanup();
        reject(error);
      }
    });
  }

  function warmup(id, extra = {}) {
    try { ensure().postMessage({id, action: 'warmup', ...extra}); } catch {}
  }

  return {call, warmup};
}

let nextId = 1;
const whisperPool = createWorkerPool(new URL('./word-transcribe-worker.js', import.meta.url));
const omniPool = createWorkerPool(new URL('./omni-worker.js', import.meta.url));

/**
 * Optionally pre-warm the speech workers before the user clicks Generate.
 */
export function warmCaptionWorkers({language = 'auto', check = true} = {}) {
  whisperPool.warmup(nextId++, {language});
  if (check) omniPool.warmup(nextId++);
}

/**
 * Word-level transcript.
 * engine 'whisper' (default): Whisper with word timings.
 * engine 'omni': Meta's acoustic model; words rolled up from character timings.
 * Returns {words:[{text,start,end}], language, provider, chars?}.
 */
export async function transcribeWords(samples, {engine = 'whisper', cloudProvider = 'local', apiKey = '', language = 'auto', duration = samples.length / 16000, onProgress = () => {}, signal} = {}) {
  if (cloudProvider === 'groq' || cloudProvider === 'sarvam') {
    onProgress({stage: 'transcribing'});
    return transcribeWithCloud({provider: cloudProvider, samples, apiKey, language, duration, signal});
  }
  if (engine === 'omni') {
    const heard = await hearChars(samples.slice(), {onProgress, signal});
    return {words: wordsFromCues(heard.cues).map(w => ({...w})), chars: heard.chars, language: heard.languages.join(', '), provider: 'meta-omnilingual-ctc'};
  }
  const id = nextId++;
  const data = await whisperPool.call({id, samples: samples.slice(), duration, language}, {
    signal,
    onMessage: msg => {
      if (msg.progress) { onProgress({stage: msg.progress}); return 'continue'; }
      return 'done';
    },
  });
  return {words: data.words || [], language: data.language || '', provider: data.provider || 'whisper'};
}

// Second listen with Meta's acoustic-only model: character timings, no language model.
export async function hearChars(samples, {onProgress = () => {}, signal} = {}) {
  const id = nextId++;
  const data = await omniPool.call({id, samples}, {
    signal,
    onMessage: msg => {
      if (msg?.type === 'partial') { onProgress({stage: 'listening', seconds: msg.seconds}); return 'continue'; }
      return 'done';
    },
  });
  return {chars: data.chars || [], cues: data.cues || [], languages: data.languages || []};
}

/**
 * Verified transcript: Whisper words re-matched against what the acoustic model heard.
 * Runs Whisper and the OmniASR second listen in parallel so the second model loads
 * and runs while Whisper is working instead of waiting for Whisper to finish first.
 * If the second model cannot run, words come back marked 'unchecked'.
 */
export async function transcribeVerified(samples, {duration = samples.length / 16000, language = 'auto', cloudProvider = 'local', apiKey = '', onProgress = () => {}, signal, check = true} = {}) {
  const useCloud = cloudProvider === 'groq' || cloudProvider === 'sarvam';
  onProgress({stage: useCloud ? 'transcribing' : 'loading-model'});
  const whisperPromise = transcribeWords(samples, {duration, language, cloudProvider, apiKey, onProgress, signal});
  // When using fast cloud ASR, skip launching the heavy 313 MB local OmniASR worker.
  const runCheck = check && !useCloud;
  const heardPromise = runCheck
    ? hearChars(samples.slice(), {onProgress: () => {}, signal}).then(
        value => ({ok: true, value}),
        error => ({ok: false, error})
      )
    : null;

  const first = await whisperPromise;
  if (!runCheck || !first.words.length) {
    const words = first.words.map(w => ({...w, check: 'unchecked'}));
    return {...first, words, heardOnly: [], summary: checkSummary(words), checked: false};
  }
  onProgress({stage: 'second-listen'});
  const heardOutcome = await heardPromise;
  if (!heardOutcome.ok) {
    if (signal?.aborted) throw heardOutcome.error;
    const words = first.words.map(w => ({...w, check: 'unchecked'}));
    return {...first, words, heardOnly: [], summary: checkSummary(words), checked: false, checkError: heardOutcome.error.message};
  }
  const heard = heardOutcome.value;
  const result = rematchWords(first.words, heard.chars);
  return {...first, ...result, language: first.language || heard.languages.join(', '), heardLanguages: heard.languages, checked: true};
}
