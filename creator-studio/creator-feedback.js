// Renders the "What creators said" section from creator-feedback.json.
// Only creators with consent === true are named. Everything is paraphrased
// except `comments`, which are public YouTube comments copied word for word.

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

// An optional titled block: keeps only complete items, or null when none are left.
function block(data, fallbackTitle, readItem) {
  const items = (Array.isArray(data?.items) ? data.items : []).map(readItem).filter(Boolean);
  return items.length ? { title: clean(data.title) || fallbackTitle, note: clean(data.note), items } : null;
}

export function feedbackModel(data) {
  const themes = (Array.isArray(data?.themes) ? data.themes : [])
    .filter((t) => t && typeof t.label === 'string' && typeof t.text === 'string' && t.label.trim() && t.text.trim())
    .map((t) => ({ label: t.label.trim(), text: t.text.trim(), by: Array.isArray(t.by) ? t.by.map((h) => String(h).replace(/^@/, '')) : null }));
  const named = (Array.isArray(data?.creators) ? data.creators : [])
    .filter((c) => c && c.consent === true && typeof c.handle === 'string' && /^[A-Za-z0-9._]{1,30}$/.test(c.handle.replace(/^@/, '')))
    .map((c) => c.handle.replace(/^@/, ''));
  const count = Number.isInteger(data?.creatorCount) && data.creatorCount > 0 ? data.creatorCount : named.length;
  // A theme credits only the consenting creators it lists in `by`; without `by` it credits everyone.
  for (const t of themes) t.by = t.by ? t.by.filter((h) => named.includes(h)) : null;
  const trialData = data?.trial && typeof data.trial === 'object' ? data.trial : null;
  const results = (Array.isArray(trialData?.results) ? trialData.results : [])
    .filter((r) => r && typeof r.value === 'string' && typeof r.label === 'string' && r.value.trim() && r.label.trim())
    .map((r) => ({ value: r.value.trim(), label: r.label.trim(), by: typeof r.by === 'string' ? r.by.replace(/^@/, '') : '' }))
    // A self-reported number is shown only with a consenting creator's name on it.
    .filter((r) => named.includes(r.by));
  const trial = results.length
    ? { title: String(trialData.title || 'What they cut'), note: String(trialData.note || ''), results }
    : null;
  const comments = block(data?.comments, 'Comments', (c) => clean(c) || null);
  if (comments) {
    comments.url = /^https:\/\//.test(clean(data.comments.url)) ? clean(data.comments.url) : '';
    comments.linkLabel = clean(data.comments.linkLabel) || 'See the source';
  }
  const requests = block(data?.requests, 'What visitors asked us to improve', (r) => {
    const item = { label: clean(r?.label), text: clean(r?.text), status: clean(r?.status), by: clean(r?.by) };
    return item.label && item.text && item.status ? item : null;
  });
  const reach = block(data?.reach, 'Who has seen it', (r) => {
    const item = { value: clean(r?.value), label: clean(r?.label) };
    return item.value && item.label ? item : null;
  });
  return {
    title: String(data?.title || 'What creators said'),
    intro: String(data?.intro || ''),
    count,
    named,
    themes,
    trial,
    comments,
    requests,
    reach,
  };
}

