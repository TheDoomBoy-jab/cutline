const DB_NAME = 'cutline-session-v1';
const STORE_NAME = 'files';
const VIDEO_KEY = 'active-video';
const META_KEY = 'cutline-session-meta-v1';

function openDb(indexedDb = globalThis.indexedDB) {
  if (!indexedDb) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDb.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveSessionVideo(file, indexedDb = globalThis.indexedDB) {
  if (!file) return false;
  const db = await openDb(indexedDb);
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        blob: file,
        name: file.name || 'cutline-video.mp4',
        type: file.type || 'video/mp4',
        lastModified: Number(file.lastModified) || Date.now(),
      }, VIDEO_KEY);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(false); };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function loadSessionVideo(indexedDb = globalThis.indexedDB) {
  const db = await openDb(indexedDb);
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(VIDEO_KEY);
      req.onsuccess = () => {
        const record = req.result;
        db.close();
        if (!record?.blob) return resolve(null);
        if (typeof File === 'function') {
          resolve(new File([record.blob], record.name || 'cutline-video.mp4', {
            type: record.type || record.blob.type || 'video/mp4',
            lastModified: record.lastModified || Date.now(),
          }));
        } else {
          resolve(record.blob);
        }
      };
      req.onerror = () => { db.close(); resolve(null); };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function clearSessionVideo(indexedDb = globalThis.indexedDB) {
  const db = await openDb(indexedDb);
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(VIDEO_KEY);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(false); };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export function saveSessionMeta(patch, storage = globalThis.localStorage) {
  if (!storage) return null;
  try {
    const prev = loadSessionMeta(storage);
    const next = {...prev, ...patch, updatedAt: Date.now()};
    storage.setItem(META_KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}

export function loadSessionMeta(storage = globalThis.localStorage) {
  if (!storage) return {};
  try {
    const raw = storage.getItem(META_KEY);
    if (!raw) return {};
    const meta = JSON.parse(raw);
    // Sessions saved before Instagram login kept the open Reel under another name.
    const {windsorReel, ...rest} = meta;
    return windsorReel || meta.sourceType === 'windsor'
      ? {...rest, sourceType:meta.sourceType === 'windsor' ? 'instagram' : meta.sourceType, savedReel:meta.savedReel ?? windsorReel} : meta;
  } catch {
    return {};
  }
}

export function clearSessionMeta(storage = globalThis.localStorage) {
  if (!storage) return;
  try { storage.removeItem(META_KEY); } catch {}
}

export function describeActiveSource({sourceType, fileName, duration, savedReel} = {}) {
  const fmtDur = Number.isFinite(duration) && duration > 0 ? `${Math.floor(duration / 60)}:${String(Math.floor(duration % 60)).padStart(2, '0')}` : '';
  if (sourceType === 'instagram' && savedReel) {
    const title = (savedReel.caption || `Reel ${savedReel.mediaId || ''}`).trim().slice(0, 52);
    const acct = savedReel.username ? `@${savedReel.username.replace(/^@/, '')}` : 'Instagram';
    return {
      badge: 'INSTAGRAM REEL',
      label: `"${title}" (${acct}${savedReel.publishedDate ? ` · ${savedReel.publishedDate}` : ''})`,
    };
  }
  if (sourceType === 'uploaded' && fileName) {
    return {
      badge: 'UPLOADED VIDEO',
      label: `${fileName}${fmtDur ? ` (${fmtDur})` : ''}`,
    };
  }
  if (sourceType === 'sample') {
    return {
      badge: 'SAMPLE REEL',
      label: `Desk makeover sample${fmtDur ? ` (${fmtDur})` : ''}`,
    };
  }
  return {
    badge: 'NO VIDEO',
    label: 'Load a video above or choose a saved Instagram Reel',
  };
}
