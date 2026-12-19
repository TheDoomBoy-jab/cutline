// Helpers for converting phone/non-MP4 containers (.mov, .mkv, .m4v, .webm)
// into browser-playable H.264/AAC MP4 inside FFmpeg.wasm when native decoding fails.

export const FALLBACK_EXTS = new Set(['mov', 'mkv', 'm4v', 'webm', 'avi', '3gp']);

export function clipExtension(name = '') {
  const clean = String(name || '').trim();
  const dot = clean.lastIndexOf('.');
  if (dot < 0 || dot === clean.length - 1) return 'mp4';
  const ext = clean.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '');
  return ext || 'mp4';
}

export function isFallbackContainer(file) {
  const ext = clipExtension(file?.name);
  if (FALLBACK_EXTS.has(ext)) return true;
  const type = String(file?.type || '').toLowerCase();
  return type === 'video/quicktime' || type === 'video/x-matroska' || type === 'video/webm' || type === 'video/x-m4v';
}

export function shouldTryTranscodeFallback(file, metaError, hasDecodedAudio) {
  if (metaError) return true;
  if (!hasDecodedAudio && isFallbackContainer(file)) return true;
  return false;
}

export function normalizeArgs({input, output}) {
  return [
    '-i', input,
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '22',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '48000',
    '-movflags', '+faststart',
    output,
  ];
}

export function convertedFileName(name = 'clip.mov') {
  const base = String(name || 'clip').replace(/\.[^.]+$/, '') || 'clip';
  return `${base}.mp4`;
}
