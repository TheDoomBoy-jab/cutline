import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {cutId, pack, readCutSheet, readReply, unpack} from '../creator-studio/brand-protocol.js';
import {brandReplyForAgent, brandRequestForAgent, connectBrandDesk, askBrandDesk, fixForNote, noteProgress, requestText, sheetFromEdit, toSourceCuts, validateBrandRequest} from '../creator-studio/brand-check.js';
import {consentCopy, validatePeerRequest} from '../creator-studio/privacy.js';
import {averages, checkCut, cleanDesk, findPhrase, loadDesk, SAMPLE, saveDesk, suggestedDeadline} from '../brand-desk/desk.js';
import {SAMPLE_CUT} from '../brand-desk/sample-cut.js';
import {CALLERS, registerActions as registerBridge} from '../brand-desk/bridge/bridge-actions.js';
import {registerActions as registerPage} from '../brand-desk/site-actions.js';
import {ActionRegistry, validateData} from '../creator-studio/runtime/actions.js';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const readJson = async path => JSON.parse(await read(path));
const rules = cleanDesk(SAMPLE).rules;
const sheet = readCutSheet(SAMPLE_CUT);
const collect = register => { const out = []; register({register: action => out.push(action)}); return out; };

test('both sites ship the same protocol and receipt files', async () => {
  for (const file of ['brand-protocol.js', 'receipts.js', 'visits.js']) assert.equal(await read(`brand-desk/${file}`), await read(`creator-studio/${file}`));
});

test('a cut sheet holds only times and captions', () => {
  assert.deepEqual(Object.keys(sheet).sort(), ['duration_seconds', 'lines', 'product_at', 'version']);
  for (const extra of [{video: 'blob'}, {notes: 'private'}, {account: 'x'}]) assert.throws(() => readCutSheet({...SAMPLE_CUT, ...extra}));
  assert.throws(() => readCutSheet({...SAMPLE_CUT, lines: [{start: 0, end: 1, text: 'a', words: []}]}));
  assert.throws(() => readCutSheet({...SAMPLE_CUT, lines: [{start: 3, end: 99, text: 'a'}]}), /outside the video/);
  assert.notEqual(cutId(sheet), cutId({...sheet, product_at: 3}));
  assert.deepEqual(unpack(pack({text: 'नमस्ते 👋'})), {text: 'नमस्ते 👋'});
  assert.throws(() => unpack('not whole!'), /incomplete/);
});

test('the sample numbers suggest three seconds, and only a third or more counts', () => {
  assert.deepEqual(averages(SAMPLE.reels), {at3: 39, at10: 18, end: 4});
  assert.equal(suggestedDeadline(SAMPLE.reels), 3);
  assert.equal(suggestedDeadline([{at3: 70, at10: 45, end: 9}]), 10);
  assert.equal(suggestedDeadline([{at3: 20, at10: 5, end: 1}]), null);
  assert.equal(suggestedDeadline([]), null);
});

test('rules become notes, including a phrase split over two captions', () => {
  const {checks, notes} = checkCut(sheet, rules);
  assert.deepEqual(notes.map(n => n.kind), ['product_by', 'first_line_by', 'avoid_phrase']);
  assert.deepEqual([notes[2].line, notes[2].line_to], [3, 4]);
  assert.ok(checks.some(c => c.ok && /60 s/.test(c.label)));
  assert.deepEqual(findPhrase([{text: 'Riskfree is not risk'}, {text: 'free-ish'}], 'risk free'), [{line: 0, line_to: 1}]);
  assert.deepEqual(checkCut({...sheet, product_at: 2, lines: [{start: 0.5, end: 2, text: 'hi'}]}, rules).notes, []);
});

test('the notes never carry the brand’s numbers or its unused rules', () => {
  const text = JSON.stringify(checkCut(sheet, rules).notes);
  assert.doesNotMatch(text, /%|Reel|best in the world|risk free/);
  assert.ok(!text.includes(String(averages(SAMPLE.reels).at3)));
});

test('an answer only counts for the exact cut it was given for', () => {
  const approved = {version: 1, cut_id: cutId(sheet), decision: 'approved', notes: []};
  assert.deepEqual(readReply(approved, sheet), approved);
  assert.throws(() => readReply(approved, {...sheet, product_at: 2}), /different version/);
  assert.throws(() => readReply({...approved, notes: [{kind: 'other', text: 'x'}]}, sheet), /both approves/);
  assert.throws(() => readReply({...approved, decision: 'changes'}, sheet));
  const note = extra => ({...approved, decision: 'changes', notes: [{kind: 'avoid_phrase', text: 'x', line: 0, line_to: 0, ...extra}]});
  assert.ok(readReply(note({}), sheet));
  assert.throws(() => readReply(note({line_to: 99}), sheet), /not there/);
  assert.throws(() => readReply(note({html: '<b>'}), sheet));
});

