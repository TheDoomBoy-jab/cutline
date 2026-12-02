import test from 'node:test';
import assert from 'node:assert/strict';
import {simulateAudiencePropagation} from '../creator-studio/audience-sim.js';

test('simulateAudiencePropagation models 100 personas grounded in measured signals', () => {
  const tight = simulateAudiencePropagation({
    duration: 18,
    opening: {initialSilenceSeconds: 0.1},
    telemetry: {cutsPer10Seconds: 5.0, longestStaticSeconds: 1.8},
    audioStatus: 'audible',
    niche: 'Developer education',
    goal: 'Show fast workflow payoff',
  });
  const slow = simulateAudiencePropagation({
    duration: 45,
    opening: {initialSilenceSeconds: 1.8},
    telemetry: {cutsPer10Seconds: 1.0, longestStaticSeconds: 6.5},
    audioStatus: 'no-track',
  });

  assert.equal(tight.population, 100);
  assert.equal(tight.personas.length, 100);
  assert.equal(tight.rounds.length, 4);
  assert.ok(tight.edges.length > 0);
  assert.ok(tight.editDirectives);
  assert.ok(tight.editDirectives.cameraAngles.length >= 2);
  assert.ok(tight.holdPct > slow.holdPct, 'tight opening should hold more simulated personas than slow opening');
  assert.match(tight.disclaimer, /not calibrated predictions/i);
});

test('simulateAudiencePropagation scales to 1000 personas and reflects auto-edit context', () => {
  const baseline = simulateAudiencePropagation({
    duration: 24,
    opening: {initialSilenceSeconds: 0.7},
    telemetry: {cutsPer10Seconds: 1.5, longestStaticSeconds: 4.2},
    audioStatus: 'audible',
    niche: 'Developer education',
    goal: 'Reveal a workflow shortcut',
    count: 1000,
  });
  const edited = simulateAudiencePropagation({
    duration: 24,
    opening: {initialSilenceSeconds: 0.7},
    telemetry: {cutsPer10Seconds: 1.5, longestStaticSeconds: 4.2},
    audioStatus: 'audible',
    niche: 'Developer education',
    goal: 'Reveal a workflow shortcut',
    seriesNotes: 'Episode 4 of the CLI speed series.',
    captionCount: 6,
    hasMusic: true,
    cameraAngleCount: 3,
    appliedCutsCount: 2,
    playbackSpeed: 1.15,
    count: 1000,
  });

  assert.equal(baseline.population, 1000);
  assert.equal(baseline.personas.length, 1000);
  assert.ok(baseline.edges.length > 500);
  assert.ok(edited.holdPct >= baseline.holdPct);
  assert.equal(edited.editDirectives.musicPresetId, 'suspense-110');
});

test('studio telemetry drives the scenario and preserves an unverified audio track', () => {
  const run = cadence => simulateAudiencePropagation({
    duration:20, count:40.5, telemetry:{cutsPer10s:cadence,maxStaticSeconds:4},
  });
  const slow = run(1);
  assert.equal(slow.population,40);
  assert.equal(slow.editDirectives.voiceVolume,1);
  assert.ok(slow.editDirectives.speed > run(5).editDirectives.speed);
  assert.deepEqual(new Set(slow.personas.filter(p=>p.reachedRound !== null).map(p=>p.listening)),new Set(['Sound on','Sound off']));
});
