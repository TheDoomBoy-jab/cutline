import {randomBytes, randomUUID} from 'node:crypto';

export const services = new Set(['soundcloud', 'qobuz', 'tidal', 'deezer', 'amazon', 'yandex', 'grilledcheese']);
export const maxClipSeconds = 180;
export const clipLifetimeMs = 5 * 60 * 1000;

export function searchInput(input) {
  const query = String(input?.query || '').trim().replace(/\s+/g, ' ');
  const service = String(input?.service || 'soundcloud').toLowerCase();
  if (!query || query.length > 100 || !services.has(service)) throw Error('Enter a song or artist and choose a supported music source.');
  return {query, service};
}

export function searchUrl(input) {
  const {query, service} = searchInput(input);
  const url = new URL('https://lucida.to/search');
  url.search = new URLSearchParams({service, country:'XX', query}).toString();
  return url.href;
}

export function clipSeconds(value) {
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds < 3 || seconds > maxClipSeconds) throw Error('Load a video between 3 seconds and 3 minutes first.');
  return Math.ceil(seconds);
}

export function sourceUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw Error('Invalid track URL.'); }
  if (url.protocol !== 'https:' || url.username || url.password || !/^[a-z0-9.-]+$/i.test(url.hostname)) throw Error('Invalid track URL.');
  const allowed = ['soundcloud.com','qobuz.com','tidal.com','deezer.com','amazon.com','amazon.co.uk','music.amazon.com','music.yandex.ru','grilledcheese.app'];
  if (!allowed.some(host => url.hostname === host || url.hostname.endsWith('.' + host))) throw Error('Unsupported track source.');
  return url.href;
}

export function parseTracks(rows) {
  if (!Array.isArray(rows)) return [];
  const seen = new Set();
  return rows.flatMap(row => {
    try {
      const url = sourceUrl(row.url);
      if (seen.has(url)) return [];
      seen.add(url);
      const title = String(row.title || '').trim().slice(0,160);
      if (!title) return [];
      return [{id:randomUUID(),title,artist:String(row.artist || '').trim().slice(0,120),url}];
    } catch { return []; }
  }).slice(0,12);
}

export function newTicket() { return randomBytes(32).toString('base64url'); }

export function ffmpegArgs(source, output, duration, fullTrack = false) {
  return ['-hide_banner','-loglevel','error','-nostdin','-y','-i',source,...(fullTrack ? [] : ['-t',String(clipSeconds(duration))]),
    '-vn','-map','0:a:0','-ac','2','-ar','44100','-b:a','160k','-f','mp3',output];
}

export function isAllowedPreviewUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    return ['apple.com','mzstatic.com','dzcdn.net','deezer.com'].some(host=>url.hostname===host||url.hostname.endsWith('.'+host));
  } catch {
    return false;
  }
}

