import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeCaptionText,
  splitIntoReelCues,
  validateCuesAppropriateness,
  verifyCaptionsWithGemini,
  transcribeWithGoogleGemini,
} from '../creator-studio/captions-ai.js';
import {exportFilter, splitSegmentsByAngles} from '../creator-studio/cut-plan.js';

test('sanitizeCaptionText strips ASR noise artifacts, hallucinations, and masks profanity', () => {
  assert.equal(sanitizeCaptionText('[BLANK_AUDIO] Hello (laughter) world'), 'Hello world');
  assert.equal(sanitizeCaptionText('This is fucking awesome'), 'This is f****** awesome');
  assert.equal(sanitizeCaptionText('the'), '');
  assert.equal(sanitizeCaptionText('the the the'), '');
  assert.equal(sanitizeCaptionText('pandemic'), '');
  assert.equal(sanitizeCaptionText('Thank you for watching'), '');
});

test('transcribeWithGoogleGemini encodes mono WAV and returns multilingual cues when available', async () => {
  const samples = Float32Array.from({length:16000}, (_,i)=>0.1*Math.sin(i/12));
  const res = await transcribeWithGoogleGemini({
    samples,
    duration: 0.1,
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        provider: 'google-gemini',
        language: 'hi-Latn',
        cues: [{start: 0, end: 0.9, text: 'Toh weekend aate hi'}],
      }),
    }),
  });
  assert.equal(res.provider, 'google-gemini');
  assert.equal(res.language, 'hi-Latn');
  assert.equal(res.cues[0].text, 'Toh weekend aate hi');

  const fallback = await transcribeWithGoogleGemini({
    samples,
    duration: 0.1,
    fetchImpl: async () => ({ok: false, status: 503}),
  });
  assert.equal(fallback, null);
});

test('splitIntoReelCues breaks long Whisper chunks into punchy non-overlapping cues', () => {
  const cues = splitIntoReelCues([
    {start: 0, end: 6, text: 'Here is how we cut three seconds of dead air automatically'},
  ], 5);
  assert.ok(cues.length >= 2);
  for (let i = 0; i < cues.length; i++) {
    assert.ok(cues[i].end > cues[i].start);
    assert.ok(cues[i].text.split(' ').length <= 5);
    if (i > 0) assert.ok(cues[i].start >= cues[i - 1].end);
  }
});

test('validateCuesAppropriateness filters empty noise cues and preserves valid timing', () => {
  const result = validateCuesAppropriateness([
    {start: 0, end: 1.5, text: '[MUSIC]'},
    {start: 1.5, end: 3.2, text: 'Watch this trick'},
  ]);
  assert.equal(result.appropriate, true);
  assert.equal(result.cleanCues.length, 1);
  assert.equal(result.cleanCues[0].text, 'Watch this trick');
});

test('verifyCaptionsWithGemini uses Gemini proxy when available and falls back locally otherwise', async () => {
  const mockFetch = async () => ({
    ok: true,
    json: async () => ({
      choices: [{
        message: {
          content: JSON.stringify({
            appropriate: true,
            texts: ['Watch this fast fix'],
            postCopy: 'Cut dead air in one click. #reels',
          }),
        },
      }],
    }),
  });

  const geminiResult = await verifyCaptionsWithGemini({
    cues: [{start: 0, end: 2.5, text: 'watch dis fast fix'}],
    niche: 'Developer education',
    goal: 'Show a fast fix',
    fetchImpl: mockFetch,
  });
  assert.equal(geminiResult.verifiedBy, 'gemini');
  assert.equal(geminiResult.appropriate, true);
  assert.equal(geminiResult.cues[0].text, 'watch dis fast fix');

  const localFallback = await verifyCaptionsWithGemini({
    cues: [{start: 0, end: 2.5, text: '[BLANK_AUDIO] Watch this fast fix'}],
    niche: 'Developer education',
    goal: 'Show a fast fix',
    fetchImpl: async () => ({ok: false, status: 503}),
  });
  assert.equal(localFallback.verifiedBy, 'local');
  assert.equal(localFallback.appropriate, true);
  assert.equal(localFallback.cues[0].text, 'Watch this fast fix');
});

test('exportFilter with cameraAngles splits segments and applies crop+scale zoom filters', () => {
  const segments = [{start: 0, end: 10}];
  const angles = [{start: 0, end: 3, zoom: 1.12, panX: 0, panY: -0.02}];
  const pieces = splitSegmentsByAngles(segments, angles);
  assert.ok(pieces.length > 10);
  assert.ok(pieces[0].zoom > 1 && pieces[0].zoom < 1.12);
  assert.ok(pieces.some(piece => piece.zoom === 1.12));
  assert.equal(pieces.at(-1).zoom, 1);

  const filter = exportFilter(segments, 1, angles, {width: 1080, height: 1920});
  assert.match(filter, /crop='min\(iw,ih\*9\/16\)\/1\.12':'min\(ih,iw\*16\/9\)\/1\.12'/);
  assert.match(filter, /scale=1080:1920/);
  assert.match(filter, new RegExp(`interleave=nb_inputs=${pieces.length}:duration=longest,fps=30:start_time=0\\[outv\\]`));
});

test('digital silence skips the transcription service', async () => {
  const result = await transcribeWithGoogleGemini({samples:new Float32Array(16000),fetchImpl:()=>assert.fail('Unexpected transcription request')});
  assert.deepEqual(result.cues, []);
});
test('a transcription cannot place speech in the silent half of the recording', async () => {
  const samples = Float32Array.from({length:32000}, (_,i)=>i<16000 ? 0.1*Math.sin(i/12) : 0);
  const result = await transcribeWithGoogleGemini({samples,fetchImpl:async()=>({ok:true,json:async()=>({cues:[{start:1,end:2,text:'invented words'}]})})});
  assert.deepEqual(result.cues, []);
});

test('a visitor Gemini key goes straight to Google, never to Cutline', async () => {
  const samples = new Float32Array(16000 * 2);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.sin(i / 8) * 0.3;
  const urls = [];
  const result = await transcribeWithGoogleGemini({
    samples, apiKey: 'visitor-key-123',
    fetchImpl: async (url, options) => {
      urls.push(url);
      assert.equal(options.headers['x-goog-api-key'], 'visitor-key-123');
      assert.doesNotMatch(options.body, /visitor-key-123/);
      return {ok: true, json: async () => ({candidates: [{content: {parts: [{text: '{"language":"en","cues":[{"start":0.2,"end":1.2,"text":"hello there"}]}'}]}}]})};
    },
  });
  assert.equal(urls.length, 1);
  assert.match(urls[0], /^https:\/\/generativelanguage\.googleapis\.com\//);
  assert.equal(result.cues[0].text, 'hello there');
});
