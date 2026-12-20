import {hasCaptionAudio} from './captions-ai.js';
import {recognizeChars, captionLines} from './omni-captions.js';

const assets = 'https://huggingface.co/clairemcw/omnilingual-asr-300M-ctc-v2-int8/resolve/2f9e1a61183194f4902b340bc70cac619977dea7/';
const runtime = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';

async function modelFile(name) {
  const url = assets + name;
  const cache = await caches.open('cutline-omni-v2').catch(() => null);
  const hit = await cache?.match(url);
  if (hit) return hit;
  const response = await fetch(url, {signal: AbortSignal.timeout(240000)});
  if (!response.ok) throw Error('Model download failed.');
  if (cache) await cache.put(url, response.clone()).catch(() => {});
  return response;
}

async function languageHints(cues) {
  if (!cues.length) return [];
  // Estimate from contiguous script runs, keeping Hindi and English evidence separate.
  const runs = cues.map(c => c.text).join(' ').match(/(?:\p{Script=Devanagari}[\p{Script=Devanagari}\p{M} ]*|\p{Script=Latin}[\p{Script=Latin}\p{M} ]*|[^\p{Script=Latin}\p{Script=Devanagari}\s][^\p{Script=Latin}\p{Script=Devanagari}]*)/gu) || [];
  const {eld} = await import('https://cdn.jsdelivr.net/npm/eld@2.1.1/src/entries/static.small.js');
  const names = new Intl.DisplayNames(['en'], {type:'language'});
  return [...new Set(runs.filter(s => s.trim().length >= 24).map(s => eld.detect(s)).filter(result => result.isReliable()).map(result => names.of(result.language)))];
}

self.onmessage = async ({data:{samples}}) => {
  let session;
  try {
    if (!hasCaptionAudio(samples)) { self.postMessage({cues:[],chars:[],languages:[]}); return; }
    const ort = await import(runtime + 'ort.wasm.min.mjs');
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = runtime;
    const [weights, vocabulary] = await Promise.all([modelFile('model.int8.onnx'),modelFile('tokens.txt')]);
    const tokens = [];
    for (const line of (await vocabulary.text()).trimEnd().split(/\r?\n/)) {
      const split = line.lastIndexOf(' ');
      tokens[Number(line.slice(split + 1))] = line.slice(0, split);
    }
    session = await ort.InferenceSession.create(await weights.arrayBuffer(), {executionProviders:['wasm']});
    const chars = await recognizeChars(samples, async window => {
      const x = new ort.Tensor('float32', window, [1, window.length]);
      try { return (await session.run({x})).logits; } finally { x.dispose(); }
    }, tokens, hasCaptionAudio, (seconds, lines) => self.postMessage({type:'partial',seconds,lines}));
    const cues = captionLines(chars, samples.length / 16000);
    const languages = await languageHints(cues).catch(() => []);
    self.postMessage({cues,chars,languages});
  } catch (err) {
    self.postMessage({error:'Meta captions could not finish on this device. Try the smaller caption engine.', detail:String(err)});
  } finally { await session?.release(); }
};