test('the brand sees the edited video, with cuts and speed applied', () => {
  const edit = {duration: 20, cuts: [{start: 0, end: 4, enabled: true}, {start: 10, end: 12, enabled: false}], cues: [{start: 1, end: 3, text: 'gone'}, {start: 6, end: 8, text: 'kept'}], speed: 2, productAt: 6};
  assert.deepEqual(sheetFromEdit(edit), {version: 1, duration_seconds: 8, product_at: 1, lines: [{start: 1, end: 2, text: 'kept'}]});
  assert.equal(sheetFromEdit({...edit, productAt: 2}).product_at, null, 'a product moment that was cut is not claimed');
  assert.deepEqual(toSourceCuts([[1, 2]], edit), [{start: 6, end: 8}]);
});

test('fixes meet the note, and say what speech they would remove', () => {
  const run = (edit, kind) => {
    const before = sheetFromEdit(edit), note = checkCut(before, rules).notes.find(n => n.kind === kind);
    const fix = fixForNote(note, before);
    const after = sheetFromEdit({...edit, cuts: [...(edit.cuts || []), ...toSourceCuts(fix.spans, edit).map(c => ({...c, enabled: true}))]});
    return {fix, after, left: checkCut(after, rules).notes.map(n => n.kind)};
  };
  const quiet = {duration: 20, cues: [{start: 4, end: 5, text: 'look'}, {start: 7, end: 9, text: 'this one'}], productAt: 7};
  const trimmed = run(quiet, 'product_by');
  assert.deepEqual(trimmed.fix.drops, []);
  assert.equal(trimmed.after.lines.length, 2);
  assert.ok(!trimmed.left.includes('product_by'));
  const talky = run({duration: 20, cues: [{start: 0, end: 3, text: 'a long hello'}, {start: 3, end: 7, text: 'and more'}, {start: 7, end: 9, text: 'here'}], productAt: 7}, 'product_by');
  assert.deepEqual(talky.fix.drops, ['a long hello', 'and more']);
  assert.ok(!talky.left.includes('product_by'));
  assert.equal(talky.after.product_at, 0);
  const phrase = run({duration: 20, cues: SAMPLE_CUT.lines, productAt: 2}, 'avoid_phrase');
  assert.ok(!phrase.left.includes('avoid_phrase'));
  assert.equal(fixForNote({kind: 'other', text: 'warmer'}, sheet), null);
  assert.equal(fixForNote({kind: 'product_by', seconds: 3, text: 'x'}, {...sheet, product_at: null}), null);
});

test('notes stay useful after the first fix moves everything', () => {
  const edit = {duration: 24.6, cues: SAMPLE_CUT.lines, cuts: [], productAt: 7.4}, notes = checkCut(sheet, rules).notes;
  for (const note of notes) {
    const now = sheetFromEdit(edit), {met, fix} = noteProgress(note, sheet, now);
    if (!met) edit.cuts = [...edit.cuts, ...toSourceCuts(fix.spans, edit).map(c => ({...c, enabled: true}))];
  }
  const after = sheetFromEdit(edit);
  assert.ok(notes.every(note => noteProgress(note, sheet, after).met));
  assert.deepEqual(checkCut(after, rules).notes, []);
});

test('only the cut on the page can go to Brand Desk, after the creator reads all of it', async () => {
  const config = await readJson('creator-studio/config.json');
  const info = {kind: 'network', peerOrigin: new URL(config.brandDeskNetworkUrl).host, requestText: requestText(sheet)};
  const request = validatePeerRequest(info, config, {cutSheet: sheet});
  assert.equal(request.cut_sheet, sheet);
  const {body} = consentCopy(request);
  for (const line of sheet.lines) assert.ok(body.includes(line.text));
  assert.ok(body.includes('24.6') && body.includes('7.4'));
  assert.equal(validatePeerRequest(info, config), null, 'no video open');
  assert.equal(validatePeerRequest(info, config, {cutSheet: {...sheet, product_at: 1}}), null, 'the edit changed');
  assert.equal(validateBrandRequest(`${requestText(sheet)} Also my notes say…`, sheet), null);
  assert.ok(validateBrandRequest(JSON.stringify({request: requestText(sheet)}), sheet));
  assert.equal(validatePeerRequest({...info, peerOrigin: new URL(config.peerNetworkUrl).host}, config, {cutSheet: sheet}), null);
});

