// Inspect MP4/MOV/WebM container metadata locally in the browser and classify pacing style from measured telemetry.
const AI_SOFTWARE_PATTERNS = [
  ['sora', 'OpenAI Sora'],
  ['runway', 'Runway'],
  ['kling', 'Kling'],
  ['luma', 'Luma Dream Machine'],
  ['pika', 'Pika'],
  ['midjourney', 'Midjourney'],
  ['heygen', 'HeyGen'],
  ['veo', 'Google Veo'],
  ['hailuo', 'Hailuo / MiniMax'],
  ['synthesia', 'Synthesia'],
  ['elevenlabs', 'ElevenLabs'],
];

const EDITOR_PATTERNS = [
  ['capcut', 'CapCut'],
  ['bytedance', 'ByteDance / CapCut'],
  ['adobe premiere', 'Adobe Premiere'],
  ['after effects', 'Adobe After Effects'],
  ['davinci resolve', 'DaVinci Resolve'],
  ['blackmagic', 'Blackmagic Design'],
  ['final cut', 'Final Cut Pro'],
  ['inshot', 'InShot'],
  ['lavf', 'FFmpeg / Lavf'],
  ['handbrake', 'HandBrake'],
  ['apple', 'Apple / QuickTime'],
];

const CREDENTIAL_HINTS = ['c2pa', 'contentcredentials', 'content credentials'];

function decodeAsciiLossy(bytes) {
  return new TextDecoder('latin1').decode(bytes).replace(/[^\x20-\x7e]/g, ' ').toLowerCase();
}

function hasWord(text, word) {
  return new RegExp('(?:^|[^a-z0-9])' + word + '(?=$|[^a-z0-9])').test(text);
}

export function scanContainerMetadata(bytes) {
  const text = decodeAsciiLossy(bytes);
  const credentialsHints = CREDENTIAL_HINTS.filter(marker => hasWord(text, marker));
  const aiHints = AI_SOFTWARE_PATTERNS.filter(([key]) => hasWord(text, key)).map(([, label]) => label);
  const editorHints = EDITOR_PATTERNS.filter(([key]) => hasWord(text, key)).map(([, label]) => label);
  const hints = [
    credentialsHints.length ? 'Content Credentials text' : '',
    aiHints.length ? 'AI tool names (' + aiHints.join(', ') + ')' : '',
    editorHints.length ? 'editor names (' + editorHints.join(', ') + ')' : '',
  ].filter(Boolean);
  return {
    status: hints.length ? 'unverified-hints' : 'unknown',
    credentialsHints,
    aiHints,
    editorHints,
    summary: hints.length
      ? 'Sampled bytes mention ' + hints.join('; ') + '. The source of these strings is unverified.'
      : 'No matching strings in the sampled bytes. Provenance remains unknown.',
  };
}

export async function inspectMediaProvenance(file) {
  if (!file || typeof file.slice !== 'function') return null;
  const chunk = 262144;
  const headBuf = new Uint8Array(await file.slice(0, Math.min(file.size, chunk)).arrayBuffer());
  let combined = headBuf;
  if (file.size > chunk) {
    const tailStart = Math.max(chunk, file.size - chunk);
    const tailBuf = new Uint8Array(await file.slice(tailStart, file.size).arrayBuffer());
    combined = new Uint8Array(headBuf.length + 1 + tailBuf.length);
    combined.set(headBuf, 0);
    combined.set(tailBuf, headBuf.length + 1);
  }
  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    ...scanContainerMetadata(combined),
  };
}

export function classifyPacingStyle({ audio, frames, duration }) {
  if (!Number.isFinite(duration) || duration <= 0 || (!audio && !frames)) return null;
  const cuts = frames?.cuts?.length ?? 0;
  const cutsPer10s = (cuts / duration) * 10;
  const peakRate = audio ? (audio.peaks.length / duration) * 10 : 0;
  const quietTotal = audio ? audio.silent.reduce((sum, gap) => sum + (gap.end - gap.start), 0) : 0;
  const silenceRatio = Math.min(1, quietTotal / duration);
  const motionPoints = frames?.motion ?? [];
  const avgMotion = motionPoints.length
    ? motionPoints.reduce((sum, p) => sum + p.difference, 0) / motionPoints.length
    : 0;

  let style = 'Steady presenter / explainer';
  let rationale = 'Moderate cut cadence with balanced visual continuity.';
  if (cutsPer10s >= 4.5 && avgMotion >= 12) {
    style = 'High-tempo montage';
    rationale = `${cutsPer10s.toFixed(1)} cuts/10s and ${avgMotion.toFixed(1)} mean frame delta indicate rapid visual transitions.`;
  } else if (peakRate >= 3.5 && silenceRatio < 0.2) {
    style = 'Audio-driven rhythm';
    rationale = `${peakRate.toFixed(1)} audio peaks/10s with low silence (${Math.round(silenceRatio * 100)}%).`;
  } else if (cutsPer10s < 1.2 && avgMotion < 8) {
    style = 'Minimal / slow-burn';
    rationale = `Low cut cadence (${cutsPer10s.toFixed(1)} cuts/10s) and calm frame motion (${avgMotion.toFixed(1)}).`;
  }

  return {
    style,
    rationale,
    cutsPer10s: Number(cutsPer10s.toFixed(2)),
    peaksPer10s: Number(peakRate.toFixed(2)),
    silencePercent: Math.round(silenceRatio * 100),
    averageMotion: Number(avgMotion.toFixed(1)),
  };
}
