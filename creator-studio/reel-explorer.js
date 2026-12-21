// "My Explorer": Insights laid out like a file explorer.
//   My Explorer / @account / Reel / file
// Every connected account is a folder, every Reel on it is a folder, and each
// insight (what to try next, numbers, history, similar Reels) is a file.
// Connection settings live in their own "Connections" folder instead of
// sitting on top of every report.
//
// Data comes from account-reels.js (accounts + Reels) and the reports are drawn
// by live-insights.js / reel-dashboard.js into their usual elements; this module
// only moves those elements into the open "file" and back.
import {getExplorerState, openReel, setTracked, disconnectAccountById} from './account-reels.js';

const $ = id => document.getElementById(id);
const main = $('explorer-main');
const tree = $('explorer-tree');
const pathBar = $('explorer-path');
const back = $('explorer-back');
const search = $('explorer-search');
const count = $('explorer-count');
const stash = $('explorer-panes');
const vaultContent = $('vault-content');
const result = $('live-insights-result');
const insightsForm = $('live-insights-form');

const ROOT = 'My Explorer';
const SETTINGS = '__connections';
const ADD = '__add';

// Elements that live in the stash and are shown inside an open file.
const movable = ['reel-vault', 'live-insights-form', 'explorer-publish', 'live-insights-status', 'live-insights-result', 'account-reels-direct']
  .map(id => $(id)).filter(Boolean);

const REEL_FILES = [
  {id:'next', name:'What to try next', ext:'note', hint:'Ideas for your next edit'},
  {id:'numbers', name:'Views & engagement', ext:'sheet', hint:'Views, reach, likes, saves, watch time'},
  {id:'history', name:'Performance over time', ext:'chart', hint:'How the numbers moved while tracked'},
  {id:'similar', name:'Similar public Reels', ext:'search', hint:'Compare with Reels on the same topic'},
];
const SETTINGS_FILES = [
  {id:'windsor', name:'Windsor connection', ext:'key', hint:'Your Windsor API key and vault'},
  {id:'instagram', name:'Instagram login', ext:'link', hint:'Connect accounts straight from Instagram', direct:true},
  {id:'publish', name:'Publish a Reel', ext:'form', hint:'Post a Reel through Windsor'},
  {id:'track-id', name:'Track a Reel by ID', ext:'form', hint:'Follow one Reel by its media ID'},
];

let state = getExplorerState();
let path = [];           // [] | [account] | [account, reel] | [account, reel, file] | [SETTINGS] | [SETTINGS, file] | [ADD]
let openedReel = '';
const expanded = new Set();

const vaultOpen = () => !vaultContent.hidden;
const accountById = id => state.accounts.find(account => account.id === id);
const reelById = id => state.reels.find(reel => reel.mediaId === id);
const reelsOf = id => state.reels.filter(reel => (reel.accountId || '') === id)
  .sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || ''));
const reelName = reel => (reel.caption || '').split('\n')[0].trim().slice(0, 80) || 'Reel ' + reel.publishedDate;
const views = value => Number.isFinite(value) ? value.toLocaleString() + ' views' : 'No views yet';
const safeLink = value => /^https:\/\/(www\.)?instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(value || '') ? value : '';
const safeImage = value => typeof value === 'string' && /^https:\/\/.+/.test(value) ? value : '';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(kind, ext) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 64 52');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'ex-icon ex-icon-' + kind);
  if (kind === 'file') {
    svg.setAttribute('viewBox', '0 0 52 64');
    svg.innerHTML = '<path class="ex-paper" d="M6 3h28l15 15v40a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z"/><path class="ex-fold" d="M34 3v15h15"/>' +
      '<rect class="ex-tag ex-tag-' + ext + '" x="3" y="38" width="46" height="14"/>';
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('x', '26'); label.setAttribute('y', '49'); label.setAttribute('text-anchor', 'middle');
    label.setAttribute('class', 'ex-tag-text');
    label.textContent = ext.toUpperCase();
    svg.append(label);
  } else {
    svg.innerHTML = '<path class="ex-folder-back" d="M3 8a4 4 0 0 1 4-4h16l6 6h28a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z"/>' +
      '<path class="ex-folder-front" d="M3 18h58v28a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z"/>' +
      (kind === 'add' ? '<path class="ex-plus" d="M32 24v20M22 34h20"/>' : '') +
      (kind === 'gear' ? '<circle class="ex-plus" cx="32" cy="34" r="7"/><path class="ex-plus" d="M32 22v4M32 42v4M20 34h4M40 34h4"/>' : '');
  }
  return svg;
}

