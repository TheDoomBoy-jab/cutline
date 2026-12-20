import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {wasmThreadCount, canUseWebGPU} from '../creator-studio/speech-runtime.js';
import {ASR_PROVIDERS, parseGroqResponse, parseSarvamResponse, transcribeWithCloud} from '../creator-studio/cloud-asr.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('wasmThreadCount stays single-threaded without crossOriginIsolated and caps at 4 when isolated', () => {
  assert.equal(wasmThreadCount({crossOriginIsolated: false, hardwareConcurrency: 12}), 1);
  assert.equal(wasmThreadCount({crossOriginIsolated: true, hardwareConcurrency: 1}), 1);
  assert.equal(wasmThreadCount({crossOriginIsolated: true, hardwareConcurrency: 2}), 2);
  assert.equal(wasmThreadCount({crossOriginIsolated: true, hardwareConcurrency: 16}), 4);
  assert.equal(wasmThreadCount({crossOriginIsolated: true, hardwareConcurrency: 8, maxThreads: 6}), 6);
});

test('canUseWebGPU rejects missing, crashing, and software fallback adapters', async () => {
  assert.equal(await canUseWebGPU({}), false);
  assert.equal(await canUseWebGPU({gpu: {requestAdapter: async () => null}}), false);
  assert.equal(await canUseWebGPU({gpu: {requestAdapter: async () => ({isFallbackAdapter: true})}}), false);
  assert.equal(await canUseWebGPU({gpu: {requestAdapter: async () => ({info: {isFallbackAdapter: true}})}}), false);
  assert.equal(await canUseWebGPU({gpu: {requestAdapter: async () => { throw Error('denied'); }}}), false);
  assert.equal(await canUseWebGPU({gpu: {requestAdapter: async () => ({isFallbackAdapter: false})}}), true);
});

test('vercel.json enables COOP/COEP credentialless only on /merge.html', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'creator-studio/vercel.json'), 'utf8'));
  const isolatedRules = vercel.headers.filter(rule =>
    rule.headers.some(h => h.key.toLowerCase() === 'cross-origin-embedder-policy' || h.key.toLowerCase() === 'cross-origin-opener-policy')
  );
  assert.equal(isolatedRules.length, 1);
  assert.equal(isolatedRules[0].source, '/merge.html');
  assert.ok(isolatedRules[0].headers.some(h => h.key === 'Cross-Origin-Opener-Policy' && h.value === 'same-origin'));
  assert.ok(isolatedRules[0].headers.some(h => h.key === 'Cross-Origin-Embedder-Policy' && h.value === 'credentialless'));
});

test('ASR_PROVIDERS defaults to private on-device transcription', () => {
  assert.equal(ASR_PROVIDERS[0].id, 'local');
  assert.deepEqual(ASR_PROVIDERS.map(p => p.id), ['local', 'groq', 'sarvam']);
});

test('parseGroqResponse normalizes word timestamps, Hindi language, and segment fallback', () => {
  const res = parseGroqResponse({
    language: 'hindi',
    duration: 5,
    words: [
      {word: 'नमस्ते', start: 0.1, end: 0.6},
      {word: '।', start: 0.6, end: 0.65},
      {word: 'दोस्तों', start: 0.8, end: 1.4},
    ],
  }, 5);
  assert.equal(res.language, 'hi');
  assert.equal(res.provider, 'groq-whisper-large-v3-turbo');
  assert.deepEqual(res.words.map(w => w.text), ['नमस्ते।', 'दोस्तों']);

  const fallback = parseGroqResponse({
    language: 'english',
    segments: [{start: 0, end: 2, text: 'hello world'}],
  }, 2);
  assert.equal(fallback.language, 'en');
  assert.equal(fallback.words.length, 2);
  assert.equal(fallback.words[0].start, 0);
  assert.equal(fallback.words[1].end, 2);
});

test('parseSarvamResponse handles word timestamps and transcript spread fallback', () => {
  const withTs = parseSarvamResponse({
    language_code: 'hi-IN',
    timestamps: {
      words: ['ये', 'कमाल', 'है'],
      start_time_seconds: [0.1, 0.4, 1.0],
      end_time_seconds: [0.3, 0.9, 1.3],
    },
  }, 2);
  assert.equal(withTs.language, 'hi');
  assert.equal(withTs.provider, 'sarvam-saarika-v2.5');
  assert.deepEqual(withTs.words.map(w => w.text), ['ये', 'कमाल', 'है']);

  const noTs = parseSarvamResponse({language_code: 'en-IN', transcript: 'one two'}, 2);
  assert.equal(noTs.language, 'en');
  assert.equal(noTs.words.length, 2);
});

test('transcribeWithCloud enforces BYOK key, sends directly to provider, and surfaces HTTP errors', async () => {
  const samples = new Float32Array(16000).fill(0.1);
  await assert.rejects(() => transcribeWithCloud({provider: 'groq', samples, apiKey: ''}), /API key/);

  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({url, init});
    return {
      ok: true,
      json: async () => ({language: 'hindi', words: [{word: 'हाँ', start: 0.1, end: 0.4}]}),
    };
  };
  const out = await transcribeWithCloud({provider: 'groq', samples, apiKey: 'gsk_test_123', language: 'hi', duration: 1, fetchImpl: fakeFetch});
  assert.equal(calls[0].url, 'https://api.groq.com/openai/v1/audio/transcriptions');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer gsk_test_123');
  assert.equal(out.language, 'hi');
  assert.equal(out.words[0].text, 'हाँ');

  const sarvamCalls = [];
  const fakeSarvam = async (url, init) => {
    sarvamCalls.push({url, init});
    return {ok: false, status: 401, json: async () => ({})};
  };
  await assert.rejects(
    () => transcribeWithCloud({provider: 'sarvam', samples, apiKey: 'bad', language: 'hi', duration: 1, fetchImpl: fakeSarvam}),
    /HTTP 401/
  );
  assert.equal(sarvamCalls[0].url, 'https://api.sarvam.ai/speech-to-text');
  assert.equal(sarvamCalls[0].init.headers['api-subscription-key'], 'bad');
});

test('editor captions share BYOK keys with Smart Merge and default 313 MB second-listen off', () => {
  const editor = fs.readFileSync(path.join(ROOT, 'creator-studio/editor.js'), 'utf8');
  const client = fs.readFileSync(path.join(ROOT, 'creator-studio/transcript-client.js'), 'utf8');
  assert.match(editor, /class="caption-asr-provider"/);
  assert.match(editor, /const ASR_PROVIDER_KEY = 'cutline\.merge\.asrProvider'/);
  assert.match(editor, /const LANG_KEY = 'cutline\.merge\.language'/);
  assert.match(editor, /class="caption-second-listen" type="checkbox">/);
  assert.doesNotMatch(editor, /class="caption-second-listen" type="checkbox" checked>/);
  assert.match(client, /const runCheck = check && !useCloud/);
});
