const CONFIG_KEY = 'cutline-vault-config';
const PROFILE_PREFIX = 'cutline-vault-profile:';
const PREFS_PREFIX = 'cutline-account-prefs:';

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

export function writeVaultProfileCache(owner, profile, storage = globalThis.localStorage) {
  if (!owner) return;
  try {
    storage?.setItem(PROFILE_PREFIX + owner, JSON.stringify({
      connected: Boolean(profile?.connected),
      updatedAt: Date.now(),
    }));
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
