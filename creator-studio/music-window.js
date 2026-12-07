export function formatSongTimestamp(seconds) {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function clampMusicOffset(offset, trackDuration, reelDuration) {
  const trackDur = Number.isFinite(trackDuration) && trackDuration > 0 ? trackDuration : 0;
  const reelDur = Number.isFinite(reelDuration) && reelDuration > 0 ? reelDuration : 12;
  const windowDuration = trackDur > 0 ? Math.min(trackDur, reelDur) : reelDur;
  const maxOffset = Math.max(0, trackDur - windowDuration);
  const safeOffset = Number.isFinite(offset) ? Math.max(0, Math.min(maxOffset, offset)) : 0;
  return {
    offset: Number(safeOffset.toFixed(2)),
    windowDuration: Number(windowDuration.toFixed(2)),
    maxOffset: Number(maxOffset.toFixed(2)),
    trackDuration: Number(trackDur.toFixed(2)),
  };
}

export function musicTimeForEditedReel(editedTime, offset, trackDuration, reelDuration) {
  const window = clampMusicOffset(offset, trackDuration, reelDuration);
  const elapsed = Math.max(0, Number.isFinite(editedTime) ? editedTime : 0);
  return window.offset + (window.windowDuration > 0 ? elapsed % window.windowDuration : 0);
}

export function computeWaveformBars(samples, barCount = 72) {
  const count = Math.max(8, Math.min(200, Number(barCount) || 72));
  if (!samples?.length) return Array.from({length: count}, () => 0.25);
  const step = Math.max(1, Math.floor(samples.length / count));
  const raw = [];
  let maxPeak = 0.001;
  for (let i = 0; i < count; i++) {
    const start = i * step;
    const end = Math.min(samples.length, start + step);
    let peak = 0;
    for (let j = start; j < end; j++) {
      const a = Math.abs(samples[j]);
      if (a > peak) peak = a;
    }
    raw.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }
  return raw.map(v => Number(Math.max(0.1, Math.min(1, v / maxPeak)).toFixed(3)));
}

export function musicAudioTrimFilter({
  musicIdx,
  offset = 0,
  reelDuration = 12,
  trackDuration = 0,
  volume = 0.35,
  outputLabel = 'ma',
}) {
  const safeDur = Math.max(0.1, Number.isFinite(reelDuration) ? reelDuration : 12);
  const window = clampMusicOffset(offset, trackDuration, safeDur);
  const safeOffset = window.offset;
  const vol = Math.max(0, Number.isFinite(volume) ? volume : 0.35).toFixed(3);
  const needsLoop = trackDuration > 0 && window.windowDuration + 0.05 < safeDur;
  if (needsLoop) {
    const end = (safeOffset + window.windowDuration).toFixed(3);
    const samples = Math.ceil(window.windowDuration * 48000) + 1024;
    return `[${musicIdx}:a]atrim=start=${safeOffset.toFixed(3)}:end=${end},asetpts=PTS-STARTPTS,aresample=48000,aloop=loop=-1:size=${samples},atrim=0:${safeDur.toFixed(3)},asetpts=PTS-STARTPTS,volume=${vol}[${outputLabel}]`;
  }
  const end = (safeOffset + Math.min(safeDur, window.windowDuration)).toFixed(3);
  return `[${musicIdx}:a]atrim=start=${safeOffset.toFixed(3)}:end=${end},asetpts=PTS-STARTPTS,volume=${vol}[${outputLabel}]`;
}
