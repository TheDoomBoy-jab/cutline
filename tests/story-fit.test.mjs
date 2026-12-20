import test from 'node:test';
import assert from 'node:assert/strict';
import {patterns} from '../creator-studio/catalog.js';
import {beatKind, measureStory, scorePattern, rankPatterns, findStoryGaps, storyProtectedRanges,
  reorderedSegments, summarizeShapeHistory, simulationInputs, ARC_FOR_PATTERN} from '../creator-studio/story-fit.js';
import {readReelOutcome, recordShapeExport, guessShapeForReel, tagReelShape, readShapeTags} from '../creator-studio/story-learning.js';
import {cleanPatterns} from '../creator-studio/atlas-client.js';
import {simulateAudiencePropagation} from '../creator-studio/audience-sim.js';

// A 10 s clip: quiet for 2 s, talking, a slow quiet middle, and its big moment at 8 s.
function slowRevealClip() {
  const levels = [];
  for (let at = 0; at < 10; at += 0.05) {
    let rms = 0.002;
    if (at >= 2 && at < 4.5) rms = 0.05;
    if (at >= 6.2 && at < 7.6) rms = 0.06;
    if (at >= 7.6 && at < 8.8) rms = 0.2;
    levels.push({at, rms});
  }
  const motion = [];
  for (let at = 0.35; at < 10; at += 0.35) motion.push({at, difference: at >= 7.5 && at < 8.8 ? 40 : 3});
  return {
    duration: 10,
    audio: {levels, silent: [{start: 0, end: 2}, {start: 4.5, end: 6.2}, {start: 8.8, end: 10}], peaks: [7.7]},
    frames: {cuts: [{at: 3}, {at: 7.5}], motion, sampleInterval: 0.35},
  };
}

test('beat kinds come from the beat words', () => {
  assert.equal(beatKind('Show the surprising outcome'), 'outcome');
  assert.equal(beatKind('Expose the unanswered question'), 'setup');
  assert.equal(beatKind('Add one clear piece of evidence'), 'change');
  assert.equal(beatKind('Connect the payoff to the next episode'), 'close');
  for (const p of patterns) for (const b of p.beats) assert.notEqual(beatKind(b.label), 'any', b.label);
});

test('measures the real hook and the biggest moment', () => {
  const m = measureStory(slowRevealClip());
  assert.ok(m.strongestAt >= 7.5 && m.strongestAt <= 8.8, `strongest ${m.strongestAt}`);
  assert.equal(m.firstActiveAt, 2);
  assert.equal(m.openingQuiet, 2);
  assert.equal(measureStory({duration: 0}), null);
  assert.equal(measureStory({duration: 5}), null, 'no signals, no claims');
});

test('patterns get a fit score and a per-beat reading', () => {
  const m = measureStory(slowRevealClip());
  const scored = scorePattern(patterns[0], m);
  assert.ok(scored.fit >= 0 && scored.fit <= 100);
  assert.equal(scored.beats.length, patterns[0].beats.length);
  for (const b of scored.beats) assert.ok(b.score >= 0 && b.score <= 1);
  const ranked = rankPatterns(patterns, m);
  assert.equal(ranked.length, patterns.length);
  for (let i = 1; i < ranked.length; i++) assert.ok(ranked[i - 1].rankScore >= ranked[i].rankScore);
});

test('a clip that opens on its big moment fits payoff-first better than one that ends on it', () => {
  const late = measureStory(slowRevealClip());
  const clip = slowRevealClip();
  // Same signals, reversed in time: the big moment is now at the start.
  clip.audio.levels = clip.audio.levels.map(l => ({at: +(9.95 - l.at).toFixed(2), rms: l.rms})).reverse();
  clip.frames.motion = clip.frames.motion.map(p => ({at: +(10 - p.at).toFixed(2), difference: p.difference})).reverse();
  clip.audio.silent = [{start: 0, end: 0.05}];
  const early = measureStory(clip);
  assert.ok(scorePattern(patterns[0], early).fit > scorePattern(patterns[0], late).fit);
});

test('gaps say what is wrong in plain words and carry fixes', () => {
  const m = measureStory(slowRevealClip());
  const scored = scorePattern(patterns.find(p => p.id === 'mystery-reveal'), m);
  const gaps = findStoryGaps(scored, m);
  const ids = gaps.map(g => g.id);
  assert.ok(ids.includes('outcome-late'));
  assert.ok(ids.includes('late-hook'));
  assert.ok(ids.includes('slow-middle'));
  const reorder = gaps.find(g => g.id === 'outcome-late').fix;
  assert.equal(reorder.type, 'reorder');
  assert.ok(reorder.scene.start >= 7 && reorder.scene.end === 10);
  const trim = gaps.find(g => g.id === 'late-hook').fix;
  assert.equal(trim.type, 'cut');
  assert.equal(trim.cuts[0].start, 0);
  for (const g of gaps) assert.doesNotMatch(g.title + g.detail, /undefined|NaN/);
});

