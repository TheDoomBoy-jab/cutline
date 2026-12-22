// Counts finished work (a saved MP4 or a merged video), so Cutline can say how much
// it is really used. Sent: what was finished, how many seconds were trimmed, and
// whether it is this browser's first. Never sent: the video, file names, words,
// account or any visitor id. Skipped for the same browsers visits.js skips.
const FIRST_KEY = 'cutline-counted-work';
const SAMPLE_NAMES = /^cutline-(sample|test)-/;
const counted = new Set();

const fileKey = file => [file.name, file.size, file.lastModified].join('|');

export function countingAllowed({location = globalThis.location, navigator = globalThis.navigator, storage = globalThis.localStorage} = {}) {
  try {
    return !navigator.webdriver && /\.vercel\.app$/.test(location.hostname) && !storage.getItem('va-disable');
  } catch { return false; }
}

/**
 * Count one finished video. `files` are the source clips: saving the same source
 * again before the page is reloaded is not counted twice. Never throws.
 */
export async function countFinished(kind, {files = [], secondsTrimmed = 0} = {}, deps = {}) {
  try {
    if (!countingAllowed(deps)) return false;
    const {request = (...a) => fetch(...a), storage = globalThis.localStorage, seen = counted} = deps;
    const event = kind === 'export' && files.some(f => SAMPLE_NAMES.test(f.name)) ? 'sample_export' : kind;
    const key = [event, ...files.map(fileKey)].join('\n');
    if (seen.has(key)) return false;
    seen.add(key);
    const before = (storage.getItem(FIRST_KEY) || '').split(',').filter(Boolean);
    const response = await request('/api/finished', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({event, seconds: Math.round(Math.max(0, secondsTrimmed) * 10) / 10, first: !before.includes(event)}),
      keepalive: true,
    });
    if (!response.ok) { seen.delete(key); return false; }
    if (!before.includes(event)) storage.setItem(FIRST_KEY, [...before, event].join(','));
    return true;
  } catch { return false; }
}
