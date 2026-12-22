import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  agentCardIssues,
  checkRuntimeParity,
  checkManifestsAndPolicies,
  checkConsentFirewall,
  scanCodeForSecurityIssues,
  checkReceiptLedger,
  computeArtifactFingerprints,
  runVerification,
} from '../scripts/verify.mjs';
import {
  GENESIS_HASH,
  addReceipt,
  getReceipts,
  resetReceipts,
  sha256Hex,
  verifyReceiptChain,
} from '../creator-studio/receipts.js';
import {runBenchmark} from '../scripts/benchmark.mjs';

test('all Cutline invariants (I1-I6) pass on repository state', () => {
  const report = runVerification();
  assert.equal(report.ok, true, JSON.stringify(report.results.filter(r => !r.ok), null, 2));
  assert.deepEqual(report.results.map(r => r.id), ['I1', 'I2', 'I3', 'I4', 'I5', 'I6']);
});

test('I1 detects a single-byte tamper in runtime parity', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cutline-i1-'));
  try {
    const a = path.join(tmp, 'a');
    const b = path.join(tmp, 'b');
    fs.mkdirSync(a, {recursive: true});
    fs.mkdirSync(b, {recursive: true});
    fs.writeFileSync(path.join(a, 'engine.js'), 'export const x = 1;\n');
    fs.writeFileSync(path.join(b, 'engine.js'), 'export const x = 2;\n');
    const res = checkRuntimeParity(a, b);
    assert.equal(res.ok, false);
    assert.match(res.detail, /Hash mismatch in engine\.js/);
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
});

test('I1 catches runtime copies that match each other but not upstream', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cutline-i1-up-'));
  try {
    const a = path.join(tmp, 'a');
    const b = path.join(tmp, 'b');
    fs.mkdirSync(a, {recursive: true});
    fs.mkdirSync(b, {recursive: true});
    fs.writeFileSync(path.join(a, 'engine.js'), 'export const x = 2;\n');
    fs.writeFileSync(path.join(b, 'engine.js'), 'export const x = 2;\n');
    const pin = {commit: 'abc1234', files: {'engine.js': crypto.createHash('sha256').update('export const x = 1;\n').digest('hex')}};
    const res = checkRuntimeParity(a, b, pin);
    assert.equal(res.ok, false);
    assert.match(res.detail, /Differs from upstream in engine\.js/);
    const missing = checkRuntimeParity(a, b, null);
    assert.equal(missing.ok, false);
    assert.match(missing.detail, /No upstream pin/);
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
});

test('I4 detects leaked secret patterns and unsafe wildcard postMessage', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cutline-i4-'));
  try {
    fs.mkdirSync(path.join(tmp, 'creator-studio'), {recursive: true});
    fs.mkdirSync(path.join(tmp, 'pattern-atlas'), {recursive: true});
    fs.writeFileSync(
      path.join(tmp, 'creator-studio', 'leak.js'),
      `const fake = 'AIza' + 'SyD_test'; window.postMessage({ok: true}, '*');\n`
    );
    fs.writeFileSync(
      path.join(tmp, 'creator-studio', 'vercel.json'),
      JSON.stringify({
        headers: [{
          headers: [
            {key: 'Content-Security-Policy', value: "default-src 'self'; object-src 'none'"},
            {key: 'X-Content-Type-Options', value: 'nosniff'},
          ],
        }],
      })
    );
    const res = scanCodeForSecurityIssues(tmp);
    assert.equal(res.ok, false);
    assert.match(res.detail, /unsafe wildcard postMessage/);
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
});

test('I4 rejects missing CSP or nosniff headers', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cutline-i4-csp-'));
  try {
    fs.mkdirSync(path.join(tmp, 'creator-studio'), {recursive: true});
    fs.mkdirSync(path.join(tmp, 'pattern-atlas'), {recursive: true});
    fs.writeFileSync(path.join(tmp, 'creator-studio', 'vercel.json'), JSON.stringify({headers: [{headers: []}]}));
    const res = scanCodeForSecurityIssues(tmp);
    assert.equal(res.ok, false);
    assert.match(res.detail, /CSP missing/);
    assert.match(res.detail, /nosniff/);
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
});

