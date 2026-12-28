import {respond} from '../_lib/instagram.js';
import {openAccount} from '../_lib/instagram-connections.js';
import {VaultError} from '../_lib/vault.js';
import {instagramCode, metricNumber} from '../../reel-metrics.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return respond(res, 405, {error:'Use POST.'}, {Allow:'POST'});
  const {query, searchKey} = req.body || {};
  if (typeof query !== 'string' || !query.trim() || query.trim().length > 100 ||
      typeof searchKey !== 'string' || !/^[\x21-\x7e]{8,256}$/.test(searchKey)) {
    return respond(res, 400, {error:'Enter a search topic and a valid SocialKit access key.'});
  }

  try {
    await openAccount(req);
    const url = new URL('https://api.socialkit.dev/instagram/reels-search');
    url.searchParams.set('query',query.trim());
    const upstream = await fetch(url,{
      headers:{'x-access-key':searchKey}, redirect:'error', signal:AbortSignal.timeout(14_000),
    });
    if ([401,403].includes(upstream.status)) return respond(res, 403, {error:'SocialKit rejected this key.'});
    if (upstream.status === 402) return respond(res, 402, {error:'Your SocialKit key is out of credits.'});
    if (upstream.status === 429) return respond(res, 429, {error:'SocialKit is rate limiting searches. Try again shortly.'});
    if (!upstream.ok) return respond(res, 502, {error:'SocialKit could not return results for this topic. Try a more specific hashtag.'});
    const payload = await upstream.json();
    if (!payload.success || !Array.isArray(payload.data?.items)) {
      return respond(res, 502, {error:'SocialKit did not return a usable public sample.'});
    }
    const reels = new Map();
    for (const item of payload.data.items.slice(0,12)) {
      const code = instagramCode(item?.url);
      if (item?.type !== 'reel' || !code || reels.has(code)) continue;
      const rawAudio = item.audio || item.music || item.sound || null;
      const audioTitle = typeof rawAudio?.title === 'string' ? rawAudio.title.slice(0, 140) : '';
      const audioArtist = typeof rawAudio?.artist === 'string' ? rawAudio.artist.slice(0, 80) : '';
      const audioId = typeof rawAudio?.audio_id === 'string' && /^\d{4,32}$/.test(rawAudio.audio_id) ? rawAudio.audio_id : '';
      reels.set(code,{
        url:'https://www.instagram.com/reel/' + code + '/',
        caption:typeof item.caption === 'string' ? item.caption.slice(0,500) : '',
        username:typeof item.author?.username === 'string' ? item.author.username.slice(0,32) : '',
        views:metricNumber(item.views), duration:metricNumber(item.duration) || null,
        timestamp:Number.isSafeInteger(item.timestamp) && item.timestamp > 0 && item.timestamp <= Date.now()/1000
          ? item.timestamp : null,
        audio: audioTitle ? {title: audioTitle, artist: audioArtist, audioId, isOriginal: Boolean(rawAudio?.is_original)} : null,
      });
    }
    return respond(res, 200, {reels:[...reels.values()]});
  } catch (error) {
    if (error instanceof VaultError) return respond(res, error.status, {error:error.message});
    return respond(res, 502, {error:'Could not complete the public Reel search. Try again shortly.'});
  }
}
