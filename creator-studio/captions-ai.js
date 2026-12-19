import {encodeWavPcm16} from './wav-utils.js';

const NOISE_ARTIFACT_RE = /\[(?:blank_audio|music|applause|laughter|inaudible|silence|noise|sound)[^\]]*\]|\((?:music|laughter|sighs|applause|inaudible|noise)[^)]*\)/gi;
const BLOCKED_WORDS_RE = /\b(fuck\w*|shit\w*|bitch\w*|asshole\w*|dick\w*|pussy\w*|cunt\w*)\b/gi;
const REPEATED_HALLUCINATION_RE = /^(the|a|an|you|thank you|thanks for watching|thank you for watching|pandemic|mbc|\.+|\s)+$/i;

export function encodeMonoWavBase64(samples, sampleRate = 16000) {
  const wavBytes = encodeWavPcm16([samples], sampleRate);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < wavBytes.length; i += chunk) {
    binary += String.fromCharCode(...wavBytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

// Count short active frames so one click cannot validate a whole caption.
export function hasCaptionAudio(samples, start = 0, end = samples.length / 16000) {
  const first = Math.max(0, Math.floor(start * 16000));
  const last = Math.min(samples.length, Math.ceil(end * 16000));
  const frames = Math.ceil((last - first) / 320);
  const required = Math.max(3, Math.ceil(frames * 0.15));
  let active = 0;
  for (let offset = first; offset < last; offset += 320) {
    const stop = Math.min(last, offset + 320);
    let sum = 0, squares = 0;
    for (let i = offset; i < stop; i++) {
      sum += samples[i];
      squares += samples[i] * samples[i];
    }
    const n = stop - offset;
    if (squares / n - (sum / n) ** 2 > 0.003 ** 2 && ++active >= required) return true;
  }
  return false;
}

const GEMINI_STT_MODEL = 'gemini-3.5-flash-lite';

export function geminiCaptionPrompt(seconds) {
  return `Transcribe this ${seconds.toFixed(1)}s audio verbatim with exact timestamps. Preserve the exact spoken language(s) (e.g. Hindi/Hinglish in natural Romanized script, English, Spanish, etc.) — never translate or invent words. Omit silent or music-only parts. Split into punchy 3-6 word caption cues. Respond ONLY with valid JSON: {"language":"detected","cues":[{"start":0.0,"end":2.4,"text":"..."}]}`;
}

// Free captions on Cutline's own Gemini key (counted against the daily allowance).
async function transcribeOnServer({audioBase64, seconds, fetchImpl}) {
  const res = await fetchImpl('/api/vault?action=transcribe', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({audioBase64, mimeType: 'audio/wav', duration: seconds}),
  });
  return res.ok ? res.json() : null;
}

// With the visitor's own key the browser calls Google directly, so the key goes
// only to the provider and never to Cutline's server.
async function transcribeDirect({audioBase64, seconds, key, fetchImpl}) {
  const res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_STT_MODEL}:generateContent`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'x-goog-api-key': key},
    body: JSON.stringify({
      contents: [{parts: [{text: geminiCaptionPrompt(seconds)}, {inlineData: {mimeType: 'audio/wav', data: audioBase64}}]}],
      generationConfig: {temperature: 0, responseMimeType: 'application/json'},
    }),
  });
  if (!res.ok) return null;
  const raw = (await res.json())?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return null;
  const parsed = JSON.parse(match[0]);
  return {provider: 'google-gemini', language: parsed.language || 'auto', cues: Array.isArray(parsed.cues) ? parsed.cues : []};
}

export async function transcribeWithGoogleGemini({
  samples,
  duration,
  apiKey = '',
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof fetchImpl !== 'function' || !samples?.length) return null;
  if (!hasCaptionAudio(samples)) return {provider:'local', language:'', cues:[]};
  // Let the chunked Whisper path process long clips in full.
  if (samples.length > 16000 * 120) return null;
  const audioBase64 = encodeMonoWavBase64(samples);
  const seconds = samples.length / 16000;
  const key = typeof apiKey === 'string' ? apiKey.trim() : '';
  const data = key
    ? await transcribeDirect({audioBase64, seconds, key, fetchImpl})
    : await transcribeOnServer({audioBase64, seconds, fetchImpl});
  if (!Array.isArray(data?.cues)) return null;
  return {
    provider: data.provider || 'google-gemini',
    language: data.language || 'auto',
    cues: data.cues.filter(cue => Number.isFinite(cue?.start) && Number.isFinite(cue.end)
      && cue.start >= 0 && cue.end > cue.start && cue.end <= seconds + 0.02
      && hasCaptionAudio(samples, cue.start, cue.end)).map(cue => ({...cue,end:Math.min(seconds,cue.end)})),
  };
}

// One caption word: drop sound tags like [Music], mask blocked words, keep the rest verbatim.
export function cleanCaptionWord(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(NOISE_ARTIFACT_RE, ' ')
    .replace(BLOCKED_WORDS_RE, (m) => m[0] + '*'.repeat(Math.max(2, m.length - 1)))
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeCaptionText(text) {
  if (typeof text !== 'string') return '';
  const cleaned = text
    .replace(NOISE_ARTIFACT_RE, ' ')
    .replace(BLOCKED_WORDS_RE, (m) => m[0] + '*'.repeat(Math.max(2, m.length - 1)))
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || REPEATED_HALLUCINATION_RE.test(cleaned)) return '';
  const words = cleaned.toLowerCase().split(/\s+/);
  if (words.length >= 3 && new Set(words).size === 1) return '';
  return cleaned;
}

/**
 * Splits long Whisper/ASR chunks into punchy 3-6 word short-form Reel captions
 * with proportional, non-overlapping timestamps.
 */
export function splitIntoReelCues(rawCues, maxWords = 5) {
  if (!Array.isArray(rawCues)) return [];
  const limit = Math.max(2, Math.min(10, Number(maxWords) || 5));
  const out = [];
  for (const cue of rawCues) {
    const start = Number(cue?.start);
    const end = Number(cue?.end);
    const cleaned = sanitizeCaptionText(cue?.text || '');
    if (!cleaned || !Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
    const words = cleaned.split(' ');
    if (words.length <= limit) {
      out.push({start: Number(start.toFixed(2)), end: Number(end.toFixed(2)), text: cleaned});
      continue;
    }
    const chunks = [];
    for (let i = 0; i < words.length; i += limit) {
      chunks.push(words.slice(i, i + limit).join(' '));
    }
    const totalChars = Math.max(1, chunks.reduce((s, c) => s + c.length, 0));
    let cursor = start;
    const span = end - start;
    for (let i = 0; i < chunks.length; i++) {
      const share = (chunks[i].length / totalChars) * span;
      const nextEnd = i === chunks.length - 1 ? end : Math.min(end, cursor + Math.max(0.25, share));
      if (nextEnd > cursor) {
        out.push({start: Number(cursor.toFixed(2)), end: Number(nextEnd.toFixed(2)), text: chunks[i]});
      }
      cursor = nextEnd;
    }
  }
  return out.sort((a, b) => a.start - b.start).map((cue, idx, arr) => {
    if (idx > 0 && cue.start < arr[idx - 1].end) {
      cue.start = arr[idx - 1].end;
    }
    return cue;
  }).filter(c => c.end > c.start && c.text.trim());
}

/**
 * Validates that generated captions are non-empty, timed cleanly without overlaps,
 * and free of raw ASR noise artifacts or unmasked profanity.
 */
export function validateCuesAppropriateness(cues, duration = Infinity) {
  const issues = [];
  if (!Array.isArray(cues) || !cues.length) {
    return {appropriate: false, issues: ['No caption cues generated.'], cleanCues: []};
  }
  const cleanCues = [];
  let prevEnd = 0;
  for (const raw of cues) {
    const start = Math.max(0, Number(raw?.start));
    const end = Math.min(duration, Number(raw?.end));
    const text = sanitizeCaptionText(raw?.text || '');
    if (!text) {
      issues.push('Removed empty or noise-only caption cue.');
      continue;
    }
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      issues.push(`Skipped invalid timing for "${text}".`);
      continue;
    }
    const safeStart = Math.max(prevEnd, start);
    if (end <= safeStart) {
      issues.push(`Adjusted overlapping cue "${text}".`);
      continue;
    }
    cleanCues.push({start: Number(safeStart.toFixed(2)), end: Number(end.toFixed(2)), text});
    prevEnd = end;
  }
  return {
    appropriate: cleanCues.length > 0,
    issues,
    cleanCues,
  };
}

export function buildFallbackPostCopy({niche = '', goal = '', seriesNotes = '', cues = []} = {}) {
  const hook = cues[0]?.text ? `${cues[0].text.replace(/[.!?]+$/, '')}.` : (goal || 'Watch until the payoff.');
  const tagBase = (niche || 'creator').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const parts = [hook];
  if (goal && !hook.toLowerCase().includes(goal.toLowerCase())) parts.push(goal);
  if (seriesNotes?.trim()) parts.push(seriesNotes.trim().split('\n')[0].slice(0, 120));
  parts.push(`#reels #${tagBase || 'workflow'} #cutline`);
  return parts.filter(Boolean).join('\n\n');
}

