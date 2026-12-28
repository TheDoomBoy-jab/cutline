import test from 'node:test';
import assert from 'node:assert/strict';
import {clearLocalData, forgetWindsor} from '../creator-studio/local-data.js';

function storage(entries) {
  const map = new Map(Object.entries(entries));
  return {
    get length() { return map.size; },
    key: i => [...map.keys()][i] ?? null,
    getItem: name => map.get(name) ?? null,
    setItem: (name, value) => { map.set(name, value); },
    removeItem: name => { map.delete(name); },
    names: () => [...map.keys()].sort(),
  };
}
function databases(names, {stuck = []} = {}) {
  const left = new Set(names);
  return {
    left,
    databases: async () => [...left].map(name => ({name})),
    deleteDatabase(name) {
      const request = {};
      if (!stuck.includes(name)) queueMicrotask(() => { left.delete(name); request.onsuccess(); });
      return request;
    },
  };
}
const SETTINGS = ['cutline-theme', 'cutline.merge.language'];
const SECRETS = ['cutline-vault-auth', 'cutline-instagram-signed-in', 'cutline-account-keys:user-1', 'cutline.merge.asrKey.groq', 'nsweb-byok-profiles-v1'];
const PRIVATE = ['cutline-recent-signins', 'cutline-instagram-reels-cache', 'cutline-edit-v1:["a.mp4",1,2]', 'cutline-added-next-year', 'user-1-tracked'];
const saved = () => storage(Object.fromEntries([...SETTINGS, ...SECRETS, ...PRIVATE, 'another-app'].map(name => [name, 'x'])));

test('logging out removes keys, drafts and videos but keeps device settings', async () => {
  const local = saved(), session = storage({'nsweb-byok-key': 'x', 'cutline-guest': '1'});
  const indexedDb = databases(['cutline-edit-drafts', 'cutline-session-v1', 'cutline-vault-older-user', 'another-app']);
  assert.equal(await clearLocalData({owner: 'user-1', local, session, indexedDb}), true);
  assert.deepEqual(local.names(), ['another-app', ...SETTINGS].sort());
  assert.deepEqual(session.names(), []);
  assert.deepEqual([...indexedDb.left], ['another-app']);
});

test('keeping drafts still removes every saved key', async () => {
  const local = saved(), session = storage({'nsweb-byok-key': 'x'});
  const indexedDb = databases(['cutline-edit-drafts']);
  assert.equal(await clearLocalData({everything: false, local, session, indexedDb}), true);
  assert.deepEqual(local.names(), ['another-app', ...SETTINGS, ...PRIVATE].sort());
  assert.deepEqual(session.names(), []);
  assert.deepEqual([...indexedDb.left], ['cutline-edit-drafts']);
});

test('data that could not be removed is reported, not hidden', async () => {
  const local = saved();
  const indexedDb = databases(['cutline-edit-drafts'], {stuck: ['cutline-edit-drafts']});
  assert.equal(await clearLocalData({local, session: storage({}), indexedDb, timeoutMs: 20}), false);
  assert.deepEqual(local.names(), ['another-app', ...SETTINGS].sort());
});

test('a saved Windsor key is removed on the next visit, and other keys stay', () => {
  const local = storage({
    'cutline-account-keys:user-1': '{"windsorKey":"old","socialkitKey":"mine"}',
    'cutline-windsor-publish': '{}', 'cutline-windsor-reels-cache': '[]', 'cutline-theme': 'dark',
  });
  forgetWindsor(local);
  assert.deepEqual(local.names(), ['cutline-account-keys:user-1', 'cutline-theme']);
  assert.equal(local.getItem('cutline-account-keys:user-1'), '{"socialkitKey":"mine"}');
});