test('hash-chained receipts match node:crypto SHA-256 and detect tampering/deletion/reordering', () => {
  assert.equal(
    sha256Hex('cutline-test-vector'),
    crypto.createHash('sha256').update('cutline-test-vector').digest('hex')
  );
  resetReceipts();
  const r0 = addReceipt({peerOrigin: 'pattern-atlas-omega.vercel.app'}, {niche: 'education', duration_seconds: 20, goal: 'teach', desired_arc: 'before-after'}, 'allow', {at: '2026-12-19T10:00:00.000Z'});
  const r1 = addReceipt({peerOrigin: 'pattern-atlas-omega.vercel.app'}, null, 'blocked-invalid-payload', {at: '2026-12-19T10:00:05.000Z'});
  assert.equal(r0.prevHash, GENESIS_HASH);
  assert.equal(r1.prevHash, r0.hash);
  assert.equal(verifyReceiptChain(getReceipts()).ok, true);

  const tampered = getReceipts();
  tampered[0].payload.niche = 'cooking';
  assert.equal(verifyReceiptChain(tampered).ok, false);

  const deleted = [getReceipts()[1]];
  assert.equal(verifyReceiptChain(deleted).ok, false);

  const reordered = [getReceipts()[1], getReceipts()[0]];
  assert.equal(verifyReceiptChain(reordered).ok, false);
  resetReceipts();
});

test('I2, I3, I5, and I6 pass individually and fingerprints are deterministic', () => {
  assert.equal(checkManifestsAndPolicies().ok, true);
  assert.equal(checkConsentFirewall().ok, true);
  assert.equal(checkReceiptLedger().ok, true);
  const fp1 = computeArtifactFingerprints();
  const fp2 = computeArtifactFingerprints();
  assert.equal(fp1.ok, true);
  assert.deepEqual(fp1.fingerprints, fp2.fingerprints);
});

test('benchmark is deterministic and improves opening timing across fixture clips', () => {
  const b1 = runBenchmark();
  const b2 = runBenchmark();
  assert.deepEqual(b1, b2);
  assert.ok(b1.count >= 5);
  assert.ok(b1.averages.trimmedSeconds > 0);
  assert.ok(b1.averages.payoffStartAfter < b1.averages.payoffStartBefore);
  for (const row of b1.rows) {
    assert.ok(row.localDuration < row.rawDuration, `${row.id} should trim a quiet or static stretch`);
    assert.equal(row.payoffStartAfter, 0, `${row.id} reorder plan should open on the final scene`);
  }
  const sample = b1.rows.find(r => r.id === 'judge-sample');
  assert.ok(sample && sample.measured, 'judge sample row must be the measured fixture');
  assert.equal(sample.openingQuietBefore, 0, 'the real judge sample has no quiet opening');
  for (const row of b1.rows.filter(r => r.id !== 'judge-sample')) {
    assert.equal(row.measured, false);
  }
});

test('I2 rejects an agent card that claims a hosted endpoint or misses an agent', () => {
  const readJson = rel => JSON.parse(fs.readFileSync(new URL(`../creator-studio/${rel}`, import.meta.url), 'utf8'));
  const card = readJson('.well-known/agent-card.json');
  const manifest = readJson('agent-manifest.json');
  const network = readJson('cutline_studio.network.json');
  assert.deepEqual(agentCardIssues(card, manifest, network), []);

  const hosted = structuredClone(card);
  hosted.supportedInterfaces[0].protocolBinding = 'JSONRPC';
  assert.deepEqual(agentCardIssues(hosted, manifest, network), ['agent card claims a hosted JSONRPC endpoint']);

  const incomplete = structuredClone(card);
  delete incomplete.version;
  incomplete.skills.pop();
  const issues = agentCardIssues(incomplete, manifest, network);
  assert.equal(issues[0], 'agent card version is missing');
  assert.match(issues[1], /skills must be exactly/);
});
