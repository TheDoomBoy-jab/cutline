// IndexedDB preserves audio Files alongside the complete editable snapshot.
async function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('cutline-edit-drafts', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('drafts');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact(key, snapshot) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const writing = snapshot !== undefined;
    const transaction = db.transaction('drafts', writing ? 'readwrite' : 'readonly');
    const store = transaction.objectStore('drafts');
    const request = writing ? store.put({version: 2, snapshot, savedAt: Date.now()}, key) : store.get(key);
    transaction.oncomplete = () => { db.close(); resolve(request.result); };
    transaction.onabort = () => { db.close(); reject(transaction.error); };
  });
}

export const saveEditDraft = (key, snapshot) => transact(key, structuredClone(snapshot));
export const loadEditDraft = key => transact(key);

export function restoreLegacyDraft(draft, defaults) {
  if (!draft || !Array.isArray(draft.cuts) || !Array.isArray(draft.cues)) {
    throw Error('This saved edit is incomplete.');
  }
  return {...defaults, cuts: draft.cuts, cues: draft.cues,
    postCopy: draft.copy || '', captionColor: draft.color || '#ffffff', burn: draft.burn !== false};
}
