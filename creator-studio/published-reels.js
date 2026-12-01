const database = new Promise((resolve, reject) => {
  const request = indexedDB.open('cutline-published-reels', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('reels', {keyPath:'mediaId'});
  request.onsuccess = () => {
    request.result.onversionchange = () => request.result.close();
    resolve(request.result);
  };
  request.onerror = () => reject(request.error);
});
// The form remains usable in browsers where IndexedDB is unavailable.
database.catch(() => {});

async function transact(mode, operation) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('reels', mode);
    const request = operation(transaction.objectStore('reels'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

export const listPublishedReels = () => transact('readonly', store => store.getAll());
export const savePublishedReel = reel => transact('readwrite', store => store.put(reel));
