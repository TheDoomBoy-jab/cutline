import {patterns} from './catalog.js';

const element = (tag, text) => Object.assign(document.createElement(tag), {textContent: text});

const root = document.querySelector('#cards');
for (const pattern of patterns) {
  const card = document.createElement('article');
  card.className = 'card';
  const beats = document.createElement('ol');
  beats.append(...pattern.beats.map(beat => element('li', beat.label)));
  card.append(element('h2', pattern.name), element('small', pattern.origin), element('p', pattern.description), beats);
  root.append(card);
}