// A tile in the main pane: folder or file.
function tile({kind = 'folder', ext = '', name, sub = '', thumb = '', onOpen, href, label}) {
  const node = href ? el('a', 'ex-item') : el('button', 'ex-item');
  if (href) { node.href = href; node.target = '_blank'; node.rel = 'noopener'; }
  else { node.type = 'button'; node.addEventListener('click', onOpen); }
  node.dataset.kind = kind;
  node.dataset.search = (name + ' ' + sub).toLowerCase();
  if (label) node.setAttribute('aria-label', label);
  const art = el('span', 'ex-art');
  art.append(icon(kind, ext));
  if (thumb) {
    const img = document.createElement('img');
    img.className = 'ex-thumb';
    img.src = thumb; img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => img.remove());
    art.append(img);
  }
  node.append(art, el('span', 'ex-name', name + (ext ? '.' + ext : '')));
  if (sub) node.append(el('span', 'ex-sub', sub));
  return node;
}

function go(next) {
  path = next;
  if (next[0] && next[0] !== SETTINGS && next[0] !== ADD) expanded.add(next[0]);
  search.value = '';
  draw();
  main.focus({preventScroll: true});
}

function stashAll() {
  for (const node of movable) if (node.parentElement !== stash) stash.append(node);
  insightsForm.dataset.show = '';
  result.dataset.file = '';
}

// ---------- path bar + tree ----------

function crumbs() {
  const parts = [{label: ROOT, to: []}];
  const [first, second, third] = path;
  if (first === SETTINGS) {
    parts.push({label: 'Connections', to: [SETTINGS]});
    if (second) parts.push({label: SETTINGS_FILES.find(file => file.id === second)?.name || second, to: path});
  } else if (first === ADD) {
    parts.push({label: 'Add an account', to: [ADD]});
  } else if (first !== undefined) {
    parts.push({label: accountById(first)?.name || 'Account', to: [first]});
    const reel = second && reelById(second);
    if (reel) parts.push({label: reelName(reel), to: [first, second]});
    if (third) parts.push({label: REEL_FILES.find(file => file.id === third)?.name || third, to: path});
  }
  pathBar.replaceChildren();
  parts.forEach((part, index) => {
    if (index) pathBar.append(el('span', 'ex-sep', '›'));
    const last = index === parts.length - 1;
    const crumb = el('button', 'ex-crumb', part.label);
    crumb.type = 'button';
    if (last) crumb.setAttribute('aria-current', 'location');
    else crumb.addEventListener('click', () => go(part.to));
    pathBar.append(crumb);
  });
  back.disabled = !path.length;
}

function treeRow(label, to, depth, {toggle, open, kind = 'folder'} = {}) {
  const row = el('div', 'ex-tree-row');
  row.style.setProperty('--depth', depth);
  if (toggle) {
    const twist = el('button', 'ex-twist', open ? '▾' : '▸');
    twist.type = 'button';
    twist.setAttribute('aria-label', (open ? 'Collapse ' : 'Expand ') + label);
    twist.setAttribute('aria-expanded', String(open));
    twist.addEventListener('click', toggle);
    row.append(twist);
  } else row.append(el('span', 'ex-twist-gap'));
  const link = el('button', 'ex-tree-link');
  link.type = 'button';
  link.dataset.kind = kind;
  link.append(el('span', 'ex-tree-icon'), el('span', 'ex-tree-label', label));
  const key = JSON.stringify;
  const here = key(to) === key(path) || (to.length === 2 && path.length === 3 && key(to) === key(path.slice(0, 2))) ||
    (to.length === 1 && [SETTINGS, ADD].includes(to[0]) && path[0] === to[0]);
  if (here) link.setAttribute('aria-current', 'true');
  link.addEventListener('click', () => go(to));
  row.append(link);
  return row;
}

