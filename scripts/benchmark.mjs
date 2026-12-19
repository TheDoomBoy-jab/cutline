// Deterministic benchmark for Cutline using its real browser modules.
// Runs Cutline's cut planner and Pattern Atlas reorder over fixture timelines:
//   1. Raw Reel (no edits)
//   2. Cutline local cuts (quiet / static-shot cuts, no Pattern Atlas)
//   3. Cutline + Pattern Atlas (payoff-first scene order)
//
// The first fixture is measured from creator-studio/judge-sample.mp4 (audio
// through analyzer.js analyzeLevels, frames through a Node port of
// analyzeFrames); tests/benchmark-fixture.test.mjs re-measures its audio when
// ffmpeg is available. The other fixtures are synthetic timelines.
//
// "Final scene starts at" is read from the reorder plan's segment order. The
// payoff-first pattern always moves the final scene to the opening, so that
// column shows the structural change, not a measured viewer outcome.
// Zero external dependencies.
//
// Usage:
//   node scripts/benchmark.mjs
//   node scripts/benchmark.mjs --json

import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {suggestAllCuts, applyCutSuggestions, retainedSegments} from '../creator-studio/cut-plan.js';
import {assessOpening} from '../creator-studio/opening-analysis.js';
import {scenesFromCuts, choosePayoffPattern, payoffFirstPlan} from '../creator-studio/judge-plan.js';
import {patterns} from '../pattern-atlas/catalog.js';

export const FIXTURES = [
  {
    // Measured from creator-studio/judge-sample.mp4 (three still scenes, no quiet opening).
    id: 'judge-sample',
    label: 'Judge sample (measured)',
    measured: true,
    duration: 9.07,
    audio: {status: 'audible', silent: [{start: 1.15, end: 2.65}, {start: 4.05, end: 6.15}, {start: 7.7, end: 9.07}], peaks: [0.15, 0.6, 2.7, 3.35, 3.75, 6.2, 6.65, 7.5]},
    frames: {
      cuts: [{at: 2.8}, {at: 6.3}],
      sampleInterval: 0.35,
      motion: [{at: 0.35, difference: 0}, {at: 0.7, difference: 0}, {at: 1.05, difference: 0}, {at: 1.4, difference: 0}, {at: 1.75, difference: 0}, {at: 2.1, difference: 0}, {at: 2.45, difference: 0}, {at: 2.8, difference: 35.2}, {at: 3.15, difference: 0}, {at: 3.5, difference: 0}, {at: 3.85, difference: 0}, {at: 4.2, difference: 0}, {at: 4.55, difference: 0}, {at: 4.9, difference: 0}, {at: 5.25, difference: 0}, {at: 5.6, difference: 0}, {at: 5.95, difference: 0}, {at: 6.3, difference: 5.7}, {at: 6.65, difference: 0}, {at: 7, difference: 0}, {at: 7.35, difference: 0}, {at: 7.7, difference: 0}, {at: 8.05, difference: 0}, {at: 8.4, difference: 0}, {at: 8.75, difference: 0}],
    },
    niche: 'education',
    goal: 'demonstrate',
  },
  {
    id: 'coding-demo',
    label: 'Coding walkthrough (synthetic)',
    duration: 24.0,
    audio: {status: 'audible', silent: [{start: 0, end: 1.8}, {start: 8.0, end: 9.6}, {start: 16.2, end: 17.7}], peaks: [2.1, 10.4, 20.5]},
    frames: {
      cuts: [{at: 4.8}, {at: 11.2}, {at: 18.0}],
      sampleInterval: 0.5,
      motion: [
        {at: 0.5, difference: 1.8}, {at: 1.0, difference: 2.1}, {at: 1.5, difference: 3.4},
        {at: 2.5, difference: 9.5}, {at: 5.0, difference: 26.0}, {at: 8.5, difference: 4.2},
        {at: 9.0, difference: 3.9}, {at: 11.5, difference: 24.0}, {at: 18.2, difference: 29.0},
      ],
    },
    niche: 'technology',
    goal: 'teach',
  },
  {
    id: 'dance-clip',
    label: 'Dance clip (synthetic)',
    duration: 20.0,
    audio: {status: 'audible', silent: [{start: 0, end: 0.7}, {start: 11.0, end: 12.3}], peaks: [0.9, 5.2, 13.0, 17.8]},
    frames: {
      cuts: [{at: 3.2}, {at: 7.4}, {at: 12.6}, {at: 16.1}],
      sampleInterval: 0.5,
      motion: [
        {at: 0.5, difference: 4.5}, {at: 1.0, difference: 19.2}, {at: 2.0, difference: 22.8},
        {at: 3.5, difference: 34.0}, {at: 7.5, difference: 32.0}, {at: 12.8, difference: 35.0},
        {at: 16.3, difference: 30.0},
      ],
    },
    niche: 'lifestyle',
    goal: 'entertain',
  },
  {
    id: 'recipe-flip',
    label: 'Cooking reveal (synthetic)',
    duration: 18.0,
    audio: {status: 'audible', silent: [{start: 0, end: 1.4}, {start: 6.5, end: 8.1}], peaks: [1.7, 9.2, 14.5]},
    frames: {
      cuts: [{at: 3.6}, {at: 8.4}, {at: 13.2}],
      sampleInterval: 0.5,
      motion: [
        {at: 0.5, difference: 2.5}, {at: 1.0, difference: 3.0}, {at: 2.0, difference: 15.0},
        {at: 3.8, difference: 27.0}, {at: 7.0, difference: 4.0}, {at: 8.6, difference: 28.0},
        {at: 13.4, difference: 33.0},
      ],
    },
    niche: 'cooking',
    goal: 'demonstrate',
  },
  {
    id: 'fitness-tip',
    label: 'Fitness form tip (synthetic)',
    duration: 16.0,
    audio: {status: 'audible', silent: [{start: 0, end: 0.9}, {start: 5.2, end: 6.6}, {start: 10.4, end: 11.7}], peaks: [1.1, 7.0, 13.2]},
    frames: {
      cuts: [{at: 4.0}, {at: 8.5}, {at: 12.0}],
      sampleInterval: 0.5,
      motion: [
        {at: 0.5, difference: 3.0}, {at: 1.0, difference: 11.0}, {at: 2.0, difference: 16.0},
        {at: 4.2, difference: 25.0}, {at: 5.5, difference: 3.2}, {at: 6.0, difference: 2.9},
        {at: 8.7, difference: 24.0}, {at: 12.2, difference: 28.0},
      ],
    },
    niche: 'fitness',
    goal: 'explain',
  },
];

