// Renders the "What creators said" section from creator-feedback.json.
// Only creators with consent === true are named; nothing here is a quote.

export function feedbackModel(data) {
  const themes = (Array.isArray(data?.themes) ? data.themes : [])
    .filter((t) => t && typeof t.label === 'string' && typeof t.text === 'string' && t.label.trim() && t.text.trim())
    .map((t) => ({ label: t.label.trim(), text: t.text.trim() }));
  const named = (Array.isArray(data?.creators) ? data.creators : [])
    .filter((c) => c && c.consent === true && typeof c.handle === 'string' && /^[A-Za-z0-9._]{1,30}$/.test(c.handle.replace(/^@/, '')))
    .map((c) => c.handle.replace(/^@/, ''));
  const count = Number.isInteger(data?.creatorCount) && data.creatorCount > 0 ? data.creatorCount : named.length;
  return {
    title: String(data?.title || 'What creators said'),
    intro: String(data?.intro || ''),
    count,
    named,
    themes,
  };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function renderFeedback(mount, model) {
  if (!model.themes.length) { mount.hidden = true; return; }
  mount.textContent = '';
  const heading = el('h2', 'creator-feedback-title', model.title);
  heading.id = `${mount.id || 'creator-feedback'}-heading`;
  mount.setAttribute('aria-labelledby', heading.id);
  mount.append(heading);
  if (model.intro) mount.append(el('p', 'creator-feedback-intro', model.intro));
  const list = el('ul', 'creator-feedback-list');
  for (const t of model.themes) {
    const li = el('li', 'creator-feedback-item');
    li.append(el('strong', '', t.label), el('span', '', t.text));
    list.append(li);
  }
  mount.append(list);
  const who = model.named.length
    ? `From ${model.count} creators, including ${model.named.map((h) => '@' + h).join(', ')}.`
    : `From ${model.count} creators who tried the studio.`;
  mount.append(el('p', 'creator-feedback-source', who));
  mount.hidden = false;
}

export async function mountCreatorFeedback(root = document) {
  const mounts = [...root.querySelectorAll('[data-creator-feedback]')];
  if (!mounts.length) return;
  try {
    const res = await fetch(new URL('./creator-feedback.json', import.meta.url), { cache: 'no-cache' });
    if (!res.ok) throw new Error(String(res.status));
    const model = feedbackModel(await res.json());
    for (const m of mounts) renderFeedback(m, model);
  } catch {
    for (const m of mounts) m.hidden = true;
  }
}

if (typeof document !== 'undefined') mountCreatorFeedback();
