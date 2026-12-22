#!/usr/bin/env node
/**
 * One-shot Supabase provisioning helper for Cutline remote viewer tests.
 * Usage:
 *   CUTLINE_SUPABASE_URL="https://<ref>.supabase.co" \
 *   CUTLINE_SUPABASE_SERVICE_ROLE_KEY="<service_role_key>" \
 *   node scripts/setup-viewer-tests.mjs
 */
import {readFile} from 'node:fs/promises';

const url = process.env.CUTLINE_SUPABASE_URL?.replace(/\/$/, '');
const serviceKey = process.env.CUTLINE_SUPABASE_SERVICE_ROLE_KEY?.trim();
const bucket = process.env.CUTLINE_VIEWER_BUCKET?.trim() || 'cutline-viewer-tests';

if (!url || !serviceKey) {
  console.error('Set CUTLINE_SUPABASE_URL and CUTLINE_SUPABASE_SERVICE_ROLE_KEY before running.');
  process.exit(1);
}

const headers = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  'Content-Type': 'application/json',
};

const bucketRes = await fetch(`${url}/storage/v1/bucket/${encodeURIComponent(bucket)}`, {headers});
if (bucketRes.status === 404 || bucketRes.status === 400) {
  const createBucket = await fetch(`${url}/storage/v1/bucket`, {
    method: 'POST',
    headers,
    body: JSON.stringify({id: bucket, name: bucket, public: false, file_size_limit: 52428800}),
  });
  if (!createBucket.ok) {
    console.error('Failed to create private bucket:', await createBucket.text());
    process.exit(1);
  }
  console.log(`Created private storage bucket "${bucket}".`);
} else if (bucketRes.ok) {
  console.log(`Storage bucket "${bucket}" already exists.`);
} else {
  console.error('Could not check storage bucket:', bucketRes.status, await bucketRes.text());
  process.exit(1);
}

const tableRes = await fetch(`${url}/rest/v1/cutline_viewer_tests?select=id&limit=1`, {headers});
if (tableRes.ok) {
  console.log('Verified cutline_viewer_tests & cutline_viewer_invites tables are active.');
  console.log('If you have not yet, also run supabase/migrations/202612220001_viewer_tests_server_only.sql so only the server can write to them.');
} else {
  console.log('Tables from supabase/migrations/002_viewer_tests.sql are not applied yet.');
  const sql = (await Promise.all(['002_viewer_tests.sql', '202612220001_viewer_tests_server_only.sql']
    .map(name => readFile(new URL('../supabase/migrations/' + name, import.meta.url), 'utf8')))).join('\n');
  console.log('Run this SQL in Supabase SQL Editor:\n\n' + sql);
  process.exit(2);
}