function summarizeFixture(f, payoffPattern) {
  const rawOpening = assessOpening({audio: f.audio, frames: f.frames, duration: f.duration});

  const cuts = suggestAllCuts({silent: f.audio.silent, frames: f.frames, duration: f.duration});
  const enabledCount = applyCutSuggestions(cuts, f.duration);
  const kept = retainedSegments(f.duration, cuts);
  const localDuration = +kept.reduce((s, seg) => s + (seg.end - seg.start), 0).toFixed(2);
  const trimmedSeconds = +(f.duration - localDuration).toFixed(2);
  const localOpeningSilence = cuts.some(c => c.enabled && c.start <= 0.25) ? 0 : (rawOpening?.initialSilenceSeconds ?? 0);

  const scenes = scenesFromCuts(f.frames.cuts, f.duration);
  const reorder = payoffFirstPlan(scenes, payoffPattern);
  const payoff = scenes.at(-1);
  const payoffStartBefore = payoff?.start ?? 0;
  // Read where the final scene lands in the reordered plan instead of assuming it.
  let payoffStartAfter = payoffStartBefore;
  if (reorder) {
    let offset = 0;
    for (const seg of reorder.segments) {
      if (seg.start === payoff.start && seg.end === payoff.end) { payoffStartAfter = offset; break; }
      offset += seg.end - seg.start;
    }
  }

  return {
    id: f.id,
    label: f.label,
    measured: Boolean(f.measured),
    rawDuration: f.duration,
    localDuration,
    trimmedSeconds,
    trimmedPct: +((trimmedSeconds / f.duration) * 100).toFixed(1),
    openingQuietBefore: +(rawOpening?.initialSilenceSeconds ?? 0).toFixed(2),
    openingQuietAfter: +localOpeningSilence.toFixed(2),
    payoffStartBefore: +payoffStartBefore.toFixed(2),
    payoffStartAfter: +payoffStartAfter.toFixed(2),
    appliedCuts: enabledCount,
    patternApplied: reorder?.pattern?.id ?? null,
  };
}

export function runBenchmark() {
  const payoffPattern = choosePayoffPattern(patterns);
  const rows = FIXTURES.map(f => summarizeFixture(f, payoffPattern));
  const avg = key => +(rows.reduce((s, r) => s + r[key], 0) / rows.length).toFixed(2);
  return {
    pattern: payoffPattern ? {id: payoffPattern.id, name: payoffPattern.name} : null,
    count: rows.length,
    averages: {
      rawDuration: avg('rawDuration'),
      localDuration: avg('localDuration'),
      trimmedSeconds: avg('trimmedSeconds'),
      trimmedPct: avg('trimmedPct'),
      openingQuietBefore: avg('openingQuietBefore'),
      openingQuietAfter: avg('openingQuietAfter'),
      payoffStartBefore: avg('payoffStartBefore'),
      payoffStartAfter: avg('payoffStartAfter'),
    },
    rows,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const bench = runBenchmark();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(bench, null, 2));
  } else {
    console.log(`Cutline Deterministic Benchmark (${bench.count} timelines: ${bench.rows.filter(r => r.measured).length} measured, ${bench.rows.filter(r => !r.measured).length} synthetic)`);
    console.log(`Pattern Atlas payoff pattern selected: ${bench.pattern?.name || 'none'}\n`);
    console.log('| Profile | Raw | Local cuts | Trimmed | Opening quiet | Final scene starts at |');
    console.log('|---|---|---|---|---|---|');
    for (const r of bench.rows) {
      console.log(`| ${r.label} | ${r.rawDuration.toFixed(2)}s | ${r.localDuration.toFixed(2)}s | -${r.trimmedSeconds.toFixed(2)}s (${r.trimmedPct}%) | ${r.openingQuietBefore.toFixed(2)}s -> ${r.openingQuietAfter.toFixed(2)}s | ${r.payoffStartBefore.toFixed(2)}s -> ${r.payoffStartAfter.toFixed(2)}s |`);
    }
    const a = bench.averages;
    console.log(`| **Mean (${bench.count} clips)** | **${a.rawDuration.toFixed(2)}s** | **${a.localDuration.toFixed(2)}s** | **-${a.trimmedSeconds.toFixed(2)}s (${a.trimmedPct}%)** | **${a.openingQuietBefore.toFixed(2)}s -> ${a.openingQuietAfter.toFixed(2)}s** | **${a.payoffStartBefore.toFixed(2)}s -> ${a.payoffStartAfter.toFixed(2)}s** |`);
    console.log('\nNote: Uses Cutline\'s real cut-plan, opening-analysis and judge-plan modules. "Judge sample" is measured from creator-studio/judge-sample.mp4; the rest are synthetic timelines. "Final scene starts at" shows where the payoff-first reorder places the last scene, a structural change, not a viewer-retention result.');
  }
}
