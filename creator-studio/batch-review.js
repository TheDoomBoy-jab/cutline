import {reviewAudio, analyzeFrames, findingsFrom, summarizeTelemetry} from './analyzer.js';
import {creatorVerdict} from './creator-verdict.js';
import {assessOpening} from './opening-analysis.js';
import {classifyPacingStyle, inspectMediaProvenance} from './provenance.js';

import {videoFileAllowed, MAX_VIDEO_SECONDS} from './batch-queue.js';
export {videoFileAllowed, runReviewQueue, MAX_BATCH_FILES, MAX_FILE_BYTES, MAX_VIDEO_SECONDS} from './batch-queue.js';

function loadMetadata(video, url, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(Error('Could not read video metadata in time.')), 12000);
    const abort = () => finish(signal.reason);
    const fail = () => finish(Error('This browser could not decode the video.'));
    const ready = () => finish();
    function finish(error) {
      clearTimeout(timer);
      video.removeEventListener('loadeddata', ready);
      video.removeEventListener('error', fail);
      signal?.removeEventListener('abort', abort);
      if (error) reject(error);
      else resolve();
    }
    video.addEventListener('loadeddata', ready, {once: true});
    video.addEventListener('error', fail, {once: true});
    signal?.addEventListener('abort', abort, {once: true});
    video.src = url;
  });
}

export async function reviewVideoFile(file, {signal, onProgress} = {}) {
  signal?.throwIfAborted();
  if (!videoFileAllowed(file)) throw Error('Choose a supported video up to 250 MB.');
  const video = document.createElement('video');
  video.preload = 'auto';
  video.muted = true;
  const url = URL.createObjectURL(file);
  try {
    await loadMetadata(video, url, signal);
    const duration = video.duration;
    if (!(duration > 0 && duration <= MAX_VIDEO_SECONDS)) throw Error('This queue supports clips up to 3 minutes.');
    const {audio, audioStatus} = await reviewAudio(file);
    signal?.throwIfAborted();
    const frames = await analyzeFrames(video, duration, onProgress, signal);
    const provenance = await inspectMediaProvenance(file).catch(() => null);
    signal?.throwIfAborted();
    const findings = findingsFrom({audio, frames, duration});
    return {
      schema: 'cutline-review/v1', id: crypto.randomUUID(), source: 'browser', name: file.name,
      bytes: file.size, reviewedAt: new Date().toISOString(), duration, findings,
      verdict: creatorVerdict({audio, audioStatus, frames, duration, findings}),
      opening: assessOpening({audio, frames, duration}),
      telemetry: summarizeTelemetry({audio, frames, duration}),
      pacing: classifyPacingStyle({audio, frames, duration}), provenance, audioStatus, audioMeasured: Boolean(audio),
    };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
