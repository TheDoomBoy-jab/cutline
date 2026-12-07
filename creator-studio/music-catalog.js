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

export function isAllowedSourceUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || !/^[a-z0-9.-]+$/i.test(url.hostname)) return false;
    const allowed = ['soundcloud.com', 'qobuz.com', 'tidal.com', 'deezer.com', 'amazon.com', 'amazon.co.uk', 'music.amazon.com', 'music.yandex.ru', 'grilledcheese.app'];
    return allowed.some(host => url.hostname === host || url.hostname.endsWith('.' + host));
  } catch {
    return false;
  }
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
    const seen = new Set();
    const tracks = [];
    for (const r of json.data) {
      if (!isAllowedSourceUrl(r.link) || seen.has(r.link)) continue;
      const title = String(r.title || '').trim().slice(0, 160);
      if (!title) continue;
      seen.add(r.link);
      tracks.push({
        id: randomUUID(),
        title,
        artist: String(r.artist?.name || '').trim().slice(0, 120),
        url: r.link,
        previewOnly: false,
      });
    }
    return tracks.slice(0, 12);
  } catch {
    return [];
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