test('nothing is contacted before approval, and the sheet is never in the agent’s text', async () => {
  const calls = [], reply = {version: 1, cut_id: cutId(sheet), decision: 'approved', notes: []};
  const engine = {
    top: {manifest: {}}, onConsent() {},
    requestConsent: async () => { calls.push('consent'); return engine.answer; },
    resolveRemote: async () => { calls.push('contact'); return {invoke: async request => { calls.push(request); return {result: {text: 'ok'}, slyData: engine.sly}; }}; },
  };
  connectBrandDesk(engine, 'https://desk.example/brand_desk');
  engine.answer = 'decline';
  assert.equal(await askBrandDesk(sheet), null);
  assert.deepEqual(calls, ['consent']);
  engine.answer = 'allow'; engine.sly = {brand_reply: reply};
  assert.deepEqual(await askBrandDesk(sheet), reply);
  assert.deepEqual(calls.at(-1).sly_data, {cut_sheet: sheet});
  assert.equal(calls.at(-1).user_message.text, `Please review cut ${cutId(sheet)}.`);
  engine.sly = {};
  await assert.rejects(askBrandDesk(sheet), /did not answer/);
  assert.equal(brandRequestForAgent().ok, false);
  assert.equal(brandReplyForAgent({slyData: {brand_reply: reply}}).ok, false, 'no video open');
});

test('an answer already sent is shown even if the AI request after it fails', async () => {
  const reply = {version: 1, cut_id: cutId(sheet), decision: 'approved', notes: []}, actions = new ActionRegistry();
  const scope = {base: 'https://desk.example', network: 'brand_desk'};
  let sent = {ok: true, sly_data: {brand_reply: reply}};
  const engine = {
    actions, top: {manifest: {}}, onConsent() {}, requestConsent: async () => 'allow',
    resolveRemote: async () => ({invoke: async () => {
      const [entry] = actions.entries.values();
      await entry.execute({cut_id: cutId(sheet)}, {slyData: {cut_sheet: sheet}});
      throw Error('You’re sending AI requests very quickly.');
    }}),
  };
  connectBrandDesk(engine, 'https://desk.example/brand_desk');
  const [shared] = collect(registerBridge);
  actions.register(scope, shared, async () => sent);
  assert.deepEqual(await askBrandDesk(sheet), reply);
  sent = {ok: false, reason: 'closed'};
  await assert.rejects(askBrandDesk(sheet), /very quickly/, 'an old answer is never reused');
  sent = {ok: true, sly_data: {brand_reply: {...reply, cut_id: '0'.repeat(16)}}};
  await assert.rejects(askBrandDesk(sheet), /very quickly/, 'an answer about another cut is not shown');
});

test('Brand Desk shares one reviewed answer with Cutline only, and its numbers with nobody', async () => {
  const [shared, ...others] = collect(registerBridge);
  assert.equal(others.length, 0);
  const cutline = new URL((await readJson('creator-studio/.well-known/agent-card.json')).provider.url).origin;
  assert.deepEqual(CALLERS, [cutline]);
  assert.deepEqual([shared.name, shared.effect, shared.availability, shared.callerOrigins, shared.confirmsInWindow], ['review_cut', 'write', 'bridge', [cutline], true]);
  assert.deepEqual(shared.slyData, {reads: ['cut_sheet'], writes: ['brand_reply']});
  assert.ok(new ActionRegistry().register({base: 'https://desk.example', network: 'brand_desk'}, shared));
  assert.throws(() => validateData(shared.inputSchema, {cut_id: cutId(sheet), lines: []}));
  assert.equal((await shared.execute({cut_id: 'x'.repeat(16)}, {slyData: {cut_sheet: sheet}})).ok, false, 'the sheet must match the approved id');
  assert.equal((await shared.execute({cut_id: cutId(sheet)}, {slyData: {}})).ok, false);
  const [summary] = collect(registerPage);
  assert.equal(summary.name, 'get_desk_summary');
  assert.equal(summary.availability, undefined, 'stays on Brand Desk’s own page');
  const network = await readJson('brand-desk/brand_desk.network.json');
  assert.deepEqual(network.tools[0].allow, {to_upstream: {sly_data: ['brand_reply']}});
  const liaison = (await readJson('creator-studio/cutline_studio.network.json')).tools.find(t => t.name === 'brand_liaison');
  assert.deepEqual(liaison.allow, {to_downstream: {sly_data: ['cut_sheet']}, from_downstream: {sly_data: ['brand_reply']}});
});

test('the desk is saved only in the browser, and bad saves fall back to the sample', () => {
  const store = new Map(), storage = {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k)};
  assert.equal(loadDesk(storage).sample, true);
  const mine = {reels: [{name: 'One', at3: '55', at10: 400, end: -3}], rules: {product_by: {on: true, seconds: '2'}, avoid: ['  Free  Money ', 'free money', '!!']}};
  assert.equal(saveDesk(mine, storage), true);
  const desk = loadDesk(storage);
  assert.deepEqual(desk.reels, [{name: 'One', at3: 55, at10: 100, end: 0}]);
  assert.deepEqual(desk.rules.avoid, ['free money']);
  assert.deepEqual([desk.sample, desk.rules.product_by, desk.rules.max_length.on], [false, {on: true, seconds: 2}, false]);
  store.set('brand-desk-v1', '{broken');
  assert.equal(loadDesk(storage).sample, true);
});
