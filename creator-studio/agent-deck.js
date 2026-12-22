// Live agent deck: a map of this site's agent network that lights up as the
// runtime's trace reports each agent, website tool and partner site at work.
// Nodes come from the published network file, so the map follows the HOCON.

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pretty = name => String(name).replace(/^website_/, '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function describeNetwork(network, manifest) {
  const agents = new Map((network?.tools || []).map(tool => [tool.name, tool]));
  const front = manifest?.networks?.[0]?.front_man || network?.tools?.[0]?.name;
  const frontSpec = agents.get(front);
  if (!frontSpec) return null;
  const isUrl = name => /^https?:\/\//.test(name);
  const specialists = (frontSpec.tools || []).filter(name => agents.has(name) && !name.startsWith('website_'));
  const website = new Set();
  const peers = new Map();
  for (const spec of agents.values()) {
    for (const name of spec.tools || []) {
      if (name.startsWith('website_')) website.add(name);
      else if (isUrl(name)) peers.set(name, network.link_labels?.[name] || new URL(name).hostname);
    }
  }
  return {
    front: {id: front, label: pretty(front.replace(/^studio_/, ''))},
    specialists: specialists.map(id => ({id, label: pretty(id), description: agents.get(id)?.function?.description || ''})),
    website: [...website].map(id => ({id, label: pretty(id)})),
    peers: [...peers].map(([url, label]) => ({id: url, origin: new URL(url).origin, label})),
  };
}

