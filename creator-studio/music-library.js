// Royalty-free full-length music for Reels.
// Searches Openverse (https://openverse.org) for Jamendo tracks whose Creative
// Commons licence allows commercial use and adaptation (CC BY, CC BY-SA, CC0),
// so a creator can put the whole track under a Reel with the credit shown.
// The browser calls Openverse directly; audio comes through Cutline's
// same-origin relay (api/drive-file?jamendo=<trackid>) because Jamendo's file
// host sends no CORS headers.

const OPENVERSE_AUDIO = 'https://api.openverse.org/v1/audio/';

const LICENSE_NAMES = {
  by: 'CC BY',
  'by-sa': 'CC BY-SA',
  cc0: 'CC0',
  pdm: 'Public Domain Mark',
};

// Openverse's artist and title filters match any word unless the words are
// joined with "+", so "Square a Saw" would otherwise return every "a".
// Everything but letters, numbers and apostrophes is dropped because the filters
// read characters such as quotes, "-" and "|" as search operators.
function allWords(value) {
  return (String(value || '').normalize('NFC').slice(0, 100).match(/[\p{L}\p{M}\p{N}'’]+/gu) || []).join(' + ');
}

// The general search (q) reads titles, descriptions and tags but never the
// artist, and Openverse ignores the artist filter when q is set. So a search
// with an artist uses the artist and title filters instead.
export function openverseSearchUrl(query, artist = '') {
  const creator = allWords(artist);
  const title = creator ? allWords(query) : '';
  const params = new URLSearchParams({
    ...(creator ? {creator, ...(title ? {title} : {})} : {q: String(query || '').trim().slice(0, 100)}),
    source: 'jamendo',
    license_type: 'commercial,modification',
    mature: 'false',
    page_size: '12',
  });
  return OPENVERSE_AUDIO + '?' + params.toString();
}

// Jamendo track id from an Openverse audio URL such as
// https://prod-1.storage.jamendo.com/?trackid=1761753&format=mp32
export function jamendoTrackId(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !/(^|\.)storage\.jamendo\.com$/.test(parsed.hostname)) return null;
    const id = parsed.searchParams.get('trackid') || '';
    return /^\d{1,12}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function clean(text, max) {
  return String(text || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function libraryCredit(track) {
  const license = [LICENSE_NAMES[track.license] || `CC ${String(track.license || '').toUpperCase()}`, track.licenseVersion]
    .filter(Boolean).join(' ');
  const by = track.artist ? ` by ${track.artist}` : '';
  return `Music: “${track.title}”${by} (${license}, via Jamendo).`;
}

export function parseOpenverseResults(data) {
  const out = [];
  for (const r of Array.isArray(data?.results) ? data.results : []) {
    const trackId = jamendoTrackId(r?.url);
    const license = String(r?.license || '').toLowerCase();
    if (!trackId || !LICENSE_NAMES[license]) continue;
    const title = clean(r.title, 160);
    if (!title) continue;
    const duration = Number(r.duration) > 0 ? Math.round(Number(r.duration) / 1000) : 0;
    const track = {
      id: `jamendo-${trackId}`,
      trackId,
      title,
      artist: clean(r.creator, 120),
      duration,
      license,
      licenseVersion: clean(r.license_version, 10),
      landingUrl: /^https:\/\//.test(r.foreign_landing_url || '') ? r.foreign_landing_url : '',
    };
    track.credit = libraryCredit(track);
    out.push(track);
  }
  return out;
}

export async function searchRoyaltyFree(query, {artist = '', fetchImpl = globalThis.fetch, signal} = {}) {
  const q = String(query || '').trim();
  if (!q && !allWords(artist)) return [];
  const res = await fetchImpl(openverseSearchUrl(q, artist), {
    headers: {Accept: 'application/json'},
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal,
  });
  if (res.status === 429) throw Error('The royalty-free library is busy (daily search limit reached). Try again later or upload your own audio.');
  if (!res.ok) throw Error(`The royalty-free library is unavailable (HTTP ${res.status}). Try again or upload your own audio.`);
  return parseOpenverseResults(await res.json());
}

export async function downloadLibraryTrack(track, {fetchImpl = globalThis.fetch, signal} = {}) {
  if (!/^\d{1,12}$/.test(String(track?.trackId || ''))) throw Error('Pick a track from the royalty-free results.');
  const res = await fetchImpl('./api/drive-file?jamendo=' + encodeURIComponent(track.trackId), {credentials: 'same-origin', signal});
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw Error(err.error || `Could not load this track (HTTP ${res.status}).`);
  }
  const blob = await res.blob();
  if (!blob.size || blob.size > 25_000_000) throw Error('This track is too large to add.');
  const name = `${track.title.replace(/[^a-z0-9 -]/gi, '').slice(0, 80) || 'cutline-music'}.mp3`;
  return new File([blob], name, {type: blob.type || 'audio/mpeg'});
}
