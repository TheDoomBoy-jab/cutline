// Songs from Instagram's own library. Instagram adds the chosen song itself when the Reel is
// posted, so it is never downloaded into the export: `listen` is only a short-lived copy to hear.
import {findSounds} from './instagram-client.js';
import {getExplorerState} from './account-reels.js';
import {vault} from './reel-vault.js';
import {sortSongs} from './instagram-song-match.js';

let chosen = null;
export const chosenSong = () => chosen;
export const songName = ({title, artist}) => [title, artist].filter(Boolean).join(' · ');

export function chooseSong(song) {
  chosen = song;
  for (const button of document.querySelectorAll('[data-instagram-song]')) label(button);
  document.dispatchEvent(new CustomEvent('cutline-instagram-song', {detail:song}));
}

const songAccount = () => {
  const {songs, accounts} = getExplorerState();
  return songs ? accounts.find(account => account.canPublish) : undefined;
};
export const songsAvailable = () => Boolean(songAccount());

/** Songs and, with a query, original sounds too. With no query, Instagram returns what is trending. */
export async function searchSongs(query, {type = 'all', signal} = {}) {
  const account = songAccount();
  if (!account) throw Error('Connect Instagram in Insights to search its songs.');
  const types = type !== 'all' ? [type] : query ? ['music','original_sound'] : ['music'];
  const ask = async each => (await findSounds(vault, {account:account.id, type:each, query}, signal))
    .map(song => ({...song, original:each === 'original_sound'}));
  // Original sounds are an extra: losing them must not hide the songs.
  const answers = await Promise.all(types.map((each, index) => index ? ask(each).catch(() => []) : ask(each)));
  return answers.flat();
}

function label(button) {
  const on = button.dataset.instagramSong === chosen?.id;
  button.setAttribute('aria-pressed', String(on));
  button.textContent = on ? 'Added to your post ✓' : 'Add when I post';
}

/** Lists the results, matches first, and returns what to tell the creator about them. */
export function showSongs(host, query, songs, type = 'all') {
  const {byArtist, matches, unrelated} = sortSongs(query, songs);
  const heading = text => Object.assign(document.createElement('h4'), {className:'instagram-song-heading', textContent:text});
  const section = (title, list) => list.length ? [...(title ? [heading(title)] : []), ...list.map(songRow)] : [];
  host.replaceChildren(
    ...section(byArtist.length ? 'Songs by ' + byArtist[0].artist : '', byArtist),
    ...section(byArtist.length ? 'More matches' : '', matches),
    ...section('Not a match, but Instagram allows these', unrelated.filter(song => !song.original).slice(0, 5)),
  );
  const listen = 'Listen, then choose the one Instagram should add when you post.';
  if (!query) return songs.length ? listen : 'Instagram has nothing trending to show right now.';
  const found = [...byArtist, ...matches];
  if (type === 'original_sound' ? found.length : found.some(song => !song.original)) return listen;
  return `Instagram doesn’t let other apps use a ${type === 'original_sound' ? 'sound' : 'song or artist'} called “${query}”. To use it, add it in the Instagram app when you post.`
    + (found.length ? ' The sounds below were uploaded by other people.' : '');
}

function songRow(song) {
  const row = document.createElement('div');
  row.className = 'lucida-track instagram-song';
  const name = document.createElement('span');
  name.textContent = (song.original ? 'Original sound: ' : '') + songName(song) + (song.seconds ? ` · ${Math.floor(song.seconds / 60)}:${String(song.seconds % 60).padStart(2, '0')}` : '');
  row.append(name);
  if (song.listen) {
    const player = document.createElement('audio');
    player.controls = true;
    player.preload = 'none';
    player.src = song.listen;
    player.setAttribute('aria-label', 'Listen to ' + song.title);
    player.addEventListener('play', () => {
      for (const other of document.querySelectorAll('.instagram-song audio')) if (other !== player) other.pause();
    });
    row.append(player);
  } else if (song.link) {
    const link = document.createElement('a');
    link.href = song.link; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.textContent = 'Listen on Instagram';
    row.append(link);
  }
  const use = document.createElement('button');
  use.type = 'button';
  use.className = 'button';
  use.dataset.instagramSong = song.id;
  use.addEventListener('click', () => chooseSong(chosen?.id === song.id ? null : song));
  label(use);
  row.append(use);
  return row;
}