function drawTree() {
  tree.replaceChildren(treeRow(ROOT, [], 0));
  if (vaultOpen()) {
    for (const account of state.accounts) {
      const open = expanded.has(account.id);
      tree.append(treeRow(account.name, [account.id], 1, {open, toggle: () => {
        if (open) expanded.delete(account.id); else expanded.add(account.id);
        drawTree();
      }}));
      if (open) for (const reel of reelsOf(account.id)) tree.append(treeRow(reelName(reel), [account.id, reel.mediaId], 2));
    }
    tree.append(treeRow('Add an account', [ADD], 1));
  }
  if (!document.documentElement.dataset.guest) tree.append(treeRow('Connections', [SETTINGS], 1));
}

// ---------- views ----------

function grid(items, empty) {
  const box = el('div', 'ex-grid');
  box.append(...items);
  main.append(box);
  if (!items.length && empty) main.append(el('p', 'ex-empty', empty));
  return box;
}

function rootView() {
  if (!vaultOpen()) {
    main.append(...connectSteps());
    // Guests only need the button; a half-finished sign-in still needs the vault card.
    if (document.documentElement.dataset.guest) {
      const signIn = el('button', 'button primary', 'Sign in to start');
      signIn.type = 'button';
      signIn.addEventListener('click', () => $('header-logout').click());
      main.append(signIn);
      return;
    }
    main.append($('reel-vault'));
    return grid([tile({kind: 'gear', name: 'Connections', sub: 'Sign-in and accounts', onOpen: () => go([SETTINGS])})]);
  }
  const items = state.accounts.map(account => {
    const n = reelsOf(account.id).length;
    return tile({name: account.name, sub: n + (n === 1 ? ' Reel' : ' Reels') + (account.direct && !account.connected ? ' · reconnect' : ''),
      onOpen: () => go([account.id]), label: 'Open ' + account.name + ' folder'});
  });
  items.push(tile({kind: 'add', name: 'Add an account', sub: 'Steps to connect Instagram', onOpen: () => go([ADD])}));
  items.push(tile({kind: 'gear', name: 'Connections', sub: 'Windsor, publishing, Reel IDs', onOpen: () => go([SETTINGS])}));
  if (!state.accounts.length) {
    main.append(el('p', 'ex-lead', state.windsorConnected
      ? 'Looking for your accounts… If nothing shows up, check that your Instagram account is connected in Windsor, then press Refresh.'
      : 'No accounts yet. Open "Add an account" to connect Instagram.'));
  }
  grid(items);
}

function accountView(id) {
  const account = accountById(id);
  if (!account) return go([]);
  const head = el('div', 'ex-folder-head');
  head.append(el('p', 'ex-lead', account.direct
    ? (account.connected ? 'Connected straight from Instagram.' : 'Reconnect this account to update its Insights.')
    : 'Every Reel Windsor found on this account, newest first.'));
  const actions = el('div', 'instagram-actions');
  if (account.username) {
    const profile = el('a', 'button', 'Open profile ↗');
    profile.href = 'https://www.instagram.com/' + encodeURIComponent(account.username) + '/';
    profile.target = '_blank'; profile.rel = 'noopener';
    actions.append(profile);
  }
  if (account.direct) {
    const disconnect = el('button', 'button', 'Disconnect ' + account.name);
    disconnect.type = 'button';
    disconnect.addEventListener('click', async () => {
      if (await disconnectAccountById(account.id, disconnect)) go([]);
    });
    actions.append(disconnect);
  }
  const trackedOnly = el('label', 'ex-check');
  const check = document.createElement('input');
  check.type = 'checkbox'; check.checked = main.dataset.trackedOnly === '1';
  check.addEventListener('change', () => { main.dataset.trackedOnly = check.checked ? '1' : ''; draw(); });
  trackedOnly.append(check, document.createTextNode(' Only Reels I track'));
  actions.append(trackedOnly);
  head.append(actions);
  main.append(head);
  const tracked = new Set(state.tracked);
  const reels = reelsOf(id).filter(reel => main.dataset.trackedOnly !== '1' || tracked.has(reel.mediaId));
  grid(reels.map(reel => tile({
    kind: 'reel', name: reelName(reel), thumb: safeImage(reel.thumbnailUrl),
    sub: [reel.publishedDate, views(reel.metrics?.media_views), reel.uploadedByCutline ? 'Cutline' : ''].filter(Boolean).join(' · '),
    onOpen: () => go([id, reel.mediaId]), label: 'Open Reel folder ' + reelName(reel),
  })), state.busy ? 'Loading Reels…' : 'No Reels in this period. Try "All time" in the top bar.');
  if (state.hasMore) {
    const more = el('button', 'button ex-more', 'Load more Reels');
    more.type = 'button';
    more.addEventListener('click', () => $('account-reels-more').click());
    main.append(more);
  }
}

