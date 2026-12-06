/**
 * Synthesizes lightweight, royalty-free stereo WAV rhythm beds in-browser
 * so creators always have reliable background beds even offline or on restricted networks.
 */

export const STUDIO_MUSIC_BEDS = [
  {id: 'lofi-96', label: 'Warm Lo-Fi Pulse · 96 BPM', bpm: 96, rootHz: 196, harmonicHz: 293.66, duration: 20},
  {id: 'tech-118', label: 'Clean Tech Groove · 118 BPM', bpm: 118, rootHz: 110, harmonicHz: 220, duration: 20},
  {id: 'minimal-105', label: 'Minimal Sub Tick · 105 BPM', bpm: 105, rootHz: 146.83, harmonicHz: 220, duration: 20},
];

function encodeStereoWav(left, right, sampleRate = 22050) {
  const numSamples = left.length;
  const dataBytes = numSamples * 4;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeStr = (off, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, Math.round(l * 32767), true);
    view.setInt16(offset + 2, Math.round(r * 32767), true);
    offset += 4;
  }
  return buffer;
}

export function synthesizeStudioBedFile(bedId) {
  const bed = STUDIO_MUSIC_BEDS.find(b => b.id === bedId) || STUDIO_MUSIC_BEDS[0];
  const sampleRate = 22050;
  const totalSamples = Math.floor(bed.duration * sampleRate);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  const beatSec = 60 / bed.bpm;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const beatPhase = (t % beatSec) / beatSec;
    const halfBeatPhase = ((t + beatSec * 0.5) % beatSec) / beatSec;
    const kickEnv = Math.exp(-beatPhase * 11);
    const kickFreq = 54 + 90 * Math.exp(-beatPhase * 28);
    const kick = Math.sin(2 * Math.PI * kickFreq * (t % beatSec)) * kickEnv * 0.42;

    const hatEnv = Math.exp(-halfBeatPhase * 24);
    const shimmer = (Math.sin(t * 2810) + Math.sin(t * 4190)) * 0.04 * hatEnv;

    const padEnv = 0.55 + 0.45 * Math.sin(2 * Math.PI * 0.25 * t);
    const padL = Math.sin(2 * Math.PI * bed.rootHz * t) * 0.16 * padEnv;
    const padR = Math.sin(2 * Math.PI * bed.harmonicHz * t + 0.35) * 0.12 * padEnv;

    const fade = Math.min(1, t / 0.15, (bed.duration - t) / 0.25);
    left[i] = (kick + padL + shimmer) * fade;
    right[i] = (kick + padR - shimmer * 0.6) * fade;
  }

  const wav = encodeStereoWav(left, right, sampleRate);
  const safeName = `${bed.id}-studio-bed.wav`;
  return {
    file: new File([wav], safeName, {type: 'audio/wav'}),
    label: `${bed.label} (Cutline Studio Bed)`,
  };
}
