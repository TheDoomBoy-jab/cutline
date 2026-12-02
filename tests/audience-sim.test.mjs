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
  assert.ok(tight.holdPct > slow.holdPct, 'tight opening should hold more simulated personas than slow opening');
  assert.match(tight.disclaimer, /not a live Instagram guarantee/i);
});