function reelView(accountId, mediaId) {
  const reel = reelById(mediaId);
  if (!reel) return go([accountId]);
  if (openedReel !== mediaId) { openedReel = mediaId; openReel(mediaId); }
  const head = el('div', 'ex-reel-head');
  const thumb = safeImage(reel.thumbnailUrl);
  if (thumb) {
    const img = document.createElement('img');
    img.src = thumb; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.className = 'ex-reel-cover';
    img.addEventListener('error', () => img.remove());
    head.append(img);
  }
  const info = el('div', 'ex-reel-info');
  info.append(el('h3', 'ex-reel-title', reel.caption || 'Untitled Reel'));
  info.append(el('p', 'ex-sub', [reel.publishedDate, views(reel.metrics?.media_views), reel.uploadedByCutline ? 'Posted with Cutline' : ''].filter(Boolean).join(' · ')));
  const actions = el('div', 'instagram-actions');
  const track = el('label', 'ex-check');
  const check = document.createElement('input');
  check.type = 'checkbox'; check.checked = state.tracked.includes(mediaId);
  check.addEventListener('change', () => setTracked(mediaId, check.checked));
  track.append(check, document.createTextNode(' Keep tracking this Reel'));
  actions.append(track);
  info.append(actions);
  head.append(info);
  main.append(head);
  const files = REEL_FILES.map(file => tile({kind: 'file', ext: file.ext, name: file.name, sub: file.hint, onOpen: () => go([accountId, mediaId, file.id])}));
  const link = safeLink(reel.permalink);
  if (link) files.push(tile({kind: 'file', ext: 'link', name: 'Watch on Instagram', sub: 'Opens in a new tab', href: link}));
  grid(files);
}

function reelFileView(accountId, mediaId, fileId) {
  if (!reelById(mediaId)) return go([accountId]);
  if (openedReel !== mediaId) { openedReel = mediaId; openReel(mediaId); }
  result.dataset.file = fileId;
  const breakdown = result.querySelector('.reel-breakdown');
  if (breakdown && fileId === 'numbers') breakdown.open = true;
  const pane = el('div', 'ex-file');
  pane.append($('live-insights-status'), result);
  main.append(pane);
  if (result.hidden) pane.append(el('p', 'ex-empty', 'Opening this Reel… numbers appear here as soon as they arrive.'));
}

function settingsView() {
  const files = SETTINGS_FILES.filter(file => !file.direct || state.directConfigured)
    .map(file => tile({kind: 'file', ext: file.ext, name: file.name, sub: file.hint, onOpen: () => go([SETTINGS, file.id])}));
  grid(files);
}

function settingsFileView(fileId) {
  const pane = el('div', 'ex-file');
  if (fileId === 'windsor') {
    insightsForm.dataset.show = 'connection';
    pane.append($('reel-vault'));
    if (vaultOpen()) pane.append(insightsForm);
  } else if (fileId === 'track-id') {
    insightsForm.dataset.show = 'manual';
    const manual = insightsForm.querySelector('.manual-reel-lookup');
    if (manual) manual.open = true;
    pane.append(vaultOpen() ? insightsForm : el('p', 'ex-empty', 'Sign in first.'), $('live-insights-status'));
    if (!result.hidden) { result.dataset.file = 'all'; pane.append(result); }
  } else if (fileId === 'publish') {
    const publish = $('explorer-publish');
    publish.open = true;
    pane.append(vaultOpen() ? publish : el('p', 'ex-empty', 'Sign in first.'));
  } else if (fileId === 'instagram') {
    pane.append(el('p', 'ex-lead', 'Connect up to 12 Instagram Professional accounts straight from Instagram. Each one gets its own folder.'));
    pane.append($('account-reels-direct'));
  }
  main.append(pane);
}

