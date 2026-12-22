import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {suggestTrims} from '../creator-studio/line-trims.js';
import {registerActions} from '../creator-studio/bridge/bridge-actions.js';
import {ActionRegistry, validateData} from '../creator-studio/runtime/actions.js';

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const lines = [{start: 1.2, end: 4}, {start: 6.5, end: 9}, {start: 9.2, end: 14}];

test('trims come from the gaps between timed lines', () => {
  const result = suggestTrims({duration_seconds: 18, lines});
  assert.equal(result.ok, true);
  assert.equal(result.first_line_at, 1.2);
  assert.deepEqual(result.trims, [
    {start: 0, end: 1.2, seconds: 1.2, reason: 'Nothing is said before the first line'},
    {start: 4.15, end: 6.35, seconds: 2.2, reason: 'Gap between lines'},
    {start: 14.15, end: 17.85, seconds: 3.7, reason: 'Nothing is said after the last line'},
  ]);
  assert.equal(result.seconds_removed, 7.1);
  assert.equal(result.seconds_after_trims, 10.9);
  assert.match(result.basis, /has not seen or heard the video/);
});

test('a trim never touches a line, even when lines overlap or arrive out of order', () => {
  const messy = [{start: 8, end: 9}, {start: 0, end: 3}, {start: 2, end: 5}];
  const {trims} = suggestTrims({duration_seconds: 9, lines: messy});
  assert.equal(trims.length, 1);
  for (const trim of trims) for (const line of messy) assert.ok(trim.end <= line.start || trim.start >= line.end);
});

test('tight videos get no trims and bad timings get a reason', () => {
  assert.deepEqual(suggestTrims({duration_seconds: 5, lines: [{start: 0, end: 5}]}).trims, []);
  for (const input of [
    {duration_seconds: 0, lines},
    {duration_seconds: 5, lines},
    {duration_seconds: 18, lines: []},
    {duration_seconds: 18, lines: [{start: 4, end: 2}]},
  ]) {
    const result = suggestTrims(input);
    assert.equal(result.ok, false);
    assert.ok(result.reason);
  }
});

test('the bridge shares only the trim read, which rejects words and other extra fields', async () => {
  const registered = [];
  registerActions({register: definition => registered.push(definition)});
  assert.deepEqual(registered.map(a => [a.name, a.effect, a.availability, a.callerOrigins]),
    [['suggest_trims', 'read', 'bridge', ['*']]]);

  // The runtime's own validator, so a caller cannot pass caption text or notes along.
  assert.ok(new ActionRegistry().register({base: 'https://cutline.example', network: 'cutline_studio'}, registered[0]));
  const {inputSchema} = registered[0];
  assert.doesNotThrow(() => validateData(inputSchema, {duration_seconds: 18, lines}));
  assert.throws(() => validateData(inputSchema, {duration_seconds: 18, lines: [{start: 0, end: 1, text: 'hi'}]}));
  assert.throws(() => validateData(inputSchema, {duration_seconds: 18, lines, notes: 'private'}));

  const manifest = await readJson('../creator-studio/agent-manifest.json');
  const bridge = await readJson('../creator-studio/bridge/agent-manifest.json');
  const network = await readJson('../creator-studio/cutline_studio.network.json');
  assert.ok(manifest.actions.agentTools.includes('suggest_trims'));
  assert.equal(bridge.actions.module, './bridge-actions.js');
  const director = network.tools.find(tool => tool.name === 'studio_director');
  assert.ok(director.tools.includes('website_suggest_trims'));
  assert.match(director.instructions, /^You are the assistant of Cutline Studio/);
});
