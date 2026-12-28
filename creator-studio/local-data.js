// What Cutline keeps in this browser, and how it is removed at log out.
// Everything Cutline stores is treated as private unless it is listed as a device
// setting, so a new feature's data is cleared without having to be added here.
const OURS = /^(cutline|nsweb|nsdeploy)|-tracked$/;
const DEVICE_SETTINGS = new Set([
  'cutline-theme', 'cutline-tour-seen', 'cutline-focus-mode', 'cutline-sprint-mode', 'cutline-vault-config', 'cutline-counted-work',
  'cutline.merge.language', 'cutline.merge.asrProvider', 'cutline.merge.exportQuality', 'nsweb-dev', 'nsweb-railw',
]);
// Keys and sign-in tokens go at every log out, even when the creator keeps their drafts.
const SECRETS = /^(cutline-vault-auth|cutline-vault-profile:|cutline-instagram-signed-in|cutline-account-keys:|cutline\.merge\.asrKey\.|nsweb-(byok|otari|openrouter))/;
const DATABASES = ['cutline-edit-drafts', 'cutline-session-v1', 'cutline-reel-library', 'cutline-viewer-clips-v1', 'cutline-published-reels'];

// One channel per page: a channel never hears its own messages, so only the other tabs leave.
let channel;
function tabs() {
  try { channel ??= new BroadcastChannel('cutline-signed-out'); } catch {}
  return channel;
}

export function clearStoredKeys(storage, {everything = true} = {}) {
  const names = Array.from({length: storage.length}, (_, i) => storage.key(i));
  for (const name of names) {
    if (SECRETS.test(name) || (everything && OURS.test(name) && !DEVICE_SETTINGS.has(name))) storage.removeItem(name);
  }
}

function deleteDatabase(name, indexedDb, timeoutMs) {
  return new Promise(resolve => {
    // Another tab that still has the database open delays the deletion.
    const timer = setTimeout(() => resolve(false), timeoutMs);
    const finish = done => { clearTimeout(timer); resolve(done); };
    try {
      const request = indexedDb.deleteDatabase(name);
      request.onsuccess = () => finish(true);
      request.onerror = () => finish(false);
    } catch { finish(false); }
  });
}

/** Removes Cutline's data from this browser. Resolves to false if something could not be removed. */
export async function clearLocalData({everything = true, owner, local = globalThis.localStorage, session = globalThis.sessionStorage,
  indexedDb = globalThis.indexedDB, timeoutMs = 4000} = {}) {
  let complete = true;
  if (everything && indexedDb) {
    const names = new Set(DATABASES);
    if (owner) names.add('cutline-vault-' + owner);
    // Earlier accounts on this device have their own databases. Older Firefox can't list them.
    try { for (const {name} of await indexedDb.databases()) if (name?.startsWith('cutline-')) names.add(name); } catch {}
    const results = await Promise.all([...names].map(name => deleteDatabase(name, indexedDb, timeoutMs)));
    complete = results.every(Boolean);
  }
  // Last, so nothing still running on the page writes a value back.
  for (const storage of [local, session]) {
    try { clearStoredKeys(storage, {everything}); } catch { complete = false; }
  }
  return complete;
}

const signedOutUrl = complete => `${location.pathname}?signed-out=${complete ? '1' : 'partial'}#page1`;

/** Clears the data, then loads a fresh page: this one still holds the video, drafts and keys in memory. */
export async function clearAndLeave(options) {
  tabs()?.postMessage('leave');
  const complete = await clearLocalData(options);
  location.replace(signedOutUrl(complete));
}

/** Other open Cutline tabs leave too, so they can't save the cleared data again. */
export function leaveWhenSignedOutElsewhere() {
  if (tabs()) channel.onmessage = () => location.replace(signedOutUrl(true));
}

/** The message for a page opened by a log out, or null. Takes the marker out of the address bar. */
export function takeSignedOutMessage() {
  const url = new URL(location.href);
  const marker = url.searchParams.get('signed-out');
  if (!marker) return null;
  url.searchParams.delete('signed-out');
  history.replaceState(null, '', url.pathname + url.search + url.hash);
  return marker === 'partial'
    ? 'You are logged out, but some saved files could not be removed. Close other Cutline tabs, then clear this site’s data in your browser settings.'
    : 'You are logged out. Choose an account to continue.';
}

/** Removes what the retired Windsor connection left here, above all its saved API key. */
export function forgetWindsor(storage = globalThis.localStorage) {
  try {
    storage.removeItem('cutline-windsor-publish');
    storage.removeItem('cutline-windsor-reels-cache');
    for (const name of Array.from({length: storage.length}, (_, i) => storage.key(i))) {
      if (!name?.startsWith('cutline-account-keys:')) continue;
      const {windsorKey, ...keys} = JSON.parse(storage.getItem(name));
      if (windsorKey !== undefined) storage.setItem(name, JSON.stringify(keys));
    }
  } catch {}
}