// The one route to Instagram numbers that works today, said plainly. Direct
// Instagram login is only offered when the server really has it set up.
function connectSteps() {
  const nodes = [];
  if (!state.directConfigured) {
    nodes.push(el('p', 'ex-note', 'You can’t log in with Instagram directly here yet. Cutline reads your numbers through Windsor, a separate service. Its free plan covers one account and the last 30 days.'));
  }
  const steps = el('ol', 'ex-steps');
  if (!vaultOpen()) steps.append(el('li', '', 'Sign in to Cutline, so your connection is saved to you.'));
  const step1 = el('li');
  const windsor = el('a', '', 'Open Windsor');
  windsor.href = 'https://onboard.windsor.ai/'; windsor.target = '_blank'; windsor.rel = 'noopener';
  step1.append(windsor, document.createTextNode(' and connect your Instagram there. It has to be a Business or Creator account; personal accounts have no insights to read.'));
  steps.append(step1);
  if (!state.windsorConnected) {
    const step2 = el('li');
    if (vaultOpen()) {
      const key = el('button', 'ex-inline', 'Save your Windsor API key');
      key.type = 'button';
      key.addEventListener('click', () => go([SETTINGS, 'windsor']));
      step2.append(key, document.createTextNode(' in Cutline (only once).'));
    } else step2.textContent = 'Paste your Windsor API key into Cutline (only once).';
    steps.append(step2);
  }
  steps.append(el('li', '', 'Press Refresh. Each account shows up as a folder with its Reels.'));
  nodes.push(steps);
  if (!vaultOpen()) nodes.push(el('p', 'ex-lead', 'You don’t need any of this to edit a Reel. Only Insights uses Instagram.'));
  return nodes;
}

function addView() {
  const pane = el('div', 'ex-file ex-add');
  pane.append(el('h3', '', 'Add an Instagram account'));
  pane.append(...connectSteps());
  const actions = el('div', 'instagram-actions');
  const refresh = el('button', 'button primary', 'Refresh now');
  refresh.type = 'button';
  refresh.disabled = !state.windsorConnected && !state.accounts.some(account => account.direct && account.connected);
  refresh.addEventListener('click', () => { $('account-reels-load').click(); go([]); });
  actions.append(refresh);
  if (state.directConfigured) actions.append($('account-reels-direct'));
  pane.append(actions);
  main.append(pane);
}

function draw() {
  stashAll();
  main.replaceChildren();
  const [first, second, third] = path;
  main.dataset.view = !path.length ? 'root' : first === SETTINGS ? (second ? 'file' : 'folder') : first === ADD ? 'file' : third ? 'file' : second ? 'reel' : 'account';
  if (!path.length) rootView();
  else if (first === SETTINGS) second ? settingsFileView(second) : settingsView();
  else if (first === ADD) addView();
  else if (!vaultOpen()) { path = []; return draw(); }
  else if (third) reelFileView(first, second, third);
  else if (second) reelView(first, second);
  else accountView(first);
  crumbs();
  drawTree();
  filter();
}

function filter() {
  const query = search.value.trim().toLowerCase();
  let shown = 0;
  for (const item of main.querySelectorAll('.ex-item')) {
    const match = !query || item.dataset.search.includes(query);
    item.hidden = !match;
    if (match) shown++;
  }
  const items = main.querySelectorAll('.ex-item').length;
  count.textContent = items ? shown + (shown === 1 ? ' item' : ' items') : '';
  search.disabled = !items;
}

// ---------- wiring ----------

back.addEventListener('click', () => go(path.slice(0, -1)));
search.addEventListener('input', filter);
main.addEventListener('keydown', event => {
  if (event.key === 'Backspace' && path.length && !event.target.matches('input, textarea, select')) {
    event.preventDefault();
    go(path.slice(0, -1));
  }
});
document.addEventListener('cutline-explorer-state', ({detail}) => {
  state = detail;
  if (path[0] && path[0] !== SETTINGS && path[0] !== ADD && !accountById(path[0])) path = [];
  // Keep an open file (and anything typed into it) as it is; refresh only the chrome.
  if (main.dataset.view === 'file') { crumbs(); drawTree(); return; }
  draw();
});
// Report arrived for the open Reel: drop the "Opening this Reel…" placeholder.
new MutationObserver(() => {
  if (!result.hidden) main.querySelector('.ex-file > .ex-empty')?.remove();
}).observe(result, {attributes: true, attributeFilter: ['hidden']});
new MutationObserver(() => draw()).observe(vaultContent, {attributes: true, attributeFilter: ['hidden']});
// The Instagram sign-in callback comes back to #account-reels.
if (location.hash === '#account-reels') {
  history.replaceState(null, '', location.pathname + location.search + '#live-insights');
  requestAnimationFrame(() => $('live-insights').scrollIntoView());
}
draw();
