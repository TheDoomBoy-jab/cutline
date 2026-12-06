import {randomUUID} from 'node:crypto';

export function isAllowedPreviewUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    return /(?:apple\.com|mzstatic\.com|dzcdn\.net|deezer\.com)$/i.test(url.hostname);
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
    results.push({id: randomUUID(), title: t, artist: a, url: url || previewUrl, previewUrl, previewOnly: true});
  };

  const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(clean)}&media=music&limit=10`;
  const deezerUrl = `https://api.deezer.com/search?q=${encodeURIComponent(clean)}&limit=10`;

  const [itunesRes, deezerRes] = await Promise.allSettled([
    fetchImpl(itunesUrl, {signal: AbortSignal.timeout(3000)}).then(r => (r.ok ? r.json() : null)),
    fetchImpl(deezerUrl, {signal: AbortSignal.timeout(3000)}).then(r => (r.ok ? r.json() : null)),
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
