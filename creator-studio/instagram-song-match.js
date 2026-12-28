// Instagram pads its answers with songs that have nothing to do with the search, and never says
// which ones match. This sorts them the way a listener expects: the artist's songs first, then
// other matches, and everything else kept apart.
const words = text => String(text ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const has = (wanted, found) => wanted.every(word => found.includes(word));

export function sortSongs(query, songs) {
  const wanted = words(query);
  const byArtist = [], matches = [], unrelated = [];
  for (const song of songs) {
    const artist = words(song.artist), all = [...words(song.title), ...artist];
    if (!wanted.length || has(wanted, all)) (wanted.length && !song.original && has(wanted, artist) ? byArtist : matches).push(song);
    else if (wanted.every(word => word.length > 2 && all.some(other => other.startsWith(word)))) matches.push(song);
    else unrelated.push(song);
  }
  // Released songs come before sounds other people uploaded.
  matches.sort((a, b) => Boolean(a.original) - Boolean(b.original));
  return {byArtist, matches, unrelated};
}