export async function mountAgentDeck({engine, host, networkUrl, manifestUrl, input, send}) {
  const [network, manifest] = await Promise.all([networkUrl, manifestUrl].map(url =>
    fetch(url, {cache: 'no-store'}).then(r => (r.ok ? r.json() : null)).catch(() => null)));
  const map = describeNetwork(network, manifest);
  if (!map || !engine?.trace) return null;

  const deck = el('section', 'agent-deck');
  deck.setAttribute('aria-label', 'Live agent network');
  const head = el('div', 'agent-deck-head');
  const title = el('div', 'agent-deck-title');
  title.append(el('span', 'agent-deck-dot'), el('strong', '', 'Live agent network'));
  const status = el('p', 'agent-deck-status', 'Idle. Ask a question to watch the agents work.');
  status.setAttribute('role', 'status');
  const stats = el('p', 'agent-deck-stats');
  head.append(title, status, stats);

  const board = el('div', 'agent-deck-board');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('agent-deck-wires');
  svg.setAttribute('aria-hidden', 'true');
  const nodes = new Map();
  const column = (heading, items, kind) => {
    const col = el('div', 'agent-deck-col');
    col.append(el('p', 'agent-deck-col-title', heading));
    for (const item of items) {
      const node = el('div', `agent-node ${kind}`);
      node.dataset.state = 'idle';
      node.title = item.description || item.id;
      node.append(el('span', 'agent-node-pulse'), el('span', 'agent-node-label', item.label));
      col.append(node);
      nodes.set(item.id, node);
      if (item.origin) nodes.set(item.origin, node);
    }
    return col;
  };
  const you = {id: '__you', label: 'You'};
  board.append(svg,
    column('Visitor', [you], 'is-you'),
    column('Director', [map.front], 'is-front'),
    column('Specialists', map.specialists, 'is-agent'),
    column('Site tools & partners', [...map.website, ...map.peers.map(p => ({...p, label: `${p.label} ↗`}))], 'is-tool'));
  for (const peer of map.peers) nodes.get(peer.id)?.classList.add('is-peer');

  const chips = el('div', 'agent-deck-chips');
  for (const query of (manifest?.networks?.[0]?.sample_queries || []).slice(0, 4)) {
    const chip = el('button', 'agent-chip', query);
    chip.type = 'button';
    chip.addEventListener('click', () => { if (input) { input.value = query; send?.(); } });
    chips.append(chip);
  }
  deck.append(head, board, chips);
  host.before(deck);

  // Wires: from each caller to what it can call, redrawn on resize.
  const links = [['__you', map.front.id], ...map.specialists.map(s => [map.front.id, s.id])];
  for (const spec of network.tools) {
    for (const target of spec.tools || []) {
      if (target.startsWith('website_') || /^https?:/.test(target)) links.push([spec.name, target]);
    }
  }
  const wires = new Map();
  for (const [from, to] of links) {
    if (!nodes.has(from) || !nodes.has(to)) continue;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.classList.add('agent-wire');
    svg.append(path);
    wires.set(`${from}>${to}`, {path, from, to});
  }
  const layout = () => {
    const box = board.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    for (const {path, from, to} of wires.values()) {
      const a = nodes.get(from).getBoundingClientRect();
      const b = nodes.get(to).getBoundingClientRect();
      const x1 = a.right - box.left, y1 = a.top + a.height / 2 - box.top;
      const x2 = b.left - box.left, y2 = b.top + b.height / 2 - box.top;
      const dx = Math.max(24, (x2 - x1) / 2);
      path.setAttribute('d', `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`);
    }
  };
  new ResizeObserver(layout).observe(board);
  requestAnimationFrame(layout);

  // Run state, rebuilt from trace events.
  const spanAgent = new Map();
  let run = null;
  const setState = (id, state) => {
    const node = nodes.get(id);
    if (!node || node.dataset.state === state) return;
    if (state === 'done' && node.dataset.state === 'idle') return;
    node.dataset.state = state;
    if (state === 'active' && !reduced.matches && node.animate) {
      node.animate([{transform: 'scale(1)'}, {transform: 'scale(1.06)'}, {transform: 'scale(1)'}],
        {duration: 420, easing: 'cubic-bezier(.16,1,.3,1)'});
    }
  };
  const fire = (from, to) => {
    const wire = wires.get(`${from}>${to}`);
    if (!wire) return;
    wire.path.classList.remove('is-firing');
    void wire.path.getBoundingClientRect();
    wire.path.classList.add('is-firing', 'is-used');
  };
  const callerOf = ev => spanAgent.get(ev.parent);
  // The runtime reports a partner as its host ("site.example"), the deck keeps origins.
  const samePeer = (p, where) => Boolean(where) && (p.origin === where || new URL(p.origin).host === where);
  const say = text => { status.textContent = text; };
  // Streamed preview of the director's answer. The runtime renders the final,
  // cleaned answer when the turn ends, so the preview is removed then.
  const msgs = host.querySelector('#ns-msgs');
  let preview = null, previewText = '', previewSpan = null;
  const clearPreview = () => { preview?.remove(); preview = null; previewText = ''; previewSpan = null; };
  const showChunk = (span, chunk) => {
    if (!msgs) return;
    if (span !== previewSpan) { clearPreview(); previewSpan = span; }
    previewText += chunk;
    const lead = previewText.trimStart();
    if (!lead || /^[{[<`]/.test(lead)) return;
    if (!preview) {
      preview = el('div', 'ns-msg bot ns-streaming');
      preview.setAttribute('aria-hidden', 'true');
      msgs.append(preview);
    }
    preview.textContent = lead;
    msgs.scrollTop = msgs.scrollHeight;
  };
  const finish = () => {
    clearPreview();
    if (!run) return;
    const seconds = ((performance.now() - run.started) / 1000).toFixed(1);
    stats.textContent = `${run.agents.size} agent${run.agents.size === 1 ? '' : 's'} · ${run.tools} site tool call${run.tools === 1 ? '' : 's'} · ${run.peers} partner call${run.peers === 1 ? '' : 's'} · ${run.models} model call${run.models === 1 ? '' : 's'} · ${seconds}s`;
    for (const node of nodes.values()) if (node.dataset.state === 'active' || node.dataset.state === 'thinking') node.dataset.state = 'done';
    deck.classList.remove('is-running');
    say('Done. Hover a node to see what it is for.');
    run = null;
  };

  engine.trace.addEventListener('event', event => {
    const ev = event.detail || {};
    if (ev.kind === 'run' && ev.phase === 'start') {
      run = {started: performance.now(), agents: new Set(), tools: 0, peers: 0, models: 0};
      spanAgent.clear();
      for (const node of nodes.values()) node.dataset.state = 'idle';
      for (const wire of wires.values()) wire.path.classList.remove('is-used', 'is-firing');
      deck.classList.add('is-running');
      stats.textContent = '';
      setState('__you', 'done');
      fire('__you', map.front.id);
      say('Reading your question…');
      return;
    }
    if (!run) return;
    if (ev.kind === 'run' && ev.phase === 'end') return finish();
    if (ev.kind === 'agent' && ev.phase === 'start') {
      spanAgent.set(ev.id, ev.agent);
      if (ev.isTopFrontMan) run.frontSpan = ev.id;
      else clearPreview();
      run.agents.add(ev.agent);
      setState(ev.agent, 'active');
      if (ev.agent !== map.front.id) say(`${pretty(ev.agent)} is on it…`);
    } else if (ev.kind === 'agent' && ev.phase === 'end') {
      setState(ev.agent, 'done');
    } else if (ev.kind === 'model_call' && ev.phase === 'start') {
      run.models++;
      const agent = spanAgent.get(ev.parent);
      if (agent) setState(agent, 'thinking');
      if (agent === map.front.id) say('Director is thinking…');
    } else if (ev.kind === 'model_call' && ev.phase === 'update' && typeof ev.streamChunk === 'string') {
      if (spanAgent.get(ev.parent) === map.front.id && ev.parent === run.frontSpan) showChunk(ev.id, ev.streamChunk);
    } else if (ev.kind === 'model_call' && ev.phase === 'end') {
      const agent = spanAgent.get(ev.parent);
      if (agent) setState(agent, 'active');
    } else if (ev.kind === 'tool' && ev.phase === 'start') {
      clearPreview();
      const caller = callerOf(ev);
      spanAgent.set(ev.id, caller);
      // The runtime labels partner tools "remote network"; partner calls are
      // counted once, at their remote_call span below.
      const target = nodes.has(ev.tool) ? ev.tool : map.peers.find(p => /remote/.test(ev.toolKind || '') && ev.tool && (p.id.includes(ev.tool) || ev.tool.includes(p.id)))?.id;
      if (target) {
        fire(caller, target);
        if (map.peers.some(p => p.id === target)) {
          setState(target, 'active');
          say(`Talking to ${map.peers.find(p => p.id === target).label}, a separate agentic site…`);
        }
        if (ev.tool.startsWith('website_')) {
          run.tools++;
          setState(target, 'active');
          say(`${pretty(caller || 'agent')} is reading ${pretty(ev.tool).toLowerCase()} from this page…`);
        }
      }
    } else if (ev.kind === 'tool' && ev.phase === 'end') {
      if (ev.tool?.startsWith('website_')) setState(ev.tool, 'done');
    } else if ((ev.kind === 'remote_call' || ev.kind === 'remote_fetch') && ev.phase === 'start') {
      const peer = map.peers.find(p => samePeer(p, ev.peerOrigin) || ev.url?.startsWith?.(p.origin));
      if (ev.kind === 'remote_call') {
        run.peers++;
        const caller = callerOf(ev);
        if (peer && caller) fire(caller, peer.id);
      }
      if (peer) {
        setState(peer.id, 'active');
        say(`Talking to ${peer.label}, a separate agentic site…`);
      }
    } else if ((ev.kind === 'remote_call' || ev.kind === 'remote_fetch') && ev.phase === 'end') {
      const peer = map.peers.find(p => samePeer(p, ev.peerOrigin));
      if (peer) setState(peer.id, 'done');
      // Let the Story structure step pick up the partner's suggested pattern.
      if (ev.kind === 'remote_call' && /\/pattern_atlas$/.test(peer?.id || '') && ev.status !== 'error' && typeof ev.responsePreview === 'string') {
        document.dispatchEvent(new CustomEvent('cutline-atlas-answer', {detail: {text: ev.responsePreview}}));
      }
    }
  });
  return deck;
}
