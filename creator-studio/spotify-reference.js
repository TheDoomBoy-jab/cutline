const trackId = /^[A-Za-z0-9]{22}$/;

export function spotifyTrackUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.hostname !== 'open.spotify.com') return null;
    const match = url.pathname.match(/^\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]{22})\/?$/i);
    return match && trackId.test(match[1]) ? `https://open.spotify.com/track/${match[1]}` : null;
  } catch { return null; }
}
