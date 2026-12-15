import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { feedbackModel } from '../creator-studio/creator-feedback.js';

const data = JSON.parse(await readFile(new URL('../creator-studio/creator-feedback.json', import.meta.url), 'utf8'));

test('shipped feedback has themes and names only the three consenting creators', () => {
  const m = feedbackModel(data);
  assert.equal(m.count, 3);
  assert.ok(m.themes.length >= 3);
  assert.deepEqual(m.named, ["vanshimakes", "elishayew", "aanchalgarii"]);
  assert.ok(!/["“”]/.test(data.themes.map((t) => t.text).join(' ')), 'themes must be paraphrase, not quotes');
});

test('only consenting creators with valid handles are named', () => {
  const m = feedbackModel({ creatorCount: 3, themes: [{ label: 'a', text: 'b' }], creators: [
    { handle: '@ok.one', consent: true },
    { handle: 'nope', consent: false },
    { handle: '<script>', consent: true },
  ] });
  assert.deepEqual(m.named, ['ok.one']);
});

test('invalid or empty data yields no themes', () => {
  assert.equal(feedbackModel(null).themes.length, 0);
  assert.equal(feedbackModel({ themes: [{ label: '', text: 'x' }] }).themes.length, 0);
});

import { buildFacts } from '../creator-studio/creator-feedback.js';

test('facts are derived from the network, manifest and simulator options', async () => {
  const network = JSON.parse(await readFile(new URL('../creator-studio/cutline_studio.network.json', import.meta.url), 'utf8'));
  const manifest = JSON.parse(await readFile(new URL('../creator-studio/agent-manifest.json', import.meta.url), 'utf8'));
  const facts = buildFacts({ network, manifest, populations: ['100', '200', '500', '1000'] });
  const byLabel = Object.fromEntries(facts.map((f) => [f.label, f.value]));
  assert.equal(byLabel['simulated viewers per test'], '100 to 1,000');
  assert.equal(byLabel['AI agents in the assistant'], '5');
  assert.equal(byLabel['site tools they can call'], '4');
  assert.equal(byLabel['partner agentic site'], '1');
  assert.deepEqual(buildFacts({}), []);
});
