import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readVaultConfigCache,
  writeVaultConfigCache,
  readVaultProfileCache,
  writeVaultProfileCache,
  clearVaultProfileCache,
  readAccountPrefs,
  writeAccountPrefs,
  readAccountKeys,
  writeAccountKeys,
} from '../creator-studio/account-cache.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: k => map.has(k) ? map.get(k) : null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
  };
}

test('account-cache persists vault config, profile fallback, and account prefs safely', () => {
  const storage = memoryStorage();
  writeVaultConfigCache({url: 'https://example.supabase.co', publishableKey: 'pk_test', providers: ['google'], allowSignup: true}, storage);
  assert.equal(readVaultConfigCache(storage).url, 'https://example.supabase.co');

  writeVaultProfileCache('user-1', {connected: true}, storage);
  assert.equal(readVaultProfileCache('user-1', storage).connected, true);
  clearVaultProfileCache('user-1', storage);
  assert.equal(readVaultProfileCache('user-1', storage), null);

  writeAccountPrefs('user-1', {niche: 'DevEd', goal: 'Hook in 3s', speed: '1.25'}, storage);
  assert.equal(readAccountPrefs('user-1', storage).speed, '1.25');

  writeAccountKeys('user-1', {socialkitKey: 'sk_test_123'}, storage);
  writeAccountKeys('user-1', {windsorKey: 'wk_test_456'}, storage);
  assert.deepEqual(readAccountKeys('user-1', storage), {
    socialkitKey: 'sk_test_123',
    windsorKey: 'wk_test_456',
  });
});
