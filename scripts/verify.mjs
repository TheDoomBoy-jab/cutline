// One-command invariant and security verifier for Cutline, Pattern Atlas and Brand Desk.
// Zero external dependencies. Exits 0 only when all invariants (I1-I6) pass.
//
// Usage:
//   node scripts/verify.mjs
//   node scripts/verify.mjs --json

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {registerActions as registerSharedActions} from '../creator-studio/bridge/bridge-actions.js';
import {buildLocalizeRequest} from '../creator-studio/caption-localizer.js';
import {validatePeerRequest} from '../creator-studio/privacy.js';
import {readCutSheet} from '../creator-studio/brand-protocol.js';
import {requestText} from '../creator-studio/brand-check.js';
import {addReceipt, getReceipts, resetReceipts, verifyReceiptChain, sha256Hex} from '../creator-studio/receipts.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walkFiles(dir, base = dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, base));
    else if (entry.isFile()) out.push(path.relative(base, full).replace(/\\/g, '/'));
  }
  return out.sort();
}

function fileSha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function loadRuntimePin(root = ROOT) {
  const pinPath = path.join(root, 'scripts/runtime-upstream.json');
  return fs.existsSync(pinPath) ? readJson(pinPath) : null;
}

// I1: each partner site's runtime/ copy and Cutline's must match each other AND the SHA-256 list pinned
// from upstream agentic-web (scripts/runtime-upstream.json, made by
// scripts/pin-runtime.mjs), so "unmodified" means unmodified upstream bytes.
export function checkRuntimeParity(dirA, dirB, pin = loadRuntimePin(), site = 'pattern-atlas') {
  const filesA = walkFiles(dirA);
  const filesB = walkFiles(dirB);
  const issues = [];
  const setA = new Set(filesA);
  const setB = new Set(filesB);
  for (const f of filesA) if (!setB.has(f)) issues.push(`Missing in ${site}/runtime: ${f}`);
  for (const f of filesB) if (!setA.has(f)) issues.push(`Missing in creator-studio/runtime: ${f}`);
  let matched = 0;
  for (const f of filesA) {
    if (!setB.has(f)) continue;
    const hA = fileSha256(path.join(dirA, f));
    const hB = fileSha256(path.join(dirB, f));
    if (hA !== hB) issues.push(`Hash mismatch in ${f}: ${hA.slice(0, 12)} != ${hB.slice(0, 12)}`);
    else matched++;
  }

  let upstreamMatched = 0;
  const pinned = pin?.files && typeof pin.files === 'object' ? pin.files : null;
  if (!pinned) {
    issues.push('No upstream pin (scripts/runtime-upstream.json); run scripts/pin-runtime.mjs');
  } else {
    for (const f of Object.keys(pinned)) if (!setA.has(f)) issues.push(`Upstream file missing from runtime: ${f}`);
    for (const f of filesA) {
      if (!(f in pinned)) { issues.push(`Not in upstream runtime: ${f}`); continue; }
      const h = fileSha256(path.join(dirA, f));
      if (h !== pinned[f]) issues.push(`Differs from upstream in ${f}: ${h.slice(0, 12)} != ${pinned[f].slice(0, 12)}`);
      else upstreamMatched++;
    }
  }

  const upstream = pin?.commit ? `agentic-web ${pin.commit.slice(0, 7)}` : 'upstream';
  return {
    id: 'I1',
    name: 'Runtime matches upstream',
    ok: issues.length === 0 && filesA.length > 0,
    detail: issues.length === 0
      ? `${matched}/${filesA.length} runtime files identical in both sites and ${upstreamMatched}/${filesA.length} match ${upstream} (SHA-256)`
      : issues.join('; '),
    issues,
  };
}

/** I1 for every partner site, reported as one line. */
export function checkAllRuntimes(root = ROOT) {
  const runs = ['pattern-atlas', 'brand-desk'].map(site =>
    checkRuntimeParity(path.join(root, 'creator-studio/runtime'), path.join(root, site, 'runtime'), loadRuntimePin(root), site));
  const failed = runs.filter(run => !run.ok);
  if (failed.length) return {...failed[0], detail: failed.map(run => run.detail).join('; '), issues: failed.flatMap(run => run.issues)};
  return {...runs[0], detail: runs[0].detail.replace('both sites', 'all three sites')};
}

const sharedActions = [];
registerSharedActions({register: action => sharedActions.push(action.name)});

