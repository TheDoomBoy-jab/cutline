import {spotifyTrackUrl} from '../../spotify-reference.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control','private, max-age=300');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.setHeader('Allow','GET');
    return res.status(405).json({error:'Use GET.'});
  }
  const url = spotifyTrackUrl(new URL(req.url || '/', 'http://localhost').searchParams.get('url'));
  if (!url) return res.status(400).json({error:'Paste a full Spotify track link.'});
  try {
    const upstream = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`,{
      redirect:'error',signal:AbortSignal.timeout(10_000),
    });
    if (!upstream.ok) return res.status(502).json({error:'Spotify could not find that track.'});
    const data = await upstream.json();
    const title = typeof data.title === 'string' ? data.title.slice(0,160) : '';
    const image = typeof data.thumbnail_url === 'string' && /^https:\/\/(?:i\.scdn\.co|image-cdn-[a-z0-9-]+\.spotifycdn\.com)\/image\/[A-Za-z0-9]+$/.test(data.thumbnail_url)
      ? data.thumbnail_url : null;
    if (!title) throw Error('No title');
    return res.status(200).json({title,url,image});
  } catch {
    return res.status(502).json({error:'Spotify lookup is unavailable. Open the track in Spotify instead.'});
  }
}
