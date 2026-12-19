// Records the SHA-256 of every file in upstream agentic-web's runtime/ so
// `npm run verify` (I1) can prove both site copies are unmodified upstream bytes.
//
// Usage (after syncing runtime/ from upstream):
//   node scripts/pin-runtime.mjs ../agentic-web

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UPSTREAM_RUNTIME = 'skills/agentify-website/runtime';

function walk(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, base));
    else if (entry.isFile()) out.push(path.relative(base, full).replace(/\\/g, '/'));
  }
  return out.sort();
}

const upstream = path.resolve(process.argv[2] || path.join(ROOT, '../agentic-web'));
const runtimeDir = path.join(upstream, UPSTREAM_RUNTIME);
if (!fs.existsSync(runtimeDir)) {
  console.error(`No ${UPSTREAM_RUNTIME} under ${upstream}. Pass the path to an agentic-web checkout.`);
  process.exit(1);
}
const commit = execFileSync('git', ['-C', upstream, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
const files = {};
for (const rel of walk(runtimeDir)) {
  files[rel] = crypto.createHash('sha256').update(fs.readFileSync(path.join(runtimeDir, rel))).digest('hex');
}
const pin = {
  repository: 'https://github.com/cognizant-ai-labs/agentic-web',
  commit,
  path: UPSTREAM_RUNTIME,
  files,
};
fs.writeFileSync(path.join(ROOT, 'scripts/runtime-upstream.json'), JSON.stringify(pin, null, 2) + '\n');
console.log(`Pinned ${Object.keys(files).length} runtime files at agentic-web ${commit.slice(0, 7)}.`);
