// Scores Cutline's cuts against the cuts a person marked on the same video.
// Pure functions, shared by cut-test.html and scripts/cut-accuracy.mjs.
//
// Two questions, both in seconds of video:
//   recall     of the time the person cut, how much did Cutline cut too?
//   precision  of the time Cutline cut, how much did the person cut too?
// "match" is their harmonic mean (F1), so removing everything or nothing scores badly.

export const FORMAT = 'cutline-cut-test';
export const VERSION = 1;
// Nobody marks a cut to the exact frame, and Cutline leaves a little air around
// speech. Time this close to an edge the person marked is not scored either way.
export const EDGE_SECONDS = 0.25;
// Below this many videos a score says little about the next video.
export const ENOUGH_VIDEOS = 15;

const seconds = ranges => ranges.reduce((sum, r) => sum + r.end - r.start, 0);
const ratio = (part, whole) => whole > 1e-9 ? part / whole : null;

/** Sorted, clamped and joined ranges. */
export function tidyRanges(ranges = [], duration = Infinity) {
  const out = [];
  const valid = ranges.map(r => ({...r, start: Math.max(0, Number(r.start)), end: Math.min(duration, Number(r.end))}))
    .filter(r => Number.isFinite(r.start) && Number.isFinite(r.end) && r.end > r.start)
    .sort((a, b) => a.start - b.start);
  for (const r of valid) {
    const last = out.at(-1);
    if (last && r.start <= last.end + 1e-6) {
      last.end = Math.max(last.end, r.end);
      if (r.kind && !last.kind?.split(' + ').includes(r.kind)) last.kind = last.kind ? `${last.kind} + ${r.kind}` : r.kind;
    } else out.push({start: r.start, end: r.end, ...(r.kind ? {kind: r.kind} : {})});
  }
  return out;
}

/** The parts of a video that are not in `ranges`. */
export function outside(ranges, duration) {
  const out = [];
  let at = 0;
  for (const r of tidyRanges(ranges, duration)) {
    if (r.start > at) out.push({start: at, end: r.start});
    at = r.end;
  }
  if (at < duration) out.push({start: at, end: duration});
  return out;
}

export function overlap(a, b) {
  let sum = 0;
  for (const x of a) for (const y of b) sum += Math.max(0, Math.min(x.end, y.end) - Math.max(x.start, y.start));
  return sum;
}

function edgeZones(human, duration, edge) {
  const zones = [];
  for (const r of human) {
    // Inside a short cut the zone shrinks, so the cut itself is always scored.
    const inner = Math.min(edge, (r.end - r.start) / 4);
    if (r.start > 0.01) zones.push({start: r.start - edge, end: r.start + inner});
    if (r.end < duration - 0.01) zones.push({start: r.end - inner, end: r.end + edge});
  }
  return zones;
}

function without(ranges, holes, duration) {
  const allowed = outside(holes, duration);
  return ranges.flatMap(r => allowed.map(a => ({start: Math.max(r.start, a.start), end: Math.min(r.end, a.end)})))
    .filter(r => r.end > r.start);
}

/** One video (or one raw take): {duration, human: [{start,end}], cutline: [{start,end,kind?}]} */
export function scoreClip({duration, human = [], cutline = []}, {edge = EDGE_SECONDS} = {}) {
  if (!(Number.isFinite(duration) && duration > 0)) throw Error('A clip needs a duration.');
  const person = tidyRanges(human, duration);
  const machine = tidyRanges(cutline, duration);
  const zones = edgeZones(person, duration, edge);
  const p = without(person, zones, duration), m = without(machine, zones, duration);
  const covered = (cut, by) => overlap([cut], by) / (cut.end - cut.start);
  const missed = person.filter(cut => covered(cut, machine) < 0.5);
  const wrong = machine.filter(cut => covered(cut, person) < 0.5);
  return {
    duration,
    scored: {human: seconds(p), cutline: seconds(m), both: overlap(p, m), total: duration - seconds(tidyRanges(zones, duration))},
    exact: {human: seconds(person), cutline: seconds(machine), both: overlap(person, machine), total: duration},
    cuts: {human: person.length, found: person.length - missed.length, cutline: machine.length, wrong: wrong.length},
    missed, wrong,
  };
}

function rates({human, cutline, both, total}) {
  const recall = ratio(both, human), precision = ratio(both, cutline);
  return {recall, precision, match: ratio(2 * both, human + cutline), chance: ratio(human, total)};
}

const add = (a, b, weight = 1) => Object.fromEntries(Object.keys(b).map(k => [k, (a?.[k] ?? 0) + b[k] * weight]));