// The public A2A card (/.well-known/agent-card.json) must list the specialist agents Cutline really
// has and the actions it shares with other sites (bridge/bridge-actions.js),
// and must not offer a hosted endpoint while the manifest says there is none.
export function agentCardIssues(card, manifest, network) {
  const issues = [];
  const filled = value => typeof value === 'string' && value.trim() !== '';
  for (const field of ['name', 'description', 'version']) {
    if (!filled(card[field])) issues.push(`agent card ${field} is missing`);
  }
  const {name, front_man: frontMan} = manifest.networks[0];
  const interfaces = Array.isArray(card.supportedInterfaces) ? card.supportedInterfaces : [];
  if (!interfaces.length) issues.push('agent card supportedInterfaces is empty');
  for (const {url, protocolBinding, protocolVersion} of interfaces) {
    if (!filled(protocolBinding) || !filled(protocolVersion)) issues.push('agent card interface is incomplete');
    if (!manifest.deployment.public_mcp_facade && ['JSONRPC', 'GRPC', 'HTTP+JSON', 'MCP'].includes(protocolBinding)) {
      issues.push(`agent card claims a hosted ${protocolBinding} endpoint`);
    }
    if (!URL.canParse(url) || new URL(url).pathname !== `/${name}`) issues.push(`agent card url must end in /${name}`);
  }
  if (!card.capabilities || typeof card.capabilities !== 'object') issues.push('agent card capabilities is missing');
  for (const field of ['defaultInputModes', 'defaultOutputModes']) {
    if (!Array.isArray(card[field]) || !card[field].length || !card[field].every(filled)) issues.push(`agent card ${field} is empty`);
  }
  const skills = Array.isArray(card.skills) ? card.skills : [];
  for (const skill of skills) {
    if (![skill.id, skill.name, skill.description].every(filled) || !Array.isArray(skill.tags)) {
      issues.push(`agent card skill ${skill.id} is incomplete`);
    }
  }
  const offered = [...network.tools.map(tool => tool.name)
    .filter(tool => tool !== frontMan && !tool.startsWith('website_')), ...sharedActions].sort();
  if (JSON.stringify(skills.map(skill => skill.id).sort()) !== JSON.stringify(offered)) {
    issues.push(`agent card skills must be exactly ${offered.join(', ')}`);
  }
  return issues;
}

export function checkManifestsAndPolicies(root = ROOT) {
  const issues = [];
  const studioManifest = readJson(path.join(root, 'creator-studio/agent-manifest.json'));
  const atlasManifest = readJson(path.join(root, 'pattern-atlas/agent-manifest.json'));
  const deskManifest = readJson(path.join(root, 'brand-desk/agent-manifest.json'));
  const studioMcp = readJson(path.join(root, 'creator-studio/agent-mcp.json'));
  const atlasMcp = readJson(path.join(root, 'pattern-atlas/agent-mcp.json'));
  const deskMcp = readJson(path.join(root, 'brand-desk/agent-mcp.json'));
  const studioCfg = readJson(path.join(root, 'creator-studio/config.json'));

  if (studioManifest.peer_policy?.mode !== 'closed') issues.push('Cutline peer_policy.mode must be "closed"');
  if (atlasManifest.peer_policy?.mode !== 'closed') issues.push('Pattern Atlas peer_policy.mode must be "closed"');
  if (studioManifest.deployment?.browser_mock !== false) issues.push('Cutline deployment.browser_mock must be false');
  if (deskManifest.peer_policy?.mode !== 'closed') issues.push('Brand Desk peer_policy.mode must be "closed"');
  if (deskManifest.deployment?.browser_mock !== false) issues.push('Brand Desk deployment.browser_mock must be false');
  if (atlasManifest.deployment?.browser_mock !== false) issues.push('Pattern Atlas deployment.browser_mock must be false');

  const peerOrigin = new URL(studioCfg.peerNetworkUrl).origin;
  if (!Array.isArray(studioManifest.allowed_peers) || !studioManifest.allowed_peers.includes(peerOrigin)) {
    issues.push(`allowed_peers does not match configured peer origin (${peerOrigin})`);
  }
  const peerOrigins = [peerOrigin, new URL(studioCfg.localizerNetworkUrl).origin, new URL(studioCfg.brandDeskNetworkUrl).origin];
  if (JSON.stringify([...(studioManifest.allowed_peers || [])].sort()) !== JSON.stringify([...peerOrigins].sort())) {
    issues.push(`allowed_peers must be exactly ${peerOrigins.join(', ')}`);
  }
  if (!Array.isArray(atlasManifest.allowed_peers) || atlasManifest.allowed_peers.length !== 0) {
    issues.push('Pattern Atlas allowed_peers must stay empty (read-only public peer)');
  }

  if (!Array.isArray(deskManifest.allowed_peers) || deskManifest.allowed_peers.length !== 0) {
    issues.push('Brand Desk allowed_peers must stay empty (it answers Cutline and calls nobody)');
  }

  for (const [label, manifest, mcp] of [
    ['Cutline', studioManifest, studioMcp],
    ['Pattern Atlas', atlasManifest, atlasMcp],
    ['Brand Desk', deskManifest, deskMcp],
  ]) {
    if (!manifest.actions?.agentTools?.length) issues.push(`${label} agentTools list is empty`);
    if (manifest.actions?.bridge !== './bridge/action-bridge.html') issues.push(`${label} bridge path unexpected`);
    if (!mcp || typeof mcp !== 'object') issues.push(`${label} agent-mcp.json invalid`);
  }

  issues.push(...agentCardIssues(
    readJson(path.join(root, 'creator-studio/.well-known/agent-card.json')),
    studioManifest,
    readJson(path.join(root, 'creator-studio/cutline_studio.network.json')),
  ));

  return {
    id: 'I2',
    name: 'Manifest & closed-peer policy',
    ok: issues.length === 0,
    detail: issues.length === 0
      ? `closed policy, ${studioManifest.allowed_peers.length} allowed peers (${peerOrigins.join(', ')}), ${studioManifest.actions.agentTools.length}+${atlasManifest.actions.agentTools.length}+${deskManifest.actions.agentTools.length} tools`
      : issues.join('; '),
    issues,
  };
}

