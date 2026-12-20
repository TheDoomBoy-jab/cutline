import test from 'node:test';
import assert from 'node:assert/strict';
import {
  planSmartMerge, phrasesFromWords, cleanWords, lineSimilarity, wordsFromChunks,
  naturalCompare, partArgs, concatList, outputSize, deliveryCues, subtract, invert, mergedTimeline,
} from '../creator-studio/take-plan.js';

// Build word timings from "text" lines placed at given start times.
function say(lines, {rate = 0.3, gap = 0.05} = {}) {
  const words = [];
  for (const [at, text] of lines) {
    let t = at;
    for (const w of text.split(' ')) { words.push({text: w, start: t, end: t + rate}); t += rate + gap; }
  }
  return words;
}

test('naturalCompare orders camera file names the way people number them', () => {
  assert.deepEqual(['clip10.mp4', 'clip2.mp4', 'Clip1.mov'].sort(naturalCompare), ['Clip1.mov', 'clip2.mp4', 'clip10.mp4']);
});

test('phrases split on long pauses and sentence ends', () => {
  const words = cleanWords(say([[0, 'Hi there.'], [0.75, 'This is new'], [3, 'and this too']]));
  const phrases = phrasesFromWords(words);
  assert.deepEqual(phrases.map(p => p.text), ['Hi there.', 'This is new', 'and this too']);
});

test('lineSimilarity scores in-order shared words', () => {
  assert.equal(lineSimilarity(['a', 'b', 'c'], ['a', 'b', 'c']), 1);
  assert.ok(lineSimilarity(['this', 'serum', 'changed', 'my', 'skin'], ['this', 'serum', 'totally', 'changed', 'my', 'skin']) > 0.9);
  assert.ok(lineSimilarity(['buy', 'now'], ['totally', 'different', 'words']) === 0);
});

test('wordsFromChunks spreads phrase timings over words', () => {
  const words = wordsFromChunks([{timestamp: [1, 2], text: ' one two '}]);
  assert.deepEqual(words.map(w => [w.text, w.start, w.end]), [['one', 1, 1.5], ['two', 1.5, 2]]);
});

test('a retake across clips keeps one take and explains the cut', () => {
  const plan = planSmartMerge([
    {id: 'b', name: 'IMG_0002.mov', duration: 6, words: say([[0.4, 'this serum changed my skin in a week']])},
    {id: 'a', name: 'IMG_0001.mov', duration: 8, words: say([[0.5, 'this serum um changed my uh skin in'], [5, 'so yeah']], {rate: 0.3, gap: 0.4})},
  ]);
  assert.deepEqual(plan.clips.map(c => c.id), ['a', 'b'], 'clips follow file-name order');
  const first = plan.clips[0];
  const repeat = first.cuts.find(c => c.kind === 'repeat');
  assert.ok(repeat, 'the hesitant, incomplete take is cut');
  assert.match(repeat.reason, /Kept the take in IMG_0002\.mov/);
  assert.equal(first.lines[0].kept, false);
  assert.equal(plan.clips[1].lines[0].kept, true);
  assert.equal(plan.takes.length, 1);
  assert.ok(plan.summary.mergedSeconds < plan.summary.sourceSeconds);
});

test('a short line restarted as the next line is cut as a false start', () => {
  const plan = planSmartMerge([{id: 'x', name: 'x.mp4', duration: 10,
    words: say([[0.2, 'So today I'], [2, 'So today I want to show you my morning routine']])}]);
  assert.equal(plan.clips[0].lines[0].kept, false);
  assert.equal(plan.clips[0].lines[0].cut.kind, 'false-start');
});

test('false starts and stutters are cut, the full line is kept', () => {
  const plan = planSmartMerge([{id: 'x', name: 'x.mp4', duration: 10,
    words: say([[0.2, 'So today I'], [1.6, 'So today I want to show you my morning routine'], [6, 'I I love it']])}]);
  const kinds = plan.clips[0].cuts.map(c => c.kind);
  assert.ok(kinds.includes('false-start'));
  assert.ok(kinds.includes('stutter'));
  const restart = plan.clips[0].cuts.find(c => c.kind === 'false-start');
  assert.match(restart.reason, /"So today I" is said again/);
  assert.ok(plan.clips[0].keep.every(r => r.end <= restart.start + 1e-9 || r.start >= restart.end - 1e-9), 'restart removed from kept ranges');
});

test('fillers are removed from kept ranges and lead-in / tail become dead air', () => {
  const words = [
    {text: 'Okay', start: 1.0, end: 1.3}, {text: 'um', start: 1.4, end: 1.8}, {text: 'here', start: 1.9, end: 2.2},
    {text: 'we', start: 2.25, end: 2.4}, {text: 'go', start: 2.45, end: 2.7},
  ];
  const plan = planSmartMerge([{id: 'x', name: 'x.mp4', duration: 5, words}]);
  const clip = plan.clips[0];
  assert.ok(clip.cuts.some(c => c.kind === 'filler' && c.start === 1.4));
  assert.ok(clip.cuts.some(c => c.kind === 'dead-air' && /Lead-in/.test(c.reason)));
  assert.ok(clip.cuts.some(c => c.kind === 'dead-air' && /Tail/.test(c.reason)));
  assert.deepEqual(clip.keep, [{start: 0.8, end: 1.4}, {start: 1.8, end: 2.9}]);
});