/** Pools scored clips, so a long video counts for more than a short one. */
export function pool(scores) {
  let scored, exact, cuts;
  for (const {weight = 1, ...s} of scores) {
    scored = add(scored, s.scored, weight); exact = add(exact, s.exact, weight); cuts = add(cuts, s.cuts, weight);
  }
  if (!scored) return null;
  return {...rates(scored), exact: rates(exact), seconds: exact, cuts};
}

// Same input, same range: a small seeded generator instead of Math.random.
function seeded(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 95% range for the match score, from resampling whole videos. Null below 5 videos. */
export function matchRange(videos, rounds = 2000) {
  if (videos.length < 5) return null;
  const random = seeded(20261222);
  const values = [];
  for (let i = 0; i < rounds; i++) {
    const picked = Array.from({length: videos.length}, () => videos[Math.floor(random() * videos.length)]);
    const value = pool(picked.flat()).match;
    if (value !== null) values.push(value);
  }
  if (!values.length) return null;
  values.sort((a, b) => a - b);
  return [values[Math.floor(values.length * 0.025)], values[Math.min(values.length - 1, Math.floor(values.length * 0.975))]];
}

/** Checks one downloaded result. Throws with a plain reason if it can't be scored. */
export function checkResult(result, name = 'This file') {
  if (result?.format !== FORMAT) throw Error(`${name} is not a Cutline cut test.`);
  if (result.version !== VERSION) throw Error(`${name} was made by another version of the cut test.`);
  if (!['trim', 'merge'].includes(result.tool)) throw Error(`${name} does not say which Cutline tool was tested.`);
  if (!String(result.marker || '').trim()) throw Error(`${name} does not say who marked it.`);
  if (!Array.isArray(result.clips) || !result.clips.length) throw Error(`${name} has no videos in it.`);
  for (const clip of result.clips) {
    if (!clip.id || !(Number.isFinite(clip.duration) && clip.duration > 0) || !Array.isArray(clip.human) || !Array.isArray(clip.cutline)) {
      throw Error(`${name} has an incomplete video (${clip.label || clip.id || 'no name'}).`);
    }
  }
  return result;
}

// "One finished video" files hold separate videos; a raw-takes file is one Reel.
function videosIn(result) {
  const list = result.tool === 'trim' ? result.clips.map(c => [c]) : [result.clips];
  return list.map(clips => ({key: `${result.tool}:${clips.map(c => c.id).sort().join(',')}`, clips, result}));
}

/** Scores every result file together, one score per Cutline tool. */
export function scoreResults(results) {
  const notes = [];
  const counted = results.filter(r => r.independent === true);
  if (counted.length < results.length) notes.push(`${results.length - counted.length} file(s) left out: the marker had seen Cutline's cuts or helped build it.`);
  const tools = {};
  for (const tool of ['trim', 'merge']) {
    const videos = new Map(); // video -> marker -> newest marking
    for (const result of counted.filter(r => r.tool === tool)) {
      for (const video of videosIn(result)) {
        const markers = videos.get(video.key) || new Map();
        videos.set(video.key, markers);
        const who = String(result.marker).trim().toLowerCase();
        const earlier = markers.get(who);
        if (earlier) notes.push(`${result.marker} marked ${video.clips[0].label} twice; the newer marking counts.`);
        if (!earlier || String(result.createdAt) > String(earlier.result.createdAt)) markers.set(who, video);
      }
    }
    if (!videos.size) { tools[tool] = null; continue; }
    const perVideo = [], people = [], mistakes = [];
    for (const markers of videos.values()) {
      const markings = [...markers.values()];
      // Two people on one video share its weight, so it is not counted twice.
      perVideo.push(markings.flatMap(m => m.clips.map(clip => {
        const score = scoreClip(clip);
        for (const type of ['missed', 'wrong']) for (const cut of score[type]) mistakes.push({type, clip: clip.label, clipId: clip.id, marker: m.result.marker, ...cut});
        return {...score, weight: 1 / markings.length};
      })));
      for (let i = 0; i < markings.length; i++) for (let j = i + 1; j < markings.length; j++) {
        for (const clip of markings[i].clips) {
          const other = markings[j].clips.find(c => c.id === clip.id);
          people.push(scoreClip({duration: clip.duration, human: clip.human, cutline: other.human}));
        }
      }
    }
    tools[tool] = {
      videos: videos.size, markers: new Set([...videos.values()].flatMap(m => [...m.keys()])).size,
      ...pool(perVideo.flat()), range: matchRange(perVideo),
      peopleMatch: pool(people)?.match ?? null, enough: videos.size >= ENOUGH_VIDEOS,
      mistakes: mistakes.sort((a, b) => (b.end - b.start) - (a.end - a.start)),
    };
  }
  return {tools, notes};
}