test('fixes never cut a spoken line or a story moment', () => {
  const m = measureStory(slowRevealClip());
  const scored = scorePattern(patterns[0], m);
  const speech = [{start: 4.8, end: 5.6, text: 'wait for it'}, {start: 0.5, end: 1.2, text: 'hi'}];
  const gaps = findStoryGaps(scored, m, speech);
  assert.equal(gaps.find(g => g.id === 'slow-middle').fix, null);
  assert.equal(gaps.find(g => g.id === 'late-hook').fix, null);
  assert.match(gaps.find(g => g.id === 'late-hook').note, /hi/);
  const keep = storyProtectedRanges(scored, m);
  assert.ok(keep.some(r => r.story && r.start <= m.strongestAt && r.end >= m.strongestAt));
});

test('payoff-first order keeps every kept second, once', () => {
  const segments = [{start: 0, end: 2}, {start: 3, end: 10}];
  const out = reorderedSegments(segments, {start: 7.5, end: 10});
  assert.deepEqual(out[0], {start: 7.5, end: 10});
  const total = s => s.reduce((sum, x) => sum + x.end - x.start, 0);
  assert.equal(+total(out).toFixed(2), +total(segments).toFixed(2));
  assert.equal(reorderedSegments(segments, {start: 2, end: 3}), null, 'scene already cut');
});

test('account history only nudges the ranking', () => {
  const history = summarizeShapeHistory({
    a: {patternId: 'before-after', avgWatchSeconds: 6, skipRate: 30},
    b: {patternId: 'mystery-reveal', avgWatchSeconds: 4, skipRate: 55},
  });
  assert.equal(history['before-after'].best, true);
  assert.ok(history['before-after'].boost > 0 && history['before-after'].boost <= 8);
  assert.equal(history['mystery-reveal'].boost, 0);
  const m = measureStory(slowRevealClip());
  const ranked = rankPatterns(patterns, m, history);
  const plain = rankPatterns(patterns, m);
  for (const r of ranked) assert.equal(r.fit, plain.find(p => p.id === r.id).fit, 'fit number never changes');
});

test('simulator sees the restructured story', () => {
  const m = measureStory(slowRevealClip());
  const gaps = findStoryGaps(scorePattern(patterns[0], m), m);
  const inputs = simulationInputs({moments: m, fixes: gaps.map(g => g.fix).filter(Boolean)});
  assert.equal(inputs.restructured.payoffAtSeconds, 0);
  assert.equal(inputs.restructured.initialSilenceSeconds, 0);
  const base = {duration: 10, audioStatus: 'audible', count: 100, seed: 4242};
  const run = v => simulateAudiencePropagation({...base, ...v, opening: {initialSilenceSeconds: v.initialSilenceSeconds}});
  assert.ok(run(inputs.restructured).holdPct >= run(inputs.original).holdPct);
  // Unchanged callers see the old behaviour.
  assert.deepEqual(simulateAudiencePropagation({duration: 10}).holdPct, simulateAudiencePropagation({duration: 10, payoffAtSeconds: null}).holdPct);
});

test('every catalog pattern maps to an arc Pattern Atlas accepts', async () => {
  const config = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../creator-studio/config.json', import.meta.url), 'utf8'));
  for (const p of patterns) assert.ok(config.arcs.includes(ARC_FOR_PATTERN[p.id]), p.id);
});

test('live patterns are cleaned before use', () => {
  const out = cleanPatterns([
    {id: 'ok-one', name: 'Ok', description: '<b>x</b>', beats: [{at: 0.5, label: 'b'}, {at: 0, label: 'a'}]},
    {id: 'Bad Id', name: 'x', beats: [{at: 0, label: 'a'}, {at: 1, label: 'b'}]},
    {id: 'short', name: 'x', beats: [{at: 0, label: 'a'}]},
    {id: 'range', name: 'x', beats: [{at: 0, label: 'a'}, {at: 4, label: 'b'}]},
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].description, 'bx/b');
  assert.deepEqual(out[0].beats.map(b => b.label), ['a', 'b']);
  assert.deepEqual(cleanPatterns(null), []);
});

test('story tags and exports learn per Reel', () => {
  const store = new Map();
  const storage = {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v)};
  assert.deepEqual(readReelOutcome({media_reel_avg_watch_time: 5400, media_reel_skip_rate: 41.26}), {avgWatchSeconds: 5.4, skipRate: 41.3});
  assert.deepEqual(readReelOutcome({media_reel_skip_rate: 0.4}), {avgWatchSeconds: null, skipRate: 40});
  recordShapeExport('before-after', storage, Date.parse('2026-12-10T10:00:00Z'));
  assert.equal(guessShapeForReel('2026-12-12', storage), 'before-after');
  assert.equal(guessShapeForReel('2026-12-30', storage), null, 'too long after');
  assert.equal(guessShapeForReel('2026-12-01', storage), null, 'before the export');
  tagReelShape('r1', 'before-after', {media_reel_avg_watch_time: 6000, media_reel_skip_rate: 30}, storage);
  assert.equal(readShapeTags(storage).r1.avgWatchSeconds, 6);
  tagReelShape('r1', '', null, storage);
  assert.deepEqual(readShapeTags(storage), {});
});
