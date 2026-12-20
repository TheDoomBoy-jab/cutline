// Reads Pattern Atlas's public pattern catalog live, through its action bridge
// (a separate agentic site). The request carries no creator data at all.
import {ActionBridgeClient} from './runtime/action-transport.js';

/** Keeps only well-formed patterns, with plain-text fields and beats in 0–1 order. */
export function cleanPatterns(list) {
  if (!Array.isArray(list)) return [];
  const text = (value, max) => (typeof value === 'string' ? value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max) : '');
  const out = [];
  for (const p of list.slice(0, 24)) {
    const id = text(p?.id, 60);
    const name = text(p?.name, 80);
    if (!/^[a-z0-9-]+$/.test(id) || !name || !Array.isArray(p?.beats)) continue;
    const beats = p.beats.slice(0, 12).map(b => ({at: Number(b?.at), label: text(b?.label, 90)}))
      .filter(b => Number.isFinite(b.at) && b.at >= 0 && b.at <= 1 && b.label)
      .sort((a, b) => a.at - b.at);
    if (beats.length < 2) continue;
    out.push({id, name, description: text(p.description, 240), beats});
  }
  return out;
}

export async function fetchAtlasPatterns({timeoutMs = 15000} = {}) {
  const response = await fetch(new URL('./config.json', import.meta.url), {signal: AbortSignal.timeout(8000)});
  if (!response.ok) throw Error('Could not load Cutline’s partner settings.');
  const config = await response.json();
  const peer = new URL(config.peerNetworkUrl);
  if (peer.protocol !== 'https:' || peer.origin === location.origin) throw Error('Pattern Atlas needs its own HTTPS site.');
  const bridge = new ActionBridgeClient(new URL('/bridge/action-bridge.html', peer).href, 'Pattern Atlas');
  const deadline = setTimeout(() => bridge.dispose(), timeoutMs);
  try {
    await bridge.connect();
    const result = await bridge.request('execute', {name: 'list_patterns', args: {}, requestId: crypto.randomUUID()});
    const patterns = cleanPatterns(result?.patterns);
    if (!patterns.length) throw Error('Pattern Atlas answered without any usable patterns.');
    return {patterns, origin: peer.origin};
  } finally {
    clearTimeout(deadline);
    bridge.dispose();
  }
}
