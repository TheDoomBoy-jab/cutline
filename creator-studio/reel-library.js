const STORE = 'reviews';

export async function openReelLibrary() {
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open('cutline-reel-library', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, {keyPath: 'id'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const transact = (mode, action) => new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error ?? Error('Storage transaction cancelled'));
    transaction.onerror = () => reject(transaction.error ?? Error('Storage transaction failed'));
  });
  database.onversionchange = () => database.close();
  return {
    list: () => transact('readonly', store => store.getAll()),
    add: review => transact('readwrite', store => store.add(review)),
    addNew(reviews) {
      let added = 0;
      return transact('readwrite', store => {
        const result = {get result() {return added;}};
        for (const review of reviews) {
          const request = store.add(review);
          request.onsuccess = () => {added++;};
          request.onerror = event => {
            if (request.error?.name === 'ConstraintError') {
              event.preventDefault();
              event.stopPropagation();
            }
          };
        }
        return result;
      });
    },
    remove: id => transact('readwrite', store => store.delete(id)),
  };
}

export function readReviewArchive(text) {
  const data = JSON.parse(text);
  const records = data?.schema === 'cutline-library/v1' ? data.records : [data?.report ?? data];
  if (!Array.isArray(records) || !records.length || records.length > 500) throw Error('Choose an archive of up to 500 reports.');
  return records.map(record => {
    const {id, name, duration, verdict, findings, reviewedAt, pacing, ...rest} = record ?? {};
    if (record?.schema !== 'cutline-review/v1' ||
        typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id) ||
        typeof name !== 'string' || !name || name.length > 255 ||
        typeof reviewedAt !== 'string' || !Number.isFinite(Date.parse(reviewedAt)) ||
        !Number.isFinite(duration) || duration <= 0 ||
        !['headline', 'action'].every(field => typeof verdict?.[field] === 'string' && verdict[field].length <= 1000) ||
        (pacing && typeof pacing.style !== 'string') ||
        !Array.isArray(findings) || findings.length > 300 ||
        findings.some(item => !Number.isFinite(item?.at) || item.at < 0 ||
          !['title', 'detail'].every(field => typeof item?.[field] === 'string' && item[field].length <= 1000))) {
      throw Error('Archive contains an invalid review report.');
    }
    const {persisted, ...fields} = rest;
    return {...fields, id, name, duration, verdict, findings, reviewedAt, pacing};
  });
}
