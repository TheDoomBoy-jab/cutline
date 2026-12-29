// Cutline's touches on the standard agentic-web chat, applied from outside the
// runtime so runtime/ stays an unmodified copy of the reference.

export function polishChat(root, config) {
  const input = root.querySelector('#ns-input');
  if (input) {
    // The runtime restores its own idle placeholder after each turn; keep Cutline's wording.
    const ours = 'Ask about your edit…';
    const fix = () => { if (/^Type a request/.test(input.placeholder)) input.placeholder = ours; };
    fix();
    new MutationObserver(fix).observe(input, {attributes: true, attributeFilter: ['placeholder']});
  }
  const greeting = root.querySelector('#ns-msgs .ns-msg.bot');
  if (greeting && /web of agents in action/.test(greeting.textContent)) {
    greeting.textContent = greeting.textContent.replace(/Ask me anything to see the web of agents in action\.?/,
      'I can read your local findings, check your series notes and, with your OK, ask Pattern Atlas for a story structure, Lingo Bridge to adapt your captions for another language, or a brand to check your edit on Brand Desk.');
  }
  addLocalModelButton(root, config?.localModel);
}

// Fills the standard settings form for an Ollama server on this device and saves it.
function addLocalModelButton(root, local) {
  const actions = root.querySelector('.ns-start-actions');
  if (!actions || !local?.router || !local?.model || root.querySelector('#cutline-local-model')) return;
  const or = document.createElement('span');
  or.className = 'ns-or';
  or.textContent = 'or';
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'cutline-local-model';
  button.textContent = local.label || 'Use a model on this device';
  const hint = document.createElement('div');
  hint.className = 'ns-hint';
  hint.hidden = true;
  actions.append(or, button);
  actions.after(hint);
  const set = (selector, value) => {
    const field = root.querySelector(selector);
    if (!field) return false;
    field.value = value;
    field.dispatchEvent(new Event('input', {bubbles: true}));
    field.dispatchEvent(new Event('change', {bubbles: true}));
    return true;
  };
  button.addEventListener('click', async () => {
    button.disabled = true;
    hint.hidden = true;
    try {
      const list = await fetch(local.router.replace(/\/$/, '') + '/models', {signal: AbortSignal.timeout(4000)})
        .then(r => (r.ok ? r.json() : null)).catch(() => null);
      const names = (list?.data || []).map(m => m.id);
      if (!list) throw Error(`Start Ollama and allow this site's origin (OLLAMA_ORIGINS=${location.origin}).`);
      if (!names.includes(local.model)) throw Error(`Run "ollama pull ${local.model}" first.`);
      root.querySelector('.ns-settings-advanced')?.setAttribute('open', '');
      set('#ns-router', local.router);
      set('#ns-key', 'ollama');
      set('#ns-model', local.model);
      set('#ns-profile-name', 'This device (Ollama)');
      root.querySelector('#ns-apply')?.click();
    } catch (error) {
      hint.textContent = error.message;
      hint.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
}
