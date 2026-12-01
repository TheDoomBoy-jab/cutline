export const MAX_FILE_BYTES = 250 * 1024 * 1024;
export const MAX_VIDEO_SECONDS = 180;
export const MAX_BATCH_FILES = 50;

export function videoFileAllowed(file) {
  return file?.size > 0 && file.size <= MAX_FILE_BYTES &&
    (file.type?.startsWith('video/') || (!file.type && /\.(mp4|mov|webm)$/i.test(file.name)));
}

export async function runReviewQueue(items, review, {limit = 2, signal} = {}) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 4) throw Error('Invalid queue concurrency');
  let cursor = 0;
  const workers = Array.from({length: Math.min(limit, items.length)}, async () => {
    while (cursor < items.length && !signal?.aborted) {
      await review(items[cursor++]);
    }
  });
  const outcomes = await Promise.allSettled(workers);
  const failed = outcomes.find(outcome => outcome.status === 'rejected');
  if (failed) throw failed.reason;
}