export async function fastCatalogSearch(query, fetchImpl = globalThis.fetch) {
  const clean = String(query || '').trim().replace(/\s+/g, ' ').slice(0, 100);
  if (!clean || typeof fetchImpl !== 'function') return [];
  const results = [];
  const seen = new Set();
  const pushTrack = (title, artist, url, previewUrl) => {
    const t = String(title || '').trim().slice(0, 160);
    const a = String(artist || '').trim().slice(0, 120);
    if (!t || !isAllowedPreviewUrl(previewUrl)) return;
    const key = `${t.toLowerCase()}::${a.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    results.push({id: randomUUID(), title: t, artist: a, url: url || previewUrl, previewUrl});
  };

  const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(clean)}&media=music&limit=10`;
  const deezerUrl = `https://api.deezer.com/search?q=${encodeURIComponent(clean)}&limit=10`;

  const [itunesRes, deezerRes] = await Promise.allSettled([
    fetchImpl(itunesUrl, {signal: AbortSignal.timeout(3000)}).then(r => r.ok ? r.json() : null),
    fetchImpl(deezerUrl, {signal: AbortSignal.timeout(3000)}).then(r => r.ok ? r.json() : null),
  ]);

  if (itunesRes.status === 'fulfilled' && Array.isArray(itunesRes.value?.results)) {
    for (const r of itunesRes.value.results) {
      pushTrack(r.trackName, r.artistName, r.trackViewUrl, r.previewUrl);
    }
  }
  if (deezerRes.status === 'fulfilled' && Array.isArray(deezerRes.value?.data)) {
    for (const r of deezerRes.value.data) {
      pushTrack(r.title, r.artist?.name, r.link, r.preview);
    }
  }
  return results.slice(0, 12);
}

export async function findFastPreviewUrl(title, artist = '', fetchImpl = globalThis.fetch) {
  const q = [title, artist].filter(Boolean).join(' ').trim();
  if (!q) return null;
  const tracks = await fastCatalogSearch(q, fetchImpl);
  return tracks[0]?.previewUrl || null;
}

export async function fastDeezerFullSearch(query, fetchImpl = globalThis.fetch) {
  const clean = String(query || '').trim().replace(/\s+/g, ' ').slice(0, 100);
  if (!clean || typeof fetchImpl !== 'function') return [];
  try {
    const res = await fetchImpl(`https://api.deezer.com/search?q=${encodeURIComponent(clean)}&limit=12`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (!Array.isArray(json?.data)) return [];
    return parseTracks(json.data.map(r => ({
      title: r.title,
      artist: r.artist?.name || '',
      url: r.link,
    })));
  } catch {
    return [];
  }
}

export function resolvePrepareItem(foundMap, input, now = Date.now) {
  const existing = foundMap.get(String(input?.id || ''));
  if (existing && existing.expires >= now()) return existing;
  const rawUrl = typeof input?.url === 'string' ? input.url.trim() : '';
  if (rawUrl) {
    const validatedUrl = sourceUrl(rawUrl);
    return {
      id: /^[a-f0-9-]{36}$/.test(String(input?.id || '')) ? input.id : randomUUID(),
      title: String(input?.title || 'Selected track').trim().slice(0, 160) || 'Selected track',
      artist: String(input?.artist || '').trim().slice(0, 120),
      url: validatedUrl,
    };
  }
  throw Error('Search for the track again.');
}

// Decide which audio to keep after clicking Lucida's download button.
// `download` resolves to {kind:'download', transfer} or null; `captured` resolves
// to {kind:'response', buf} for the first big audio response the page loaded.
// A short clip takes whichever comes first. A full track prefers the real
// download: a captured response is only used if no download shows up within
// `graceMs`, because the page may also load a preview or an ad.
export async function waitForTrackAudio({download, captured, fullTrack = false, graceMs = 20000, wait = ms => new Promise(r => setTimeout(r, ms))}) {
  const first = await Promise.race([download, captured]);
  if (!first || first.kind === 'download' || !fullTrack) return first || null;
  const late = await Promise.race([download, wait(graceMs).then(() => null)]);
  return late?.kind === 'download' ? late : first;
}

// Lucida's track page button ("download track", sometimes just "download").
export const DOWNLOAD_BUTTON = /\bdownload\b/i;

// Pull Lucida's own explanation out of a track page that showed no download
// button, so the person sees why instead of a Playwright timeout.
export function lucidaPageNote(text) {
  const lines = String(text || '').split(/\n+/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const hit = lines.find(l => /(error|unavailable|not available|failed|could ?n[o']t|no (?:account|stream)|rate.?limit|try again|not found|region|geo)/i.test(l));
  return (hit || '').slice(0, 140);
}

// Other Lucida sources to try for a full song when its own source fails.
export function fallbackServices(trackUrl) {
  let host = '';
  try { host = new URL(trackUrl).hostname; } catch {}
  return ['qobuz', 'tidal', 'deezer'].filter(s => !host.includes(s)).slice(0, 2);
}

const words = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\(.*?\)|\[.*?\]|feat\..*$/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Pick the search result that is the same song: every title word must match,
// and when the artist is known at least one artist word must match.
export function pickMatchingTrack(rows, item) {
  const want = words(item?.title);
  const wantArtist = words(item?.artist);
  if (!want.length) return null;
  for (const row of rows || []) {
    const got = new Set(words(row?.title));
    if (!want.every(w => got.has(w))) continue;
    if (wantArtist.length) {
      const artist = new Set(words(row?.artist));
      if (!wantArtist.some(w => artist.has(w))) continue;
    }
    try { return sourceUrl(row.url); } catch {}
  }
  return null;
}
