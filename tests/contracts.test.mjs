// Contract replay tests:
// Ensures Cutline and Pattern Atlas site tools keep read-only effects, strict
// closed input schemas, and exact parity with their published agent manifests.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {registerActions as registerAtlasActions} from '../pattern-atlas/site-actions.js';
import {registerEditorialActions} from '../creator-studio/editorial-actions.js';
import {choosePayoffPattern, payoffFirstPlan, scenesFromCuts} from '../creator-studio/judge-plan.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const readJson = rel => JSON.parse(read(rel));

test('Cutline manifest agentTools match registered read-only tool definitions', () => {
  const manifest = readJson('creator-studio/agent-manifest.json');
  const siteActions = read('creator-studio/site-actions.js');
  const editorialActions = read('creator-studio/editorial-actions.js');
  const combined = `${siteActions}\n${editorialActions}`;
  const lineTrims = read('creator-studio/line-trims.js');

  const expectedTools = [
    'get_timeline_findings',
    'get_recent_reel_performance',
    'get_music_brief',
    'get_smart_merge_results',
    'get_caption_request',
    'get_brand_request',
    'get_brand_reply',
    'suggest_trims',
    'get_editorial_state',
  ];
  assert.deepEqual(manifest.actions.agentTools, expectedTools);

  for (const toolName of expectedTools) {
    assert.match(`${combined}\n${lineTrims}`, new RegExp(`name: ?'${toolName}'`), `Missing registration for ${toolName}`);
  }
  // suggest_trims is shared with other sites; line-trims.test.mjs checks its effect and schema.
  assert.match(siteActions, /register\(suggestTrimsAction\(\)\)/);
  const inline = expectedTools.filter(name => name !== 'suggest_trims');
  const effects = [...combined.matchAll(/effect:'([^']+)'/g)].map(m => m[1]);
  assert.ok(effects.length >= inline.length);
  assert.ok(effects.every(e => e === 'read'), `All site tools must stay read-only, found: ${effects.join(', ')}`);

  const closedSchemas = [...combined.matchAll(/additionalProperties:false/g)];
  assert.equal(closedSchemas.length, inline.length, 'Every site tool must forbid unexpected input properties');
});

test('editorial action registry replays exact closed schema and read-only contract', () => {
  const registered = [];
  registerEditorialActions({register: def => registered.push(def)}, () => ({
    niche: 'education',
    goal: 'teach',
    coverTitle: 'Test',
  }));
  assert.equal(registered.length, 1);
  assert.equal(registered[0].name, 'get_editorial_state');
  assert.equal(registered[0].effect, 'read');
  assert.deepEqual(registered[0].inputSchema, {type: 'object', properties: {}, additionalProperties: false});
  assert.deepEqual(registered[0].execute(), {niche: 'education', goal: 'teach', coverTitle: 'Test'});
});

test('Pattern Atlas list_patterns contract matches manifest and Cutline consumer expectations', () => {
  const manifest = readJson('pattern-atlas/agent-manifest.json');
  assert.deepEqual(manifest.actions.agentTools, ['list_patterns']);

  const registered = [];
  registerAtlasActions({register: def => registered.push(def)});
  assert.equal(registered.length, 1);
  const tool = registered[0];
  assert.equal(tool.name, 'list_patterns');
  assert.equal(tool.effect, 'read');
  assert.deepEqual(tool.inputSchema, {type: 'object', properties: {}, additionalProperties: false});

  const payload = tool.execute();
  assert.ok(Array.isArray(payload.patterns) && payload.patterns.length >= 3);
  for (const p of payload.patterns) {
    assert.equal(typeof p.id, 'string');
    assert.equal(typeof p.name, 'string');
    assert.equal(typeof p.description, 'string');
    assert.ok(Array.isArray(p.beats) && p.beats.length >= 3);
    assert.equal(p.beats[0].at, 0, `${p.id} first beat must start at 0`);
    for (const beat of p.beats) {
      assert.ok(Number.isFinite(beat.at) && beat.at >= 0 && beat.at <= 1);
      assert.equal(typeof beat.label, 'string');
      assert.ok(beat.label.length > 0);
    }
  }

  // End-to-end consumer replay: Cutline's judge-plan consumes Pattern Atlas output cleanly.
  const chosen = choosePayoffPattern(payload.patterns);
  assert.ok(chosen, 'At least one Pattern Atlas template must open on payoff/outcome');
  const scenes = scenesFromCuts([{at: 2.5}, {at: 6.0}], 9.0);
  const plan = payoffFirstPlan(scenes, chosen);
  assert.ok(plan);
  assert.equal(plan.pattern.id, chosen.id);
  assert.equal(plan.segments[0].start, scenes.at(-1).start);
});