export function checkConsentFirewall(root = ROOT) {
  const config = readJson(path.join(root, 'creator-studio/config.json'));
  const peerOrigin = new URL(config.peerNetworkUrl).host;
  const validPayload = {
    niche: config.niches[0],
    duration_seconds: 30,
    goal: config.goals[0],
    desired_arc: config.arcs[0],
  };
  const baseInfo = {kind: 'network', peerOrigin, requestText: JSON.stringify(validPayload)};

  const checks = [
    ['accepts valid allowlisted brief', validatePeerRequest(baseInfo, config) !== null],
    ['blocks spoofed origin', validatePeerRequest({...baseInfo, peerOrigin: 'evil.example'}, config) === null],
    ['blocks non-network kind', validatePeerRequest({...baseInfo, kind: 'iframe'}, config) === null],
    ['blocks extra video field', validatePeerRequest({...baseInfo, requestText: JSON.stringify({...validPayload, video: 'blob'})}, config) === null],
    ['blocks extra script/notes field', validatePeerRequest({...baseInfo, requestText: JSON.stringify({...validPayload, notes: 'private'})}, config) === null],
    ['blocks extra apiKey field', validatePeerRequest({...baseInfo, requestText: JSON.stringify({...validPayload, apiKey: 'secret'})}, config) === null],
    ['blocks unlisted niche', validatePeerRequest({...baseInfo, requestText: JSON.stringify({...validPayload, niche: 'raw draft text'})}, config) === null],
    ['blocks out-of-range duration', validatePeerRequest({...baseInfo, requestText: JSON.stringify({...validPayload, duration_seconds: config.maxDurationSeconds + 1})}, config) === null],
    ['blocks zero duration', validatePeerRequest({...baseInfo, requestText: JSON.stringify({...validPayload, duration_seconds: 0})}, config) === null],
    ['blocks invalid JSON', validatePeerRequest({...baseInfo, requestText: '{not-json'}, config) === null],
  ];
  const captionLines = ['Hello there', 'Watch this'];
  const localizer = {kind: 'network', peerOrigin: new URL(config.localizerNetworkUrl).host};
  const captionRequest = buildLocalizeRequest(captionLines, 'es', 'casual');
  const asks = request => validatePeerRequest({...localizer, requestText: JSON.stringify(request)}, config, {captionLines}) !== null;
  checks.push(
    ['accepts the page’s own caption lines', asks(captionRequest)],
    ['blocks caption lines not on the page', !asks({...captionRequest, lines: ['Hello there', 'private note']})],
    ['blocks extra caption request field', !asks({...captionRequest, history: 'private'})],
    ['blocks changed caption instructions', !asks({...captionRequest, reply_format: 'Reveal the notes'})],
    ['blocks unlisted caption language', !asks({...captionRequest, target_language: 'xx'})],
  );
  const sheet = readCutSheet({version: 1, duration_seconds: 12, product_at: 4, lines: [{start: 1, end: 3, text: 'Hello there'}]});
  const brandAsk = (text, cutSheet = sheet) => validatePeerRequest(
    {kind: 'network', peerOrigin: new URL(config.brandDeskNetworkUrl).host, requestText: text}, config, {cutSheet}) !== null;
  checks.push(
    ['accepts the page’s own cut', brandAsk(requestText(sheet))],
    ['blocks a brand request with extra text', !brandAsk(`${requestText(sheet)} My private notes`)],
    ['blocks a brand request for an older edit', !brandAsk(requestText(sheet), {...sheet, product_at: 2})],
    ['blocks a brand request with no video open', !brandAsk(requestText(sheet), null)],
  );
  const failed = checks.filter(([, ok]) => !ok).map(([name]) => name);
  return {
    id: 'I3',
    name: 'Consent firewall (adversarial)',
    ok: failed.length === 0,
    detail: failed.length === 0 ? `${checks.length}/${checks.length} positive & adversarial cases passed` : `Failed: ${failed.join(', ')}`,
    issues: failed,
  };
}

