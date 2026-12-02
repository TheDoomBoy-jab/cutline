export const REEL_MUSIC_PRESETS = [
  {id: 'phonk-140', label: 'Phonk / High-Energy (140 BPM)', bpm: 140, style: 'phonk'},
  {id: 'lofi-85', label: 'Lo-Fi Story (85 BPM)', bpm: 85, style: 'lofi'},
  {id: 'tech-120', label: 'Tech / Minimal Pulse (120 BPM)', bpm: 120, style: 'tech'},
  {id: 'suspense-110', label: 'Suspense / Hook Build (110 BPM)', bpm: 110, style: 'suspense'},
];

/** Encodes mono/stereo Float32 samples into a valid 16-bit PCM WAV byte buffer. */
export function encodeWavPcm16(channels, sampleRate = 44100) {
  const numChannels = channels.length;
  const length = channels[0]?.length || 0;
  const dataSize = length * numChannels * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i] || 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Uint8Array(buffer);
}

/** Synthesizes a loopable royalty-free Reel background beat in the browser. */
export async function synthesizePresetFile(presetId, durationSeconds = 12) {
  const preset = REEL_MUSIC_PRESETS.find(p => p.id === presetId) || REEL_MUSIC_PRESETS[0];
  const sampleRate = 44100;
  const length = Math.round(sampleRate * durationSeconds);
  const ctx = new OfflineAudioContext(2, length, sampleRate);
  const master = ctx.createGain();
  master.gain.value = 0.7;
  master.connect(ctx.destination);

  const beat = 60 / preset.bpm;
  const totalBeats = Math.floor(durationSeconds / beat);

  for (let i = 0; i < totalBeats; i++) {
    const t = i * beat;
    // Kick on main beats
    if (preset.style === 'tech' || i % 2 === 0 || (preset.style === 'phonk' && i % 4 === 3)) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(preset.style === 'phonk' ? 130 : 100, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.14);
      gain.gain.setValueAtTime(0.65, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain); gain.connect(master);
      osc.start(t); osc.stop(t + 0.24);
    }

    // Crisp hi-hat tick
    if (preset.style !== 'lofi' || i % 2 === 1) {
      const hatOsc = ctx.createOscillator();
      const hatGain = ctx.createGain();
      hatOsc.type = 'triangle';
      hatOsc.frequency.setValueAtTime(preset.style === 'suspense' ? 4200 : 6500, t + beat * 0.5);
      hatGain.gain.setValueAtTime(0.08, t + beat * 0.5);
      hatGain.gain.exponentialRampToValueAtTime(0.001, t + beat * 0.5 + 0.04);
      hatOsc.connect(hatGain); hatGain.connect(master);
      hatOsc.start(t + beat * 0.5); hatOsc.stop(t + beat * 0.5 + 0.05);
    }

    // Melodic / chord layer
    const chords = {
      phonk: [110, 110, 130.81, 98],
      lofi: [261.63, 220, 196, 174.61],
      tech: [220, 261.63, 329.63, 293.66],
      suspense: [146.83, 146.83, 155.56, 130.81],
    }[preset.style];
    const freq = chords[i % chords.length];
    const synth = ctx.createOscillator();
    const synthGain = ctx.createGain();
    synth.type = preset.style === 'lofi' ? 'sine' : preset.style === 'phonk' ? 'sawtooth' : 'triangle';
    synth.frequency.setValueAtTime(freq, t);
    synthGain.gain.setValueAtTime(preset.style === 'phonk' ? 0.12 : 0.18, t);
    synthGain.gain.exponentialRampToValueAtTime(0.001, t + beat * 0.85);
    synth.connect(synthGain); synthGain.connect(master);
    synth.start(t); synth.stop(t + beat * 0.9);
  }

  const rendered = await ctx.startRendering();
  const wavBytes = encodeWavPcm16([rendered.getChannelData(0), rendered.getChannelData(1)], sampleRate);
  return new File([wavBytes], `${preset.id}.wav`, {type: 'audio/wav'});
}
