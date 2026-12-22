import {randomBytes} from 'node:crypto';
import {respond, readJsonBody, postFromSameOrigin} from './instagram.js';
import {openVault, vaultConfig, VaultError} from './vault.js';
import {allocateBalancedVariant, validateWatchEvent, evaluateViewerTestResults} from '../../viewer-tests-core.js';

function sameOrigin(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || (host?.startsWith('localhost') || host?.startsWith('127.0.0.1') ? 'http' : 'https');
  return Boolean(host) && postFromSameOrigin(req, {origin: `${proto}://${host}`});
}

function supabaseServiceConfig(env = process.env) {
  const base = vaultConfig(env);
  const serviceKey = env.CUTLINE_SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!base || !serviceKey) return null;
  return {...base, serviceKey, bucket: env.CUTLINE_VIEWER_BUCKET?.trim() || 'cutline-viewer-tests'};
}

async function sbFetch(cfg, path, {method = 'GET', body, prefer, headers = {}} = {}) {
  const res = await fetch(cfg.url + path, {
    method,
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      ...(body !== undefined ? {'Content-Type': 'application/json'} : {}),
      ...(prefer ? {Prefer: prefer} : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return res;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Storage paths are always rebuilt here from the owner and test ids. The paths
// saved in the database are never used: these requests carry the service key, so
// a tampered row could otherwise reach any file or endpoint in the project.
export function clipPath(owner, testId, variant) {
  if (!UUID.test(owner) || !UUID.test(testId) || !['A', 'B'].includes(variant)) return null;
  return `${owner}/${testId}/${variant.toLowerCase()}.mp4`;
}

async function signClipUrl(cfg, path) {
  if (!path) return null;
  const res = await sbFetch(cfg, `/storage/v1/object/sign/${encodeURIComponent(cfg.bucket)}/${path}`, {
    method: 'POST',
    body: {expiresIn: 600},
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.signedURL ? cfg.url + '/storage/v1' + data.signedURL : null;
}

export default async function handleViewerTests(req, res) {
  const cfg = supabaseServiceConfig();
  const reqUrl = new URL(req.url || '/', 'http://localhost');
  const inviteToken = reqUrl.searchParams.get('token')?.trim();

  if (req.method === 'GET') {
    if (!inviteToken) return respond(res, 200, {configured: Boolean(cfg)});
    if (!cfg) return respond(res, 503, {error: 'Remote viewer test storage is awaiting setup.'});
    try {
      const invRes = await sbFetch(cfg, `/rest/v1/cutline_viewer_invites?select=token,test_id,variant,used&token=eq.${encodeURIComponent(inviteToken)}&limit=1`);
      if (!invRes.ok) return respond(res, 502, {error: 'Could not look up viewer invite.'});
      const [invite] = await invRes.json();
      if (!invite) return respond(res, 404, {error: 'Invite link not found.'});
      if (invite.used) return respond(res, 409, {error: 'Feedback was already submitted for this invite link.'});

      const testRes = await sbFetch(cfg, `/rest/v1/cutline_viewer_tests?select=id,owner,title,question,revoked,expires_at&id=eq.${encodeURIComponent(invite.test_id)}&limit=1`);
      if (!testRes.ok) return respond(res, 502, {error: 'Could not load viewer test.'});
      const [test] = await testRes.json();
      if (!test || test.revoked) return respond(res, 410, {error: 'This private test was closed by the creator.'});
      if (new Date(test.expires_at).getTime() < Date.now()) return respond(res, 410, {error: 'This invite link has expired.'});

      const clipUrl = await signClipUrl(cfg, clipPath(test.owner, test.id, invite.variant));
      if (!clipUrl) {
        return respond(res, 409, {error: 'Clip for this variant was not uploaded or has been deleted.'});
      }
      return respond(res, 200, {
        title: test.title,
        question: test.question || '',
        variantLabel: invite.variant === 'B' ? 'Clip B' : 'Clip A',
        clipUrl,
        expiresAt: test.expires_at,
      });
    } catch {
      return respond(res, 502, {error: 'Could not verify viewer invite.'});
    }
  }

  if (req.method !== 'POST') return respond(res, 405, {error: 'Use GET or POST.'}, {Allow: 'GET, POST'});
  if (!sameOrigin(req)) return respond(res, 403, {error: 'Cross-origin requests are not allowed.'});
  if (!cfg) return respond(res, 503, {error: 'Remote viewer test storage is awaiting Supabase setup (002_viewer_tests.sql & CUTLINE_SUPABASE_SERVICE_ROLE_KEY). Use local blind preview in the meantime.'});

  let body;
  try { body = await readJsonBody(req, 16384); }
  catch { return respond(res, 400, {error: 'Invalid viewer test request.'}); }

  // Invited viewer single-use submission (no creator auth needed; gated strictly by unused invite token)
  if (body?.subAction === 'submitVote') {
    try {
      const event = validateWatchEvent(body);
      const invRes = await sbFetch(cfg, `/rest/v1/cutline_viewer_invites?select=token,test_id,variant,used&token=eq.${encodeURIComponent(event.token)}&limit=1`);
      if (!invRes.ok) return respond(res, 502, {error: 'Could not verify invite token.'});
      const [invite] = await invRes.json();
      if (!invite) return respond(res, 404, {error: 'Invite link not found.'});
      if (invite.used) return respond(res, 409, {error: 'This invite link has already been used.'});

      const testRes = await sbFetch(cfg, `/rest/v1/cutline_viewer_tests?select=id,revoked,expires_at&id=eq.${encodeURIComponent(invite.test_id)}&limit=1`);
      const [test] = testRes.ok ? await testRes.json() : [];
      if (!test || test.revoked || new Date(test.expires_at).getTime() < Date.now()) {
        return respond(res, 410, {error: 'This test is closed or expired.'});
      }

      // Atomic conditional update: only succeed when used=eq.false
      const patchRes = await sbFetch(cfg, `/rest/v1/cutline_viewer_invites?token=eq.${encodeURIComponent(event.token)}&used=eq.false`, {
        method: 'PATCH',
        prefer: 'return=representation',
        body: {
          used: true,
          watched_seconds: event.watchedSeconds,
          held_3s: event.held3s,
          completed: event.completed,
          understood: event.understood,
          clarity_note: event.clarityNote,
          submitted_at: new Date().toISOString(),
        },
      });
      const updated = patchRes.ok ? await patchRes.json() : [];
      if (!updated?.length) return respond(res, 409, {error: 'Feedback was already submitted for this invite link.'});
      return respond(res, 200, {submitted: true});
    } catch (err) {
      return respond(res, 400, {error: err?.message || 'Could not record feedback.'});
    }
  }

  // All creator management actions require authenticated vault session
  try {
    const vault = await openVault(req);
    const subAction = body?.subAction;

    if (subAction === 'create') {
      if (body.creatorApprovedShare !== true) {
        return respond(res, 400, {error: 'Explicit creator approval is required before creating remote test clips.'});
      }
      const title = String(body.title || '').trim().slice(0, 80);
      const question = String(body.question || '').trim().slice(0, 140);
      const variantAName = String(body.variantAName || 'Opening A').trim().slice(0, 60);
      const variantBName = String(body.variantBName || 'Opening B').trim().slice(0, 60);
      const targetInvites = Math.max(4, Math.min(100, Number(body.targetInvites) || 20));
      const days = Math.max(1, Math.min(14, Number(body.expiresDays) || 7));
      if (!title) return respond(res, 400, {error: 'Give this viewer test a title.'});

      const expiresAt = new Date(Date.now() + days * 86400_000).toISOString();
      const createRes = await sbFetch(cfg, '/rest/v1/cutline_viewer_tests', {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          owner: vault.owner,
          title,
          question,
          variant_a_name: variantAName,
          variant_b_name: variantBName,
          target_invites: targetInvites,
          creator_approved_share: true,
          expires_at: expiresAt,
        },
      });
      if (!createRes.ok) return respond(res, 502, {error: 'Could not create viewer test record.'});
      const [created] = await createRes.json();
      const clipAPath = clipPath(vault.owner, created.id, 'A');
      const clipBPath = clipPath(vault.owner, created.id, 'B');

      const signUpload = async (path) => {
        if (!path) return null;
        const upRes = await sbFetch(cfg, `/storage/v1/object/upload/sign/${encodeURIComponent(cfg.bucket)}/${path}`, {method: 'POST', body: {}});
        if (!upRes.ok) return null;
        const d = await upRes.json();
        return d?.url ? cfg.url + '/storage/v1' + d.url : null;
      };
      const [uploadUrlA, uploadUrlB] = await Promise.all([signUpload(clipAPath), signUpload(clipBPath)]);
      if (!uploadUrlA || !uploadUrlB) {
        await sbFetch(cfg, `/rest/v1/cutline_viewer_tests?id=eq.${encodeURIComponent(created.id)}`, {method: 'DELETE'}).catch(() => {});
        return respond(res, 502, {error: 'Could not prepare private upload URLs in storage.'});
      }
      const patchTest = await sbFetch(cfg, `/rest/v1/cutline_viewer_tests?id=eq.${encodeURIComponent(created.id)}`, {
        method: 'PATCH',
        body: {clip_a_path: clipAPath, clip_b_path: clipBPath},
      });
      if (!patchTest.ok) {
        await sbFetch(cfg, `/rest/v1/cutline_viewer_tests?id=eq.${encodeURIComponent(created.id)}`, {method: 'DELETE'}).catch(() => {});
        return respond(res, 502, {error: 'Could not save clip paths for viewer test.'});
      }

      return respond(res, 200, {
        testId: created.id,
        uploadUrlA,
        uploadUrlB,
        expiresAt,
      });
    }

    if (subAction === 'mintInvites') {
      const testId = String(body.testId || '');
      const count = Math.max(1, Math.min(25, Number(body.count) || 4));
      const checkRes = await sbFetch(cfg, `/rest/v1/cutline_viewer_tests?select=id,owner,revoked,expires_at&id=eq.${encodeURIComponent(testId)}&owner=eq.${encodeURIComponent(vault.owner)}&limit=1`);
      const [owned] = checkRes.ok ? await checkRes.json() : [];
      if (!owned || owned.revoked) return respond(res, 404, {error: 'Active test not found for your account.'});
      if (new Date(owned.expires_at).getTime() <= Date.now()) return respond(res, 410, {error: 'This viewer test has expired.'});

      // Verify both clips actually exist in Supabase storage before issuing invite links
      const objectExists = async (path) => {
        if (!path) return false;
        const infoRes = await sbFetch(cfg, `/storage/v1/object/info/authenticated/${encodeURIComponent(cfg.bucket)}/${path}`);
        return infoRes.ok;
      };
      const [hasA, hasB] = await Promise.all(['A', 'B'].map(v => objectExists(clipPath(vault.owner, owned.id, v))));
      if (!hasA || !hasB) {
        return respond(res, 409, {error: 'Both Opening A and Opening B clips must finish uploading before creating invite links.'});
      }

      const existingRes = await sbFetch(cfg, `/rest/v1/cutline_viewer_invites?select=variant&test_id=eq.${encodeURIComponent(testId)}`);
      const existing = existingRes.ok ? (await existingRes.json()).map(r => r.variant) : [];
      const rows = [];
      for (let i = 0; i < count; i++) {
        const variant = allocateBalancedVariant([...existing, ...rows.map(r => r.variant)]);
        rows.push({token: randomBytes(24).toString('base64url'), test_id: testId, variant});
      }
      const insRes = await sbFetch(cfg, '/rest/v1/cutline_viewer_invites', {
        method: 'POST',
        prefer: 'return=representation',
        body: rows,
      });
      if (!insRes.ok) return respond(res, 502, {error: 'Could not create invite links.'});
      return respond(res, 200, {invites: rows.map(({token, variant}) => ({token, variant}))});
    }

    if (subAction === 'results') {
      const testId = String(body.testId || '');
      const testRes = await sbFetch(cfg, `/rest/v1/cutline_viewer_tests?select=id,title,variant_a_name,variant_b_name,target_invites,revoked,expires_at&id=eq.${encodeURIComponent(testId)}&owner=eq.${encodeURIComponent(vault.owner)}&limit=1`);
      const [owned] = testRes.ok ? await testRes.json() : [];
      if (!owned) return respond(res, 404, {error: 'Viewer test not found.'});

      const invRes = await sbFetch(cfg, `/rest/v1/cutline_viewer_invites?select=token,variant,used,watched_seconds,held_3s,completed,understood,clarity_note,submitted_at&test_id=eq.${encodeURIComponent(testId)}`);
      const invites = invRes.ok ? await invRes.json() : [];
      const responses = invites.filter(i => i.used).map(i => ({
        variant: i.variant,
        held3s: Boolean(i.held_3s),
        completed: Boolean(i.completed),
        understood: i.understood,
        clarityNote: i.clarity_note || '',
      }));
      const summary = evaluateViewerTestResults({
        responses,
        targetInvites: owned.target_invites,
        variantAName: owned.variant_a_name,
        variantBName: owned.variant_b_name,
      });
      return respond(res, 200, {
        test: owned,
        inviteCount: invites.length,
        summary,
        notes: responses.filter(r => r.clarityNote).map(r => ({variant: r.variant, text: r.clarityNote})).slice(0, 20),
      });
    }

    if (subAction === 'revoke') {
      const testId = String(body.testId || '');
      const delRes = await sbFetch(cfg, `/rest/v1/cutline_viewer_tests?id=eq.${encodeURIComponent(testId)}&owner=eq.${encodeURIComponent(vault.owner)}`, {
        method: 'PATCH',
        prefer: 'return=representation',
        body: {revoked: true},
      });
      if (!delRes.ok) return respond(res, 502, {error: 'Could not revoke this viewer test. Please retry.'});
      const updated = await delRes.json();
      if (!updated?.length) return respond(res, 404, {error: 'Viewer test not found.'});
      const [row] = updated;
      const deleteErrors = [];
      for (const path of ['A', 'B'].map(v => clipPath(vault.owner, row.id, v))) {
        if (!path) continue;
        try {
          const objDel = await sbFetch(cfg, `/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${path}`, {method: 'DELETE'});
          if (!objDel.ok && objDel.status !== 404) deleteErrors.push(path);
        } catch {
          deleteErrors.push(path);
        }
      }
      if (deleteErrors.length) {
        return respond(res, 502, {
          error: 'Invite links revoked, but hosted clip deletion failed. Click Close & delete test again to finish cleanup.',
          revoked: true,
          retryDelete: true,
        });
      }
      return respond(res, 200, {revoked: true, clipsDeleted: true});
    }

    return respond(res, 400, {error: 'Unsupported viewer test action.'});
  } catch (error) {
    if (error instanceof VaultError) return respond(res, error.status, {error: error.message});
    return respond(res, 502, {error: 'Viewer test service temporarily unavailable.'});
  }
}
