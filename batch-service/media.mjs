import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {analyzeLevels, findingsFrom, summarizeTelemetry} from '../creator-studio/analyzer.js';
import {creatorVerdict} from '../creator-studio/creator-verdict.js';
import {assessOpening} from '../creator-studio/opening-analysis.js';
import {classifyPacingStyle} from '../creator-studio/provenance.js';
import {MAX_VIDEO_SECONDS} from '../creator-studio/batch-review.js';

const exec = promisify(execFile);
const formats = 'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm';
const input = ['-protocol_whitelist', 'file,pipe', '-format_whitelist', formats];
const options = {encoding: 'buffer', maxBuffer: 8 * 1024 * 1024, timeout: 45000, killSignal: 'SIGKILL'};
const frameBytes = 48 * 48;
const audioRate = 8000;

async function videoPacketDuration(file) {
  const {stdout} = await exec('ffprobe', ['-v', 'error', ...input, '-select_streams', 'v:0',
    '-show_packets', '-show_entries', 'packet=pts_time,duration_time', '-of', 'csv=p=0', file], options);
  let start = Infinity;
  let end = -Infinity;
  for (const line of stdout.toString().trim().split('\n')) {
    const [pts, length] = line.split(',');
    if (!pts?.trim() || !Number.isFinite(Number(pts))) continue;
    const at = Number(pts);
    const seconds = Number(length);
    start = Math.min(start, at);
    end = Math.max(end, at + (Number.isFinite(seconds) && seconds > 0 ? seconds : 0));
  }
  return end - start;
}

export async function reviewStoredVideo(file, {id, name, bytes}) {
  const {stdout: probe} = await exec('ffprobe', ['-v', 'error', ...input, '-show_entries',
    'format=duration:stream=codec_type,width,height,channels', '-of', 'json', file], options);
  const {format, streams = []} = JSON.parse(probe);
  const video = streams.find(stream => stream.codec_type === 'video');
  if (!video || !video.width || !video.height || video.width * video.height > 3840 * 2160) throw Error('Unsupported video dimensions');
  const headerDuration = Number(format?.duration);
  const duration = Number.isFinite(headerDuration) && headerDuration > 0 ? headerDuration : await videoPacketDuration(file);
  if (!(duration > 0 && duration <= MAX_VIDEO_SECONDS)) throw Error('Unsupported video duration');
  const sampleInterval = Math.max(.35, duration / 110);
  const base = ['-v', 'error', '-nostdin', '-threads', '1', '-filter_threads', '1', ...input, '-i', file];
  const {stdout: pixels} = await exec('ffmpeg', [...base, '-an', '-map', '0:v:0',
    '-vf', 'fps=' + 1 / sampleInterval + ',scale=48:48:flags=area,format=gray',
    '-frames:v', '112', '-f', 'rawvideo', 'pipe:1'], options);
  if (pixels.length < frameBytes) throw Error('Video did not decode');
  const frames = {cuts: [], motion: [], sampleInterval};
  for (let start = frameBytes; start + frameBytes <= pixels.length; start += frameBytes) {
    const at = start / frameBytes * sampleInterval;
    if (at >= duration) break;
    let sum = 0;
    for (let i = start; i < start + frameBytes; i++) sum += Math.abs(pixels[i] - pixels[i - frameBytes]);
    const difference = sum / frameBytes;
    frames.motion.push({at, difference});
    if (difference > 24) frames.cuts.push({at, difference: Math.round(difference)});
  }
  let audio = null;
  const audioStream = streams.find(stream => stream.codec_type === 'audio');
  const channels = audioStream?.channels;
  if (Number.isInteger(channels) && channels >= 1 && channels <= 8) {
    try {
      const {stdout: pcm} = await exec('ffmpeg', [...base, '-vn', '-map', '0:a:0', '-t', String(duration),
        '-af', "aeval=exprs='" + Array.from({length:channels}, (_, i) => 'abs(val(' + i + '))').reduce((a,b) => 'max(' + a + ',' + b + ')') + "'", '-ar', String(audioRate), '-f', 'f32le', 'pipe:1'], options);
      const samples = new Float32Array(Math.floor(pcm.length / 4));
      for (let i = 0; i < samples.length; i++) samples[i] = pcm.readFloatLE(i * 4);
      if (samples.length) audio = analyzeLevels(samples, audioRate);
    } catch {
      // Keep visual measurements when the audio stream cannot be decoded.
    }
  }
  const audioStatus = audio?.status ?? (audioStream ? 'unverified' : 'no-track');
  const findings = findingsFrom({audio, frames, duration})
    .map(item => ({...item, source: item.source === 'WebAudio' ? 'FFmpeg audio' : item.source}));
  return {schema: 'cutline-review/v1', id, name, bytes, duration, source: 'batch-service',
    reviewedAt: new Date().toISOString(), audioMeasured: Boolean(audio), audioStatus, findings,
    verdict: creatorVerdict({audio, audioStatus, frames, duration, findings}),
    opening: assessOpening({audio, frames, duration}),
    pacing: classifyPacingStyle({audio, frames, duration}), telemetry: summarizeTelemetry({audio, frames, duration})};
}
