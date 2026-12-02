import test from 'node:test';
import assert from 'node:assert/strict';
import {createEditHistory} from '../creator-studio/edit-history.js';
import {applyCutSuggestions, findProtectedOverlap} from '../creator-studio/cut-plan.js';

test('createEditHistory supports multi-step undo and redo across cuts, hooks, angles, captions, and music', () => {
  const history = createEditHistory(10);
  assert.equal(history.canUndo(), false);
  assert.equal(history.canRedo(), false);

  const initial = {
    cuts: [{start: 0, end: 1, enabled: false}],
    speed: '1',
    cameraAngles: [],
    cues: [],
    postCopy: '',
    musicLabel: '',
  };
  history.push(initial, 'Hook C · Cold-open 1s trim');

  const afterHook = {
    cuts: [{start: 0, end: 1, enabled: true}],
    speed: '1.1',
    cameraAngles: [{start: 0, end: 3, zoom: 1.12}],
    cues: [{start: 0.1, end: 2.5, text: 'Watch this'}],
    postCopy: 'Hook #reels',
    musicLabel: 'Tech / Minimal Pulse (120 BPM)',
  };
  history.push(afterHook, 'Automate full edit');

  assert.equal(history.canUndo(), true);
  assert.equal(history.lastLabel(), 'Automate full edit');

  const current = {
    cuts: [{start: 0, end: 1, enabled: true}, {start: 5, end: 6, enabled: true}],
    speed: '1.15',
    cameraAngles: [{start: 0, end: 3, zoom: 1.18}],
    cues: [{start: 0.1, end: 2.5, text: 'Updated'}],
    postCopy: 'Updated #reels',
    musicLabel: 'Phonk',
  };

  const undone1 = history.undo(current);
  assert.equal(undone1.label, 'Automate full edit');
  assert.equal(undone1.snapshot.speed, '1.1');
  assert.equal(undone1.snapshot.cues[0].text, 'Watch this');
  assert.equal(history.canRedo(), true);

  const undone2 = history.undo(undone1.snapshot);
  assert.equal(undone2.label, 'Hook C · Cold-open 1s trim');
  assert.equal(undone2.snapshot.cuts[0].enabled, false);
  assert.equal(undone2.snapshot.cues.length, 0);
  assert.equal(history.canUndo(), false);

  const redone = history.redo(undone2.snapshot);
  assert.equal(redone.snapshot.speed, '1.1');
  assert.equal(redone.snapshot.musicLabel, 'Tech / Minimal Pulse (120 BPM)');
});

test('applyCutSuggestions never auto-cuts over protected spoken phrases', () => {
  const cuts = [
    {start: 0, end: 1.0, enabled: false, reason: 'Opening lead-in'},
    {start: 4.5, end: 6.2, enabled: false, reason: 'Quiet pause'},
    {start: 11.0, end: 12.2, enabled: false, reason: 'Quiet pause'},
  ];
  const protectedRanges = [
    {start: 4.2, end: 6.5, text: 'we will dm you the research'},
  ];

  assert.ok(findProtectedOverlap(cuts[1], protectedRanges));
  assert.equal(findProtectedOverlap(cuts[0], protectedRanges), null);

  const applied = applyCutSuggestions(cuts, 15, 0.35, protectedRanges);
  assert.equal(applied, 2);
  assert.equal(cuts[0].enabled, true);
  assert.equal(cuts[1].enabled, false, 'spoken phrase "we will dm you the research" must never be auto-cut');
  assert.equal(cuts[2].enabled, true);
});
