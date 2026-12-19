// Deterministic ablation benchmark for Cutline using its real browser modules.
// Compares three conditions across representative Reel telemetry profiles:
//   1. Raw Reel (no edits)
//   2. Cutline local only (dead-air / static-shot cuts, no Pattern Atlas)
//   3. Cutline + Pattern Atlas (local cuts + payoff-first opening reorder)
//
// Zero external dependencies. Note: simulated audience numbers are rule-based
// heuristics from creator-studio/audience-sim.js, not real retention predictions.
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

const FIXTURES = [
  {
    id: 'desk-reveal',
    label: 'Desk transformation (sample shape)',
    duration: 9.07,
    audio: {status: 'audible', silent: [{start: 0, end: 1.15}, {start: 4.3, end: 5.1}], peaks: [1.4, 7.2]},
    frames: {
      cuts: [{at: 2.9}, {at: 6.1}],
      sampleInterval: 0.5,
      motion: [
        {at: 0.5, difference: 2.2}, {at: 1.0, difference: 2.8}, {at: 1.5, difference: 12.4},
        {at: 2.0, difference: 14.1}, {at: 3.0, difference: 28.0}, {at: 4.5, difference: 5.0},
        {at: 6.2, difference: 31.2}, {at: 7.5, difference: 22.0},
      ],
    },
    niche: 'education',
    goal: 'demonstrate',
  },
  {
    id: 'coding-demo',
    label: 'Coding walkthrough (slow intro)',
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
    label: 'Dance clip (tight cuts)',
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
    label: 'Cooking reveal (quiet pause)',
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
    label: 'Fitness form tip (static mid)',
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
  const payoffStartBefore = scenes.at(-1)?.start ?? 0;
  const payoffStartAfter = reorder ? 0 : payoffStartBefore;

  return {
    id: f.id,
    label: f.label,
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
    console.log(`Cutline Deterministic Ablation Benchmark (${bench.count} fixture timelines)`);
    console.log(`Pattern Atlas payoff pattern selected: ${bench.pattern?.name || 'none'}\n`);
    console.log('| Profile | Raw | Local cuts | Trimmed | Opening quiet | Time to payoff |');
    console.log('|---|---|---|---|---|---|');
    for (const r of bench.rows) {
      console.log(`| ${r.label} | ${r.rawDuration.toFixed(2)}s | ${r.localDuration.toFixed(2)}s | -${r.trimmedSeconds.toFixed(2)}s (${r.trimmedPct}%) | ${r.openingQuietBefore.toFixed(2)}s -> ${r.openingQuietAfter.toFixed(2)}s | ${r.payoffStartBefore.toFixed(2)}s -> ${r.payoffStartAfter.toFixed(2)}s |`);
    }
    const a = bench.averages;
    console.log(`| **Mean (${bench.count} clips)** | **${a.rawDuration.toFixed(2)}s** | **${a.localDuration.toFixed(2)}s** | **-${a.trimmedSeconds.toFixed(2)}s (${a.trimmedPct}%)** | **${a.openingQuietBefore.toFixed(2)}s -> ${a.openingQuietAfter.toFixed(2)}s** | **${a.payoffStartBefore.toFixed(2)}s -> ${a.payoffStartAfter.toFixed(2)}s** |`);
    console.log('\nNote: Measured deterministically on synthetic fixture timelines using Cutline\'s real cut-plan, opening-analysis, and judge-plan modules. Not a real-world retention prediction.');
  }
}
