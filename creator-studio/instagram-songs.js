// Songs from Instagram's own library. Instagram adds the chosen song itself when the Reel is
// posted, so it is never downloaded into the export: `listen` is only a short-lived copy to hear.
import {findSounds} from './instagram-client.js';
import {getExplorerState} from './account-reels.js';
import {vault} from './reel-vault.js';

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

/** With no query, Instagram returns what is trending. */
export async function searchSongs(query, {type = 'music', signal} = {}) {
  const account = songAccount();
  if (!account) throw Error('Connect Instagram in Insights to search its songs.');
  return findSounds(vault, {account:account.id, type, query}, signal);
}

function label(button) {
  const on = button.dataset.instagramSong === chosen?.id;
  button.setAttribute('aria-pressed', String(on));
  button.textContent = on ? 'Added to your post ✓' : 'Add when I post';
}

export function renderSongs(host, songs) {
  host.replaceChildren(...songs.map(song => {
    const row = document.createElement('div');
    row.className = 'lucida-track instagram-song';
    const name = document.createElement('span');
    name.textContent = songName(song) + (song.seconds ? ` · ${Math.floor(song.seconds / 60)}:${String(song.seconds % 60).padStart(2, '0')}` : '');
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
  }));
}