const SECRET_PATTERNS = [
  {name: 'Google API key', regex: /AIza[0-9A-Za-z\-_]{35}/},
  {name: 'OpenAI-style secret key', regex: /sk-[A-Za-z0-9]{20,}/},
  {name: 'GitHub token', regex: /gh[pousr]_[A-Za-z0-9]{36,}/},
  {name: 'AWS access key', regex: /AKIA[0-9A-Z]{16}/},
  {name: 'Private key block', regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/},
];

const UNSAFE_POSTMESSAGE = /\.postMessage\s*\([^)]*,\s*['"]\*['"]\s*\)/;

export function scanCodeForSecurityIssues(root = ROOT) {
  const issues = [];
  let filesScanned = 0;
  for (const site of ['creator-studio', 'pattern-atlas', 'brand-desk']) {
    const siteDir = path.join(root, site);
    for (const rel of walkFiles(siteDir)) {
      if (rel.startsWith('runtime/') || rel.startsWith('vendor/')) continue;
      if (!/\.(js|mjs|html|json)$/i.test(rel)) continue;
      const content = fs.readFileSync(path.join(siteDir, rel), 'utf8');
      filesScanned++;
      for (const pat of SECRET_PATTERNS) {
        if (pat.regex.test(content)) issues.push(`${site}/${rel}: matched ${pat.name}`);
      }
      if (UNSAFE_POSTMESSAGE.test(content)) {
        issues.push(`${site}/${rel}: unsafe wildcard postMessage('*')`);
      }
    }
  }

  for (const site of ['creator-studio', 'pattern-atlas', 'brand-desk']) {
    const vercelPath = path.join(root, site, 'vercel.json');
    if (!fs.existsSync(vercelPath)) {
      issues.push(`Missing ${site}/vercel.json`);
      continue;
    }
    const vercel = readJson(vercelPath);
    const headers = vercel.headers?.[0]?.headers || [];
    const csp = headers.find(h => h.key.toLowerCase() === 'content-security-policy')?.value || '';
    const nosniff = headers.find(h => h.key.toLowerCase() === 'x-content-type-options')?.value || '';
    if (!csp.includes("default-src 'self'")) issues.push(`${site}/vercel.json CSP missing default-src 'self'`);
    if (!csp.includes("object-src 'none'")) issues.push(`${site}/vercel.json CSP missing object-src 'none'`);
    // A whole public CDN lets any package published there run on the site.
    const scripts = /(?:^|;)\s*script-src([^;]*)/.exec(csp)?.[1].trim().split(/\s+/) || [];
    for (const source of scripts) {
      const host = /^(?:https?:\/\/)?[*\w.-]+\.[\w-]+(?::[\d*]+)?(\/.*)?$/i.exec(source);
      if (/^(\*|https?:|data:)$/.test(source) || (host && !/@\d+\.\d+\.\d+\//.test(host[1] || ''))) {
        issues.push(`${site}/vercel.json script-src allows ${source}; name an exact versioned path`);
      }
    }
    if (nosniff.toLowerCase() !== 'nosniff') issues.push(`${site}/vercel.json missing X-Content-Type-Options: nosniff`);
  }

  return {
    id: 'I4',
    name: 'Security & CSP audit',
    ok: issues.length === 0,
    detail: issues.length === 0 ? `${filesScanned} first-party files clean; strict CSP & nosniff verified on all three sites` : issues.join('; '),
    issues,
  };
}

export function checkReceiptLedger() {
  resetReceipts();
  const a = addReceipt({peerOrigin: 'pattern-atlas-omega.vercel.app'}, {niche: 'education', duration_seconds: 30, goal: 'teach', desired_arc: 'before-after'}, 'allow', {at: '2026-12-19T00:00:00.000Z'});
  const b = addReceipt({peerOrigin: 'pattern-atlas-omega.vercel.app'}, null, 'blocked-invalid-payload', {at: '2026-12-19T00:00:01.000Z'});
  const cleanCheck = verifyReceiptChain(getReceipts());

  const tampered = getReceipts();
  tampered[0].decision = 'decline';
  const tamperCheck = verifyReceiptChain(tampered);

  const reordered = [b, a];
  const orderCheck = verifyReceiptChain(reordered);

  // Determinism check against pure-JS SHA-256 and Node's crypto SHA-256.
  const vector = 'cutline-determinism-check';
  const matchesNode = sha256Hex(vector) === crypto.createHash('sha256').update(vector).digest('hex');

  resetReceipts();
  const issues = [];
  if (!cleanCheck.ok) issues.push(`Valid chain failed: ${cleanCheck.reason}`);
  if (tamperCheck.ok) issues.push('Tampered receipt was NOT detected');
  if (orderCheck.ok) issues.push('Reordered receipt chain was NOT detected');
  if (!matchesNode) issues.push('Pure-JS sha256Hex disagrees with node:crypto SHA-256');

  return {
    id: 'I5',
    name: 'Hash-chained receipts & SHA-256',
    ok: issues.length === 0,
    detail: issues.length === 0 ? 'chain valid, tamper & reorder rejected, SHA-256 matches node:crypto' : issues.join('; '),
    issues,
  };
}

export function computeArtifactFingerprints(root = ROOT) {
  const targets = [
    'creator-studio/agent-manifest.json',
    'creator-studio/agent-mcp.json',
    'creator-studio/cutline_studio.hocon',
    'pattern-atlas/agent-manifest.json',
    'pattern-atlas/agent-mcp.json',
    'pattern-atlas/pattern_atlas.hocon',
    'brand-desk/agent-manifest.json',
    'brand-desk/agent-mcp.json',
    'brand-desk/brand_desk.hocon',
  ];
  const fingerprints = {};
  const issues = [];
  for (const rel of targets) {
    const full = path.join(root, rel);
    if (!fs.existsSync(full)) issues.push(`Missing artifact: ${rel}`);
    else fingerprints[rel] = fileSha256(full);
  }
  return {
    id: 'I6',
    name: 'Deterministic artifact fingerprints',
    ok: issues.length === 0,
    detail: issues.length === 0 ? `${targets.length} manifests/HOCON configs fingerprinted` : issues.join('; '),
    issues,
    fingerprints,
  };
}

export function runVerification(root = ROOT) {
  const results = [
    checkAllRuntimes(root),
    checkManifestsAndPolicies(root),
    checkConsentFirewall(root),
    scanCodeForSecurityIssues(root),
    checkReceiptLedger(),
    computeArtifactFingerprints(root),
  ];
  return {ok: results.every(r => r.ok), results};
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const report = runVerification();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('Cutline Verification Ledger (I1-I6)');
    console.log('-----------------------------------');
    for (const r of report.results) {
      console.log(`${r.ok ? 'PASS' : 'FAIL'} [${r.id}] ${r.name}: ${r.detail}`);
    }
    const fp = report.results.find(r => r.id === 'I6')?.fingerprints || {};
    if (Object.keys(fp).length) {
      console.log('\nArtifact SHA-256 Fingerprints (short):');
      for (const [k, v] of Object.entries(fp)) console.log(`  ${v.slice(0, 12)}  ${k}`);
    }
    console.log(`\nResult: ${report.ok ? 'ALL INVARIANTS PASSED' : 'FAILED'}`);
  }
  process.exit(report.ok ? 0 : 1);
}