test('long pauses inside a clip are tightened', () => {
  const plan = planSmartMerge([{id: 'x', name: 'x.mp4', duration: 12, words: say([[0, 'first line here'], [6, 'second line here']])}]);
  assert.equal(plan.clips[0].keep.length, 2);
  assert.ok(plan.clips[0].cuts.some(c => c.kind === 'dead-air' && c.reason === 'Long pause'));
});

test('a clip with no speech falls back to quiet stretches', () => {
  const plan = planSmartMerge([{id: 'b', name: 'broll.mp4', duration: 6, silent: [{start: 0, end: 1.5}, {start: 4, end: 6}]}]);
  assert.deepEqual(plan.clips[0].keep, [{start: 1.5, end: 4}]);
  assert.equal(mergedTimeline(plan).length, 1);
});

test('delivery cues count fillers, pauses and quiet trailing, and stay a measurement', () => {
  const words = cleanWords([{text: 'I', start: 0, end: .2}, {text: 'uh', start: .3, end: .7}, {text: 'think', start: 1.5, end: 1.8}, {text: 'so', start: 1.9, end: 2.1}]);
  const [phrase] = phrasesFromWords(words, {phraseGap: 1});
  const cues = deliveryCues(phrase, {pace: 3});
  assert.ok(cues.score < 80);
  assert.ok(cues.notes.some(n => /filler/.test(n)));
  assert.ok(cues.notes.some(n => /pauses/.test(n)));
  assert.ok(['steady', 'some hesitation', 'hesitant'].includes(cues.label));
});

test('range helpers', () => {
  assert.deepEqual(subtract([{start: 0, end: 10}], [{start: 2, end: 3}]), [{start: 0, end: 2}, {start: 3, end: 10}]);
  assert.deepEqual(invert([{start: 1, end: 2}], 4), [{start: 0, end: 1}, {start: 2, end: 4}]);
});

test('partArgs normalizes every part; concatList quotes names', () => {
  const args = partArgs({input: 'in.mov', output: 'p0.mp4', keep: [{start: 0.5, end: 2}, {start: 3, end: 4}], width: 1080, height: 1920});
  const filter = args[args.indexOf('-filter_complex') + 1];
  assert.match(filter, /trim=start=0\.500:end=2\.000/);
  assert.match(filter, /concat=n=2:v=1:a=1/);
  const silent = partArgs({input: 'in.mov', output: 'p.mp4', keep: [{start: 0, end: 1}], width: 1080, height: 1920, hasAudio: false});
  assert.match(silent[silent.indexOf('-filter_complex') + 1], /anullsrc/);
  assert.equal(concatList(["a'b.mp4"]), "file 'a'\\''b.mp4'\n");
  assert.deepEqual(outputSize([{width: 1920, height: 1080}, {width: 1920, height: 1080}, {width: 1080, height: 1920}]), {width: 1920, height: 1080});
});

test('a quiet word is never cut and kept words keep their air', () => {
  const words = [
    {text: 'This', start: 1.0, end: 1.2}, {text: 'is', start: 1.25, end: 1.4}, {text: 'really', start: 1.45, end: 1.8, quiet: true},
    {text: 'good.', start: 1.85, end: 2.2},
  ];
  // Envelope: loud speech except the quiet word, silence elsewhere.
  const values = Array.from({length: 80}, (_, i) => { const t = i / 20; return t >= 1 && t < 1.45 ? 0.3 : t >= 1.45 && t < 1.8 ? 0.01 : t >= 1.85 && t < 2.2 ? 0.3 : 0; });
  const plan = planSmartMerge([{id: 'q', name: 'q.mp4', duration: 4, words, envelope: {rate: 20, values}}]);
  const keep = plan.clips[0].keep;
  for (const w of words) assert.ok(keep.some(r => r.start <= w.start - 0.05 && r.end >= w.end), `${w.text} kept whole`);
});

test('editor decisions replace the line rules and only remove whole lines', () => {
  const words = say([[0, 'so today I want to show you this'], [4, 'wait can you move the light'], [8, 'today I want to show you my new serum'], [12, 'it changed my skin']]);
  const rules = planSmartMerge([{id: 'a', name: 'a.mp4', duration: 15, words}]);
  assert.equal(rules.summary.decidedBy, 'rules');
  const plan = planSmartMerge([{id: 'a', name: 'a.mp4', duration: 15, words}], {editor: [
    {i: 0, kind: 'repeat', keep: 2, why: 'Repeated line: the later take is complete.'},
    {i: 1, kind: 'out-of-place', why: 'Does not belong in the video: talking to someone off camera.'},
  ]});
  const lines = plan.clips[0].lines;
  assert.deepEqual(lines.map(l => l.kept), [false, false, true, true]);
  assert.equal(lines[0].cut.by, 'editor');
  assert.match(lines[0].cut.reason, /Kept the take at 0:08/);
  assert.equal(plan.summary.decidedBy, 'editor');
  assert.equal(plan.takes.length, 1);
  // Every word of the kept lines is inside a kept range.
  for (const l of lines.filter(x => x.kept)) for (const w of words.filter(w => w.start >= l.start && w.end <= l.end)) {
    assert.ok(plan.clips[0].keep.some(r => r.start <= w.start && r.end >= w.end));
  }
});
