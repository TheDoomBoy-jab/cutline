import {accumulateHistory} from './reel-metrics.js';

const databases = new Map();

function openDatabase(owner) {
  if (!databases.has(owner)) {
    databases.set(owner, new Promise((resolve, reject) => {
      const request = indexedDB.open(owner ? 'cutline-vault-' + owner : 'cutline-published-reels', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('reels', {keyPath:'mediaId'});
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          databases.delete(owner);
        };
        resolve(request.result);
      };
      request.onerror = () => {
        databases.delete(owner);
        reject(request.error);
      };
    }));
  }
  return databases.get(owner);
}

async function transact(owner, mode, operation) {
  const db = await openDatabase(owner);
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('reels', mode);
    const request = operation(transaction.objectStore('reels'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

export const listPublishedReels = owner => transact(owner, 'readonly', store => store.getAll());
export async function savePublishedReel(reel, owner) {
  const db = await openDatabase(owner);
  return new Promise((resolve,reject) => {
    const transaction = db.transaction('reels', 'readwrite');
    const store = transaction.objectStore('reels');
    const request = store.get(reel.mediaId);
    request.onsuccess = () => {
      const previous = request.result;
      const latest = (previous?.fetchedAt || '') > (reel.fetchedAt || '') ? previous : reel;
      const history = accumulateHistory(previous?.history, previous);
      store.put({...latest,
        ...(previous?.uploadedByCutline || reel.uploadedByCutline ? {uploadedByCutline:true} : {}),
        history:accumulateHistory(history,reel)});
    };
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
  });
}
export const clearPublishedReels = owner => transact(owner, 'readwrite', store => store.clear());
