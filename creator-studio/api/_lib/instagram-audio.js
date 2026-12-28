export function audioConfiguration(input) {
  if (!/^[0-9]{1,30}$/.test(input?.id ?? '') || typeof input.id !== 'string') return null;
  const {musicVolume, videoVolume} = input;
  if (!Number.isInteger(musicVolume) || musicVolume < 1 || musicVolume > 100 ||
      !Number.isInteger(videoVolume) || videoVolume < 1 || videoVolume > 100) return null;
  return {audio_id:input.id, audio_volume:musicVolume, video_volume:videoVolume};
}

function metaUrl(value, domains) {
  if (!URL.canParse(value)) return null;
  const {protocol, hostname, username, password, href} = new URL(value);
  return protocol === 'https:' && !username && !password &&
    domains.some(domain => hostname === domain || hostname.endsWith('.' + domain)) ? href : null;
}

export async function findInstagramAudio(graph, userId, type, query) {
  const params = new URLSearchParams({user_id:userId, audio_type:type, ...(query ? {search_query:query} : {})});
  const result = await graph('ig_audio?' + params);
  if (!Array.isArray(result?.audio)) throw Error('Invalid Instagram audio response');
  const tracks = new Map();
  for (const track of result.audio) {
    const id = track?.audio_id;
    if (typeof id !== 'string' || !/^\d{1,30}$/.test(id) || !track.title) continue;
    tracks.set(id, {
      id, title:String(track.title).slice(0,160),
      artist:String(track.display_artist || track.ig_username || '').slice(0,100),
      seconds:Number.isFinite(track.duration_in_ms) && track.duration_in_ms > 0 ? Math.round(track.duration_in_ms / 1000) : null,
      // Meta's temporary listening copy. It is for previews only, never for an export.
      listen:metaUrl(track.download_url, ['fbcdn.net','cdninstagram.com']),
      link:metaUrl(track.on_platform_audio_preview_link, ['instagram.com']),
    });
    if (tracks.size === 20) break;
  }
  return [...tracks.values()];
}
