// Scores the files people download from /cut-test.html.
//
// Usage:
//   npm run accuracy -- results/            every .json file in a folder
//   npm run accuracy -- a.json b.json       chosen files
//   npm run accuracy -- results/ --json     the full numbers, with every mistake

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkResult, scoreResults, EDGE_SECONDS, ENOUGH_VIDEOS} from '../creator-studio/cut-score.js';

const percent = v => v === null ? 'n/a' : `${Math.round(v * 100)}%`;
const time = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const NAMES = {trim: 'Trimming one video ("Apply all")', merge: 'Merging raw takes'};

export function readResults(paths) {
  const files = paths.flatMap(p => fs.statSync(p).isDirectory()
    ? fs.readdirSync(p).filter(f => f.endsWith('.json')).sort().map(f => path.join(p, f)) : [p]);
  return files.map(file => {
    let data;
    try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { throw Error(`${path.basename(file)} is not readable JSON.`); }
    return checkResult(data, path.basename(file));
  });
}

export function report({tools, notes}, {mistakes = 10} = {}) {
  const out = ['# Cutline cut accuracy', ''];
  const tested = Object.entries(tools).filter(([, t]) => t);
  if (!tested.length) out.push('No counted results yet.', '');
  else {
    out.push('| Tool | Videos | People marking | Match | Person\'s cuts Cutline made | Cutline\'s cuts the person made | The same if Cutline cut at random |', '|---|---|---|---|---|---|---|');
    for (const [id, t] of tested) {
      // Random cuts land on the person's cuts as often as the person cuts at all: the floor to beat.
      out.push(`| ${NAMES[id]} | ${t.videos} | ${t.markers} | **${percent(t.match)}**${t.range ? ` (95% range ${percent(t.range[0])} to ${percent(t.range[1])})` : ''} | ${percent(t.recall)} | ${percent(t.precision)} | ${percent(t.chance)} |`);
    }
    out.push('', `Shares are of seconds. Time within ${EDGE_SECONDS} s of an edge the person marked is not scored.`, '');
  }
  for (const [id, t] of tested) {
    if (!t.enough) out.push(`**${NAMES[id]}: only ${t.videos} video${t.videos === 1 ? '' : 's'}.** Mark at least ${ENOUGH_VIDEOS} before publishing this score.`, '');
    if (t.peopleMatch !== null) out.push(`${NAMES[id]}: two people marking the same video matched each other ${percent(t.peopleMatch)}.`, '');
    out.push(`With no allowance at the edges, ${NAMES[id].toLowerCase()} matched ${percent(t.exact.match)}.`, '');
    if (t.mistakes.length) {
      out.push(`## ${NAMES[id]}: mistakes, longest first`, '');
      for (const m of t.mistakes.slice(0, mistakes)) {
        out.push(`- ${m.clip} (${m.clipId.slice(0, 6)}), ${time(m.start)} to ${time(m.end)}: ${m.type === 'wrong' ? `cut something ${m.marker} kept (${m.kind || 'no reason given'})` : `kept something ${m.marker} cut`}`);
      }
      if (t.mistakes.length > mistakes) out.push(`- and ${t.mistakes.length - mistakes} more (see --json)`);
      out.push('');
    }
  }
  for (const note of notes) out.push(`Note: ${note}`);
  return out.join('\n').trimEnd();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const paths = args.filter(a => !a.startsWith('--'));
  if (!paths.length) {
    console.error('Give a folder or files downloaded from /cut-test.html, for example: npm run accuracy -- results/');
    process.exitCode = 1;
  } else {
    try {
      const scored = scoreResults(readResults(paths));
      console.log(args.includes('--json') ? JSON.stringify(scored, null, 2) : report(scored));
    } catch (error) { console.error(error.message); process.exitCode = 1; }
  }
}
