import {encodeWavPcm16} from './music-presets.js';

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

export async function transcribeWithGoogleGemini({
  samples,
  duration,
  apiKey = '',
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof fetchImpl !== 'function' || !samples?.length) return null;
  // Cap at ~120s of 16kHz mono WAV (~3.8 MB base64 < 18 MB limit)
  const maxSamples = Math.min(samples.length, 16000 * 120);
  const sliced = samples.length > maxSamples ? samples.subarray(0, maxSamples) : samples;
  const audioBase64 = encodeMonoWavBase64(sliced, 16000);
  const res = await fetchImpl('/api/vault?action=transcribe', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      audioBase64,
      mimeType: 'audio/wav',
      duration: Number.isFinite(duration) ? duration : sliced.length / 16000,
      ...(apiKey ? {apiKey} : {}),
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!Array.isArray(data?.cues) || !data.cues.length) return null;
  return {
    provider: data.provider || 'google-gemini',
    language: data.language || 'auto',
    cues: data.cues,
  };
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
            content: 'You are a Reel caption editor. Review timed captions for appropriateness, fix obvious speech-to-text typos while keeping exact meaning and timestamps, keep each cue <= 6 words, and write a concise Instagram post caption. Respond ONLY with valid JSON: {"appropriate":true,"texts":["..."],"postCopy":"..."} where texts has the exact same length as input cues.',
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
    const texts = Array.isArray(parsed.texts) && parsed.texts.length === localCheck.cleanCues.length
      ? parsed.texts.map((t, i) => sanitizeCaptionText(t) || localCheck.cleanCues[i].text)
      : localCheck.cleanCues.map(c => c.text);
    const polishedCues = localCheck.cleanCues.map((c, i) => ({...c, text: texts[i]}));
    return {
      cues: polishedCues,
      postCopy: typeof parsed.postCopy === 'string' && parsed.postCopy.trim() ? parsed.postCopy.trim() : fallbackCopy,
      verifiedBy: 'gemini',
      appropriate: parsed.appropriate !== false && polishedCues.length > 0,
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
