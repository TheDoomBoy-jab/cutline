import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLlmExportMarkdown} from '../creator-studio/llm-export.js';

test('buildLlmExportMarkdown packages all findings and withholds private canon when unshared', () => {
  const md = buildLlmExportMarkdown({
    generatedAt: '2026-12-02T00:00:00.000Z',
    studioName: 'Test Studio',
    editorial: {niche: 'DevEd', goal: 'Hook in 3s', canon: 'SECRET_NOTE', shareCanon: false, title: 'My Cover'},
    timeline: {
      analysedRealVideo: true,
      durationSeconds: 18.4,
      audioStatus: 'available',
      pacingStyle: 'moderate',
      findings: [{at: 1.2, title: 'Quiet start', detail: '1.2s silence', source: 'audio'}],
      telemetry: {cutCount: 12, cutsPer10Seconds: 6.5, longestStaticSeconds: 4.1, quietSegmentCount: 1, clippedPeaks: 0},
    },
    opening: {status: 'Review', summary: 'Slow start', initialSilenceSeconds: 1.2},
    editPlan: {cuts: [{start: 0, end: 1.2, enabled: true, reason: 'quiet'}], removedSeconds: 1.2, outputDurationSeconds: 17.2},
    accountReels: [{title: 'Reel 1', meta: '@ahanrrr · 2026-12-01', metrics: 'Views: 1,239'}],
  });

  assert.match(md, /# Cutline Pre-Flight Findings \(Test Studio\)/);
  assert.match(md, /Kept private \(not included\)/);
  assert.doesNotMatch(md, /SECRET_NOTE/);
  assert.match(md, /\[1\.2s\] \*\*Quiet start\*\*: 1\.2s silence/);
  assert.match(md, /Cut 0s → 1\.2s \(quiet\)/);
  assert.match(md, /Reel 1.*Views: 1,239/);
  assert.match(md, /## 9\. Request for Codex \/ LLM/);
});
