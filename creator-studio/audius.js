const api = 'https://api.audius.co/v1';
const maxBytes = 30 * 1024 * 1024;
const audioExtensions = new Map([
  ['audio/mpeg','mp3'], ['audio/mp3','mp3'], ['audio/wav','wav'],
  ['audio/wave','wav'], ['audio/x-wav','wav'], ['audio/mp4','m4a'],
  ['audio/x-m4a','m4a'], ['audio/flac','flac'], ['audio/x-flac','flac'],
  ['audio/aac','aac'], ['audio/ogg','ogg'],
]);

export function reusableTrack(track) {
  if (track?.is_downloadable !== true || track.is_download_gated !== false || track.access?.download === false ||
      track.is_available === false || track.is_unlisted || track.is_delete ||
      !/^[a-z0-9]{3,32}$/i.test(track.id ?? '') ||
      !/^\/[\w.-]+\/[\w.-]+$/.test(track.permalink ?? '')) return null;

  const declared = String(track.license ?? '').trim().toLowerCase();
  const license = ['cc0', 'cc0 1.0', 'cc0 1.0 universal'].includes(declared) ? 'CC0' :
    ['cc by', 'attribution cc by'].includes(declared) ? 'CC BY' : null;
  const title = typeof track.title === 'string' ? track.title.trim() : '';
  const artist = typeof track.user?.name === 'string' ? track.user.name.trim() : '';
  if (!license || !title || !artist) return null;
  const source = 'https://audius.co' + track.permalink;
  return {id: track.id, title, artist, source, license,
    credit: `Music: “${title}” by ${artist} (${license}). ${source} — trimmed and mixed into this video.`};
}

async function findTracks(query) {
  const params = new URLSearchParams({query, has_downloads:'true', limit:'100', app_name:'Cutline'});
  const response = await fetch(`${api}/tracks/search?${params}`, {signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw Error('Audius search is unavailable right now. Try again shortly.');
  const {data} = await response.json();
  if (!Array.isArray(data)) throw Error('Audius returned an incomplete search response.');
  return data.map(reusableTrack).filter(Boolean).slice(0, 6);
}

export async function searchAudius(query) {
  const original = await Promise.allSettled([findTracks(query)]);
  if (original[0].status === 'fulfilled' && original[0].value.length) {
    return {tracks:original[0].value, broadened:false, unavailable:false};
  }

  const alternatives = ['royalty free', 'public domain'].filter(term => term !== query.toLowerCase());
  const results = await Promise.allSettled(alternatives.map(findTracks));
  const unique = new Map();
  for (const result of results) {
    if (result.status !== 'fulfilled') continue;
    for (const track of result.value) unique.set(track.id, track);
  }
  return {
    tracks:[...unique.values()].slice(0, 6),
    broadened:true,
    unavailable:[...original,...results].every(result => result.status === 'rejected'),
  };
}

export async function downloadAudius(track) {
  const params = new URLSearchParams({app_name:'Cutline'});
  const response = await fetch(`${api}/tracks/${encodeURIComponent(track.id)}/download?${params}`, {
    signal:AbortSignal.timeout(45000),
  });
  if (!response.ok) throw Error('Audius could not download this track. Try another one.');
  const mime = (response.headers.get('content-type') || '').split(';')[0].toLowerCase();
  const extension = audioExtensions.get(mime);
  if (!extension) {
    await response.body?.cancel();
    throw Error('Audius returned an unsupported audio format.');
  }
  if (Number(response.headers.get('content-length')) > maxBytes) {
    await response.body?.cancel();
    throw Error('This track exceeds the 30 MB import limit.');
  }
  if (!response.body) throw Error('Audius returned an empty track.');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw Error('This track exceeds the 30 MB import limit.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  if (!size) throw Error('Audius returned an empty track.');
  return new File(chunks, 'audius.' + extension, {type:mime});
}