/**
 * Uses Cutline's Google Gemini proxy (/api/vault?action=chat) when available
 * to verify caption appropriateness, tighten phrasing, and draft post copy.
 * Falls back cleanly to deterministic local checks if Gemini is unconfigured.
 */
export async function verifyCaptionsWithGemini({
  cues = [],
  niche = '',
  goal = '',
  seriesNotes = '',
  fetchImpl = globalThis.fetch,
} = {}) {
  const formatted = splitIntoReelCues(cues, 5);
  const localCheck = validateCuesAppropriateness(formatted);
  const fallbackCopy = buildFallbackPostCopy({niche, goal, seriesNotes, cues: localCheck.cleanCues});

  if (typeof fetchImpl !== 'function' || !localCheck.cleanCues.length) {
    return {
      cues: localCheck.cleanCues,
      postCopy: fallbackCopy,
      verifiedBy: 'local',
      appropriate: localCheck.appropriate,
      issues: localCheck.issues,
    };
  }

  try {
    const res = await fetchImpl('/api/vault?action=chat', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        messages: [
          {
            role: 'system',
            content: 'Assess the supplied text for appropriateness and draft a separate post description. Return JSON with appropriate and postCopy fields.',
          },
          {
            role: 'user',
            content: JSON.stringify({
              niche,
              goal,
              seriesNotes: seriesNotes.slice(0, 300),
              cues: localCheck.cleanCues.map(c => c.text),
            }),
          },
        ],
        stream: false,
      }),
    });
    if (!res.ok) {
      return {
        cues: localCheck.cleanCues,
        postCopy: fallbackCopy,
        verifiedBy: 'local',
        appropriate: localCheck.appropriate,
        issues: localCheck.issues,
      };
    }
    const payload = await res.json();
    const rawContent = payload?.choices?.[0]?.message?.content || '';
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Non-JSON Gemini response');
    const parsed = JSON.parse(jsonMatch[0]);
    return {
      cues: localCheck.cleanCues,
      postCopy: typeof parsed.postCopy === 'string' && parsed.postCopy.trim() ? parsed.postCopy.trim() : fallbackCopy,
      verifiedBy: 'gemini',
      appropriate: parsed.appropriate !== false && localCheck.cleanCues.length > 0,
      issues: localCheck.issues,
    };
  } catch {
    return {
      cues: localCheck.cleanCues,
      postCopy: fallbackCopy,
      verifiedBy: 'local',
      appropriate: localCheck.appropriate,
      issues: localCheck.issues,
    };
  }
}