// Facts come from the site's own files and controls, so they cannot drift:
// agents and site tools from the network file, partners from the manifest,
// persona counts from the simulator's population control.
export function buildFacts({ network, manifest, populations } = {}) {
  const names = (Array.isArray(network?.tools) ? network.tools : []).map((t) => String(t?.name || ''));
  const siteTools = names.filter((n) => n.startsWith('website_')).length;
  const agents = names.filter((n) => n && !n.startsWith('website_')).length;
  const partners = Array.isArray(manifest?.allowed_peers) ? manifest.allowed_peers.length : 0;
  const pops = (populations || []).map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
  const facts = [];
  if (pops.length) {
    const fmt = (n) => n.toLocaleString('en-US');
    facts.push({ value: pops.length > 1 ? `${fmt(pops[0])} to ${fmt(pops.at(-1))}` : fmt(pops[0]), label: 'simulated viewers per test' });
  }
  if (agents) facts.push({ value: String(agents), label: 'AI agents in the assistant' });
  if (siteTools) facts.push({ value: String(siteTools), label: 'site tools they can call' });
  if (partners) facts.push({ value: String(partners), label: partners === 1 ? 'partner agentic site' : 'partner agentic sites' });
  return facts;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

// A titled group with an optional note under it.
function group(mount, headingId, name, { title, note }, list) {
  const box = el('div', `creator-feedback-block creator-feedback-${name}`);
  const h = el('h3', 'creator-feedback-block-title', title);
  h.id = `${headingId}-${name}`;
  box.setAttribute('role', 'group');
  box.setAttribute('aria-labelledby', h.id);
  box.append(h, list);
  if (note) box.append(el('p', 'creator-feedback-source', note));
  mount.append(box);
  return box;
}

export function renderFeedback(mount, model) {
  if (!model.themes.length) { mount.hidden = true; return; }
  mount.textContent = '';
  // On its own page the section title is the page's h1.
  const heading = el(mount.dataset.headingLevel === '1' ? 'h1' : 'h2', 'creator-feedback-title', model.title);
  heading.id = `${mount.id || 'creator-feedback'}-heading`;
  mount.setAttribute('aria-labelledby', heading.id);
  const head = el('div', 'creator-feedback-head');
  head.append(heading);
  // The bubble repeats a fact from the data (how many creators tried it), never a quote.
  if (model.count) head.append(el('p', 'creator-feedback-burst', `${model.count} creators tried it`));
  mount.append(head);
  if (model.intro) mount.append(el('p', 'creator-feedback-intro', model.intro));
  const who = model.named.length
    ? `${model.count} creators: ${model.named.map((h) => '@' + h).join(', ')}`
    : `${model.count} creators who tried the studio`;
  const list = el('ul', 'creator-feedback-list');
  for (const t of model.themes) {
    const li = el('li', 'creator-feedback-item');
    const quote = el('blockquote', 'creator-feedback-quote', t.text);
    const credit = t.by?.length
      ? (t.by.length === 1 ? '@' + t.by[0] : `${t.by.length} creators: ${t.by.map((h) => '@' + h).join(', ')}`)
      : who;
    li.append(el('strong', 'creator-feedback-label', t.label), quote, el('span', 'creator-feedback-tag', `Paraphrased · ${credit}`));
    list.append(li);
  }
  mount.append(list);
  if (model.trial) {
    const box = el('div', 'creator-feedback-trial');
    const title = el('h3', 'creator-feedback-trial-title', model.trial.title);
    title.id = `${heading.id}-trial`;
    box.setAttribute('role', 'group');
    box.setAttribute('aria-labelledby', title.id);
    box.append(title);
    const results = el('ul', 'creator-feedback-results');
    for (const r of model.trial.results) {
      const li = el('li', '');
      li.append(el('b', '', r.value), el('span', '', r.label), el('span', 'creator-feedback-tag', `Self-reported · @${r.by}`));
      results.append(li);
    }
    box.append(results);
    if (model.trial.note) box.append(el('p', 'creator-feedback-source', model.trial.note));
    mount.append(box);
  }
  if (model.comments) {
    const list = el('ul', 'creator-feedback-comments-list');
    for (const text of model.comments.items) {
      const li = el('li', '');
      li.append(el('blockquote', 'creator-feedback-quote', `“${text}”`));
      list.append(li);
    }
    const box = group(mount, heading.id, 'comments', model.comments, list);
    if (model.comments.url) {
      const link = el('a', 'creator-feedback-link', model.comments.linkLabel);
      link.href = model.comments.url;
      link.target = '_blank';
      link.rel = 'noopener';
      box.append(link);
    }
  }
  if (model.requests) {
    const list = el('ul', 'creator-feedback-requests-list');
    for (const r of model.requests.items) {
      const li = el('li', '');
      li.append(el('strong', '', r.label), el('span', '', r.text), el('span', 'creator-feedback-tag', r.by ? `${r.status} · ${r.by}` : r.status));
      list.append(li);
    }
    group(mount, heading.id, 'requests', model.requests, list);
  }
  if (model.reach) {
    const list = el('ul', 'creator-feedback-reach-list');
    for (const r of model.reach.items) {
      const li = el('li', '');
      li.append(el('b', '', r.value), el('span', '', r.label));
      list.append(li);
    }
    group(mount, heading.id, 'reach', model.reach, list);
  }
  if (model.facts?.length) {
    const facts = el('ul', 'creator-feedback-facts');
    facts.setAttribute('aria-label', 'Facts about the studio');
    for (const f of model.facts) {
      const li = el('li', '');
      li.append(el('b', '', f.value), el('span', '', f.label));
      facts.append(li);
    }
    mount.append(facts);
  }
  mount.hidden = false;
}

// Viewer counts come from the simulator's own control. The stand-alone
// creators page has no simulator, so it reads the control from the studio page.
async function simulatorPopulations() {
  const read = (doc) => [...doc.querySelectorAll('#sim-count option')].map((o) => o.value);
  const here = read(document);
  if (here.length) return here;
  try {
    const res = await fetch(new URL('./index.html', import.meta.url), { cache: 'no-cache' });
    return res.ok ? read(new DOMParser().parseFromString(await res.text(), 'text/html')) : [];
  } catch {
    return [];
  }
}

export async function mountCreatorFeedback(root = document) {
  const mounts = [...root.querySelectorAll('[data-creator-feedback]')];
  if (!mounts.length) return;
  try {
    const res = await fetch(new URL('./creator-feedback.json', import.meta.url), { cache: 'no-cache' });
    if (!res.ok) throw new Error(String(res.status));
    const model = feedbackModel(await res.json());
    const json = (url) => fetch(new URL(url, import.meta.url), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const [network, manifest] = await Promise.all([json('./cutline_studio.network.json'), json('./agent-manifest.json')]);
    const populations = await simulatorPopulations();
    model.facts = buildFacts({ network, manifest, populations });
    for (const m of mounts) renderFeedback(m, model);
  } catch {
    for (const m of mounts) m.hidden = true;
  }
}

if (typeof document !== 'undefined') mountCreatorFeedback();
