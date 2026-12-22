import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { feedbackModel } from '../creator-studio/creator-feedback.js';

const data = JSON.parse(await readFile(new URL('../creator-studio/creator-feedback.json', import.meta.url), 'utf8'));

test('shipped feedback has themes and names only the four consenting creators', () => {
  const m = feedbackModel(data);
  assert.equal(m.count, 4);
  assert.ok(m.themes.length >= 4);
  assert.deepEqual(m.named, ["vanshimakes", "elishayew", "aanchalgarii", "soumya._.pathak"]);
  const dance = m.themes.find((t) => /dance/i.test(t.text));
  assert.deepEqual(dance.by, ['soumya._.pathak'], 'the dance card credits only the creator who said it');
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

test('a theme credits only consenting creators listed in by', () => {
  const m = feedbackModel({ themes: [{ label: 'a', text: 'b', by: ['@ok.one', 'nope'] }, { label: 'c', text: 'd' }], creators: [
    { handle: 'ok.one', consent: true },
    { handle: 'nope', consent: false },
  ] });
  assert.deepEqual(m.themes[0].by, ['ok.one']);
  assert.equal(m.themes[1].by, null);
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
  assert.equal(byLabel['AI agents in the assistant'], '6');
  assert.equal(byLabel['site tools they can call'], '7');
  assert.equal(byLabel['partner agentic sites'], '2');
  assert.deepEqual(buildFacts({}), []);
});

test('trial numbers are self-reported, in seconds, and credit one consenting creator each', () => {
  const m = feedbackModel(data);
  assert.ok(m.trial, 'shipped data has a trial strip');
  assert.deepEqual(m.trial.results.map((r) => [r.value, r.by]), [['6 s', 'soumya._.pathak'], ['4 s', 'elishayew']]);
  assert.match(m.trial.note, /self-reported/i);
  assert.match(m.trial.note, /small, informal/i);
  for (const r of m.trial.results) if (/%/.test(r.label)) assert.match(r.label, /about \d+%/, 'percentages are marked approximate');
  assert.match(m.trial.note, /approximate/i);
  const atlas = m.themes.find((t) => /Pattern Atlas/.test(t.text));
  assert.deepEqual(atlas.by, ['vanshimakes']);
});

test('a trial result without a consenting creator is dropped', () => {
  const m = feedbackModel({ themes: [{ label: 'a', text: 'b' }], creators: [{ handle: 'ok.one', consent: true }],
    trial: { results: [{ value: '3 s', label: 'x', by: '@ok.one' }, { value: '9 s', label: 'y', by: 'nobody' }, { value: '', label: 'z', by: 'ok.one' }] } });
  assert.deepEqual(m.trial.results.map((r) => r.value), ['3 s']);
  assert.equal(feedbackModel({ themes: [{ label: 'a', text: 'b' }], trial: { results: [{ value: '1 s', label: 'x', by: 'ghost' }] } }).trial, null);
});

test('visitor notes use first names only and carry a status', () => {
  const m = feedbackModel(data);
  assert.equal(m.requests.items.length, 3);
  for (const r of m.requests.items) assert.ok(r.status);
  assert.deepEqual(m.requests.items.map((r) => r.by), ['Aditya', 'Aditya', 'Rehaan']);
  assert.ok(!/@/.test(JSON.stringify([data.requests, data.comments, data.reach])), 'first names only, no handles');
  assert.match(m.reach.note, /reach, not people using/i);
  assert.match(m.comments.note, /demo video/i, 'comments are labelled as being about the video');
});

test('incomplete visitor blocks are dropped and only https sources are linked', () => {
  const m = feedbackModel({ themes: [{ label: 'a', text: 'b' }],
    comments: { items: ['ok', ' ', 3], url: 'javascript:alert(1)' },
    requests: { items: [{ label: 'x', text: 'y' }] },
    reach: { items: [{ value: '1' }] } });
  assert.deepEqual(m.comments.items, ['ok']);
  assert.equal(m.comments.url, '');
  assert.equal(m.requests, null);
  assert.equal(m.reach, null);
});
