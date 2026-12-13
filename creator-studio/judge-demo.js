import {ActionBridgeClient} from './runtime/action-transport.js';
import {exportFilter, exportAudioFilter} from './cut-plan.js';

const byId = suffix => document.getElementById('sample-' + suffix);
const original = byId('original');
const edited = byId('edited');
const consent = byId('consent');
const status = byId('status');
const suggest = byId('suggest');
const preview = byId('preview');
const approve = byId('approve');
const undo = byId('undo');
const download = byId('export');
const sample = new URL('./judge-sample.mp4', import.meta.url);
const sampleBeats = {
  setup: {start: 0, end: 2.5},
  change: {start: 2.5, end: 6},
  payoff: {start: 6, end: 9},
};
let segments;
let previewUrl;

suggest.onclick = () => {
  consent.returnValue = '';
  consent.showModal();
};
consent.addEventListener('close', async () => {
  if (consent.returnValue !== 'allow') return;
  suggest.disabled = true;
  status.textContent = 'Asking Pattern Atlas for its public pacing patterns…';
  let bridge;
  let deadline;
  try {
    const response = await fetch('./config.json', {signal: AbortSignal.timeout(8000)});
    if (!response.ok) throw Error('Could not load Cutline’s peer configuration.');
    const config = await response.json();
    const peer = new URL(config.peerNetworkUrl);
    if (peer.protocol !== 'https:' || peer.origin === location.origin) throw Error('Pattern Atlas needs its own HTTPS site.');
    bridge = new ActionBridgeClient(new URL('/bridge/action-bridge.html', peer).href, 'Pattern Atlas');
    deadline = setTimeout(() => bridge.dispose(), 15000);
    await bridge.connect();
    const result = await bridge.request('execute', {name: 'list_patterns', args: {}, requestId: crypto.randomUUID()});
    const pattern = Array.isArray(result?.patterns) && result.patterns.find(item =>
      item?.id === 'mystery-reveal' && item.beats?.[0]?.at === 0 &&
      /^show the surprising outcome$/i.test(item.beats[0].label));
    if (!pattern) throw Error('Pattern Atlas did not return a supported payoff-first opening.');
    // The peer supplies the opening beat; boundaries come from the reviewed sample.
    segments = [sampleBeats.payoff, sampleBeats.setup, sampleBeats.change];
    byId('pattern').textContent = pattern.name;
    byId('beat').textContent = 'Opening beat returned by Pattern Atlas: ' + pattern.beats[0].label;
    byId('change').textContent = 'Move “A clear desk” from 0:06 to the opening. Then play the setup and the change that got us there.';
    byId('peer').href = peer.origin;
    byId('plan').hidden = false;
    status.textContent = 'Pattern Atlas replied. Preview the proposed edit.';
  } catch (error) {
    status.textContent = error.message || 'Pattern Atlas could not answer. Try again.';
    suggest.disabled = false;
  } finally {
    clearTimeout(deadline);
    bridge?.dispose();
  }
});

preview.onclick = async () => {
  if (!segments || previewUrl) return;
  original.pause();
  preview.disabled = true;
  status.textContent = 'Rendering the suggested edit in your browser…';
  let encoder;
  let deadline;
  try {
    const {FFmpeg} = await import('./vendor/ffmpeg/index.js');
    encoder = new FFmpeg();
    deadline = setTimeout(() => encoder.terminate(), 60000);
    await encoder.load({
      coreURL: new URL('./vendor/core/ffmpeg-core.js', import.meta.url).href,
      wasmURL: new URL('./vendor/core/ffmpeg-core.wasm', import.meta.url).href,
    });
    const response = await fetch(sample, {signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw Error('The sample media could not be loaded.');
    await encoder.writeFile('source.mp4', new Uint8Array(await response.arrayBuffer()));
    const filters = exportFilter(segments) + ';' + exportAudioFilter(segments);
    const code = await encoder.exec(['-i', 'source.mp4', '-filter_complex', filters, '-map', '[outv]', '-map', '[outa]',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', 'edited.mp4']);
    if (code !== 0) throw Error('The sample edit could not be rendered.');
    previewUrl = URL.createObjectURL(new Blob([await encoder.readFile('edited.mp4')], {type: 'video/mp4'}));
    edited.src = previewUrl;
    byId('edited-wrap').hidden = false;
    approve.disabled = false;
    status.textContent = 'Compare the two Reels, then approve the edit to export it.';
  } catch (error) {
    preview.disabled = false;
    status.textContent = error.message || 'The preview failed. Try building it again.';
  } finally {
    clearTimeout(deadline);
    encoder?.terminate();
  }
};

approve.onclick = () => {
  if (!previewUrl) return;
  download.href = previewUrl;
  download.hidden = false;
  undo.hidden = false;
  approve.disabled = true;
  status.textContent = 'Edit approved. Your MP4 is ready to export.';
};
undo.onclick = () => {
  download.removeAttribute('href');
  download.hidden = true;
  undo.hidden = true;
  approve.disabled = false;
  status.textContent = 'Approval undone. You can still compare the previews.';
};

status.textContent = '';
suggest.disabled = false;
