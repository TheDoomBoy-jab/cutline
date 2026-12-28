const CONFIG_KEY = 'cutline-vault-config';
const PROFILE_PREFIX = 'cutline-vault-profile:';
const PREFS_PREFIX = 'cutline-account-prefs:';
const KEYS_PREFIX = 'cutline-account-keys:';
const RECENT_SIGNINS = 'cutline-recent-signins';

export function readRecentSignins(storage = globalThis.localStorage) {
  try {
    const accounts = JSON.parse(storage?.getItem(RECENT_SIGNINS) || '[]');
    return Array.isArray(accounts) ? accounts.filter(account =>
      ['google', 'github'].includes(account.provider) && typeof account.email === 'string'
    ).slice(0, 5) : [];
  } catch { return []; }
}

export function rememberSignin(user, storage = globalThis.localStorage) {
  const provider = user?.app_metadata?.provider;
  const email = user?.email;
  if (!['google', 'github'].includes(provider) || !email) return;
  try {
    const accounts = readRecentSignins(storage).filter(account =>
      account.provider !== provider || account.email !== email
    );
    storage?.setItem(RECENT_SIGNINS, JSON.stringify([{provider, email}, ...accounts].slice(0, 5)));
  } catch {}
}

export function readVaultConfigCache(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.url && parsed?.publishableKey ? parsed : null;
  } catch {
    return null;
  }
}

export function writeVaultConfigCache(config, storage = globalThis.localStorage) {
  try {
    if (!config?.url || !config?.publishableKey) return;
    storage?.setItem(CONFIG_KEY, JSON.stringify({
      url: config.url,
      publishableKey: config.publishableKey,
      providers: Array.isArray(config.providers) ? config.providers : [],
      allowSignup: Boolean(config.allowSignup),
    }));
  } catch {}
}

export function readVaultProfileCache(owner, storage = globalThis.localStorage) {
  if (!owner) return null;
  try {
    const raw = storage?.getItem(PROFILE_PREFIX + owner);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Notes that this account's vault opened here, so a short server outage doesn't lock the creator out. */
export function writeVaultProfileCache(owner, storage = globalThis.localStorage) {
  if (!owner) return;
  try {
    storage?.setItem(PROFILE_PREFIX + owner, JSON.stringify({updatedAt: Date.now()}));
  } catch {}
}

export function clearVaultProfileCache(owner, storage = globalThis.localStorage) {
  if (!owner) return;
  try { storage?.removeItem(PROFILE_PREFIX + owner); } catch {}
}

export function readAccountPrefs(owner, storage = globalThis.localStorage) {
  if (!owner) return null;
  try {
    const raw = storage?.getItem(PREFS_PREFIX + owner);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeAccountPrefs(owner, prefs, storage = globalThis.localStorage) {
  if (!owner || !prefs || typeof prefs !== 'object') return;
  try {
    storage?.setItem(PREFS_PREFIX + owner, JSON.stringify(prefs));
  } catch {}
}

export function readAccountKeys(owner = 'local', storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(KEYS_PREFIX + (owner || 'local'));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function writeAccountKeys(owner = 'local', patch = {}, storage = globalThis.localStorage) {
  if (!patch || typeof patch !== 'object') return;
  try {
    const key = KEYS_PREFIX + (owner || 'local');
    const current = readAccountKeys(owner, storage);
    storage?.setItem(key, JSON.stringify({...current, ...patch}));
  } catch {}
}
