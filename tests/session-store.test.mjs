import test from 'node:test';
import assert from 'node:assert/strict';
import {
  saveSessionMeta,
  loadSessionMeta,
  clearSessionMeta,
  describeActiveSource,
} from '../creator-studio/session-store.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('session-store saves, merges, loads, and clears session metadata', () => {
  const storage = createMemoryStorage();
  saveSessionMeta({sourceType: 'uploaded', fileName: 'demo.mp4', activeStage: 'timeline'}, storage);
  saveSessionMeta({activeStage: 'audience-sim'}, storage);

  const loaded = loadSessionMeta(storage);
  assert.equal(loaded.sourceType, 'uploaded');
  assert.equal(loaded.fileName, 'demo.mp4');
  assert.equal(loaded.activeStage, 'audience-sim');

  clearSessionMeta(storage);
  assert.deepEqual(loadSessionMeta(storage), {});
});

test('describeActiveSource clearly distinguishes uploaded video, Instagram Reel, and sample', () => {
  const up = describeActiveSource({sourceType: 'uploaded', fileName: 'hinglish-reel.mp4', duration: 56});
  assert.equal(up.badge, 'UPLOADED VIDEO');
  assert.match(up.label, /hinglish-reel\.mp4 \(0:56\)/);

  const saved = describeActiveSource({
    sourceType: 'instagram',
    savedReel: {mediaId: '1796', caption: 'Cutline upload test.', username: 'ahanrrr', publishedDate: '2026-12-01'},
  });
  assert.equal(saved.badge, 'INSTAGRAM REEL');
  assert.match(saved.label, /Cutline upload test.*@ahanrrr/);

  const samp = describeActiveSource({sourceType: 'sample', duration: 24});
  assert.equal(samp.badge, 'SAMPLE REEL');
});

test('a session saved before Instagram login still opens its Reel', () => {
  const storage = createMemoryStorage();
  storage.setItem('cutline-session-meta-v1', JSON.stringify({sourceType: 'windsor', windsorReel: {mediaId: '1796'}, activeStage: 'cover'}));
  assert.deepEqual(loadSessionMeta(storage), {sourceType: 'instagram', savedReel: {mediaId: '1796'}, activeStage: 'cover'});
});
