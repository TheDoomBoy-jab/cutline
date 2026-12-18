import {allocateBalancedVariant, evaluateViewerTestResults} from './viewer-tests-core.js';
import {saveLocalViewerClips, deleteLocalViewerClips} from './viewer-clips-store.js';

const LOCAL_TESTS_KEY = 'cutline-viewer-tests-local-v1';

function readLocalTests() {
  try { return JSON.parse(localStorage.getItem(LOCAL_TESTS_KEY) || '{}'); }
  catch { return {}; }
}

function writeLocalTests(data) {
  try { localStorage.setItem(LOCAL_TESTS_KEY, JSON.stringify(data)); } catch {}
}

function pct(val) {
  return val === null || val === undefined ? '—' : `${Math.round(val * 100)}%`;
}

export function setupViewerTestsUI(host, {getVersions, applyVersion, getAuth, encodeVersionClip, getSourceClip, message}) {
  const details = document.createElement('details');
  details.className = 'studio-disclosure viewer-tests-panel';
  details.innerHTML = `<summary>Private viewer tests (A/B openings)</summary>
    <p class="small">Invite trusted reviewers with one-time links, randomly assigned to Opening A or Opening B. No footage is shared unless you explicitly check consent below.</p>
    <p class="small muted vt-mode-pill" role="status">Checking remote viewer storage…</p>
    <label class="small">Test title <input class="vt-title-input" maxlength="80" value="Opening comparison"></label>
    <label class="small">Clarity question (optional) <input class="vt-question-input" maxlength="140" value="Did the first 3 seconds make you want to keep watching?"></label>
    <div class="edit-actions">
      <label class="small">Version A <select class="vt-var-a"></select></label>
      <label class="small">Version B <select class="vt-var-b"></select></label>
      <label class="small">Target sample <select class="vt-target"><option value="10">10 responses</option><option value="20" selected>20 responses</option><option value="30">30 responses</option></select></label>
    </div>
    <label class="small"><input class="vt-consent" type="checkbox"> I selected these two versions and explicitly approve sharing private test clips with invited viewers only</label>
    <div class="edit-actions">
      <button class="button primary vt-create" type="button" disabled>Create invite links</button>
      <button class="button vt-refresh" type="button">Refresh results</button>
      <button class="button vt-revoke" type="button" disabled>Close &amp; delete test</button>
    </div>
    <p class="small vt-status" role="status">Save two edit versions above (e.g. Opening A &amp; Opening B) to run a private viewer test.</p>
    <div class="vt-invites small"></div>
    <div class="vt-results small"></div>`;
  host.append(details);

  const $ = s => details.querySelector(s);
  let activeTest = null;

  function syncVersionOptions() {
    const versions = getVersions() || [];
    for (const sel of [$('.vt-var-a'), $('.vt-var-b')]) {
      const prev = sel.value;
      sel.replaceChildren();
      if (!versions.length) sel.add(new Option('Save versions first', ''));
      for (const v of versions) sel.add(new Option(v.name, v.id));
      if (prev && versions.some(v => v.id === prev)) sel.value = prev;
    }
    if (versions.length >= 2 && $('.vt-var-a').value === $('.vt-var-b').value) {
      $('.vt-var-b').value = versions[1].id;
    }
    updateCreateButton();
  }

  function updateCreateButton() {
    const versions = getVersions() || [];
    const distinct = $('.vt-var-a').value && $('.vt-var-b').value && $('.vt-var-a').value !== $('.vt-var-b').value;
    $('.vt-create').disabled = !($('.vt-consent').checked && versions.length >= 2 && distinct);
    $('.vt-revoke').disabled = !activeTest;
  }

  function renderInvites() {
    const box = $('.vt-invites');
    box.replaceChildren();
    if (!activeTest?.invites?.length) return;
    const head = document.createElement('p');
    head.innerHTML = `<strong>One-time invite links (${activeTest.invites.filter(i => i.used).length}/${activeTest.invites.length} submitted):</strong>`;
    box.append(head);
    for (const inv of activeTest.invites.slice(0, 8)) {
      const row = document.createElement('div');
      row.className = 'edit-actions';
      const url = activeTest.mode === 'remote'
        ? `${location.origin}/viewer-test.html?token=${encodeURIComponent(inv.token)}`
        : `${location.origin}/viewer-test.html?local=${encodeURIComponent(activeTest.id)}&token=${encodeURIComponent(inv.token)}`;
      const tag = document.createElement('span');
      tag.textContent = `Arm ${inv.variant} · ${inv.used ? 'Submitted' : 'Unused'}`;
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'button';
      copy.textContent = 'Copy invite';
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(url); $('.vt-status').textContent = `Copied single-use invite link (${inv.variant}).`; }
        catch { $('.vt-status').textContent = url; }
      };
      const openLink = document.createElement('a');
      openLink.href = url;
      openLink.target = '_blank';
      openLink.rel = 'noopener';
      openLink.className = 'button';
      openLink.textContent = 'Open viewer page';
      row.append(tag, copy, openLink);
      box.append(row);
    }
  }

  function escapeText(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }

  function renderResults(summary, notes = []) {
    const box = $('.vt-results');
    box.replaceChildren();
    if (!summary) return;
    const verdict = document.createElement('p');
    const label = document.createElement('strong');
    label.textContent = summary.status === 'leader' ? 'Result: ' : summary.status === 'inconclusive' ? 'Inconclusive: ' : 'Pending sample: ';
    verdict.replaceChildren(label, summary.headline);
    const table = document.createElement('div');
    table.className = 'small';
    table.innerHTML = `
      <div><strong>${escapeText(summary.variantA.name)}</strong>: ${summary.variantA.hold3s.k}/${summary.variantA.hold3s.n} held 3s (${pct(summary.variantA.hold3s.rate)}, 95% CI ${pct(summary.variantA.hold3s.low)}–${pct(summary.variantA.hold3s.high)}) · Completed ${summary.variantA.completed.k}/${summary.variantA.completed.n}</div>
      <div><strong>${escapeText(summary.variantB.name)}</strong>: ${summary.variantB.hold3s.k}/${summary.variantB.hold3s.n} held 3s (${pct(summary.variantB.hold3s.rate)}, 95% CI ${pct(summary.variantB.hold3s.low)}–${pct(summary.variantB.hold3s.high)}) · Completed ${summary.variantB.completed.k}/${summary.variantB.completed.n}</div>
    `;
    box.append(verdict, table);

    const actions = document.createElement('div');
    actions.className = 'edit-actions';
    const applyA = document.createElement('button');
    applyA.type = 'button';
    applyA.className = summary.winner === 'A' ? 'button primary' : 'button';
    applyA.textContent = `Apply ${summary.variantA.name} (Undoable)`;
    applyA.onclick = () => applyVersion(activeTest.versionAId);
    const applyB = document.createElement('button');
    applyB.type = 'button';
    applyB.className = summary.winner === 'B' ? 'button primary' : 'button';
    applyB.textContent = `Apply ${summary.variantB.name} (Undoable)`;
    applyB.onclick = () => applyVersion(activeTest.versionBId);
    actions.append(applyA, applyB);
    box.append(actions);

    if (notes.length) {
      const ul = document.createElement('ul');
      for (const n of notes.slice(0, 6)) {
        const li = document.createElement('li');
        li.textContent = `[Clip ${n.variant}] ${n.text}`;
        ul.append(li);
      }
      box.append(ul);
    }
    const note = document.createElement('p');
    note.className = 'muted';
    note.textContent = summary.disclaimer;
    box.append(note);
  }

  async function refreshResults() {
    if (!activeTest) return;
    if (activeTest.mode === 'remote') {
      try {
        const auth = await getAuth();
        const res = await fetch('/api/viewer-tests', {
          method: 'POST',
          headers: {'Content-Type': 'application/json', ...(auth ? {Authorization: auth} : {})},
          body: JSON.stringify({subAction: 'results', testId: activeTest.id}),
        });
        const data = await res.json();
        if (!res.ok) throw Error(data.error || 'Could not load results.');
        renderResults(data.summary, data.notes);
      } catch (err) {
        $('.vt-status').textContent = err?.message || 'Could not refresh remote results.';
      }
      return;
    }
    const store = readLocalTests();
    const record = store[activeTest.id];
    if (!record) return;
    activeTest.invites = record.invites || [];
    renderInvites();
    const responses = activeTest.invites.filter(i => i.used).map(i => ({
      variant: i.variant,
      held3s: Boolean(i.held3s),
      completed: Boolean(i.completed),
      understood: i.understood,
      clarityNote: i.clarityNote || '',
    }));
    const summary = evaluateViewerTestResults({
      responses,
      targetInvites: activeTest.targetInvites,
      variantAName: activeTest.variantAName,
      variantBName: activeTest.variantBName,
    });
    renderResults(summary, responses.filter(r => r.clarityNote).map(r => ({variant: r.variant, text: r.clarityNote})));
  }

  let remoteStatusChecked = false;
  async function checkRemoteStatus() {
    if (remoteStatusChecked) return;
    remoteStatusChecked = true;
    const pill = $('.vt-mode-pill');
    try {
      const res = await fetch('/api/viewer-tests', {cache: 'no-store'});
      const data = await res.json().catch(() => ({}));
      if (pill) {
        pill.textContent = data?.configured
          ? 'Cloud links active: invite URLs work across phones and browsers.'
          : 'Same-browser blind playback ready now (set CUTLINE_SUPABASE_SERVICE_ROLE_KEY + 002_viewer_tests.sql in Vercel for cross-device links).';
      }
    } catch {
      if (pill) pill.textContent = 'Same-browser blind playback ready.';
    }
  }

  $('.vt-consent').onchange = updateCreateButton;
  $('.vt-var-a').onchange = updateCreateButton;
  $('.vt-var-b').onchange = updateCreateButton;
  details.addEventListener('toggle', () => {
    if (details.open) {
      syncVersionOptions();
      checkRemoteStatus();
    }
  });

  $('.vt-create').onclick = async () => {
    if (!$('.vt-consent').checked) return;
    const versions = getVersions() || [];
    const varA = versions.find(v => v.id === $('.vt-var-a').value);
    const varB = versions.find(v => v.id === $('.vt-var-b').value);
    if (!varA || !varB || varA.id === varB.id) return;
    const title = $('.vt-title-input').value.trim() || 'Opening comparison';
    const question = $('.vt-question-input').value.trim();
    const targetInvites = Number($('.vt-target').value) || 20;

    $('.vt-create').disabled = true;
    $('.vt-status').textContent = 'Creating private test & minting single-use invite links…';

    try {
      const auth = await getAuth().catch(() => null);
      let createdRemote = false;
      if (auth) {
        const res = await fetch('/api/viewer-tests', {
          method: 'POST',
          headers: {'Content-Type': 'application/json', Authorization: auth},
          body: JSON.stringify({
            subAction: 'create',
            title,
            question,
            variantAName: varA.name,
            variantBName: varB.name,
            targetInvites,
            creatorApprovedShare: true,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (!data.uploadUrlA || !data.uploadUrlB || typeof encodeVersionClip !== 'function') {
            await fetch('/api/viewer-tests', {
              method: 'POST',
              headers: {'Content-Type': 'application/json', Authorization: auth},
              body: JSON.stringify({subAction: 'revoke', testId: data.testId}),
            }).catch(() => {});
            throw Error('Clip encoder or upload URLs are unavailable for remote viewer tests.');
          }
          $('.vt-status').textContent = 'Encoding Opening A clip privately before upload…';
          const bytesA = await encodeVersionClip(varA);
          $('.vt-status').textContent = 'Encoding Opening B clip privately before upload…';
          const bytesB = await encodeVersionClip(varB);
          if (!bytesA?.length || !bytesB?.length) {
            await fetch('/api/viewer-tests', {
              method: 'POST',
              headers: {'Content-Type': 'application/json', Authorization: auth},
              body: JSON.stringify({subAction: 'revoke', testId: data.testId}),
            }).catch(() => {});
            throw Error('Could not encode both edit versions for upload.');
          }
          $('.vt-status').textContent = 'Uploading both private clips after your approval…';
          const [upA, upB] = await Promise.all([
            fetch(data.uploadUrlA, {method: 'PUT', headers: {'Content-Type': 'video/mp4'}, body: bytesA}),
            fetch(data.uploadUrlB, {method: 'PUT', headers: {'Content-Type': 'video/mp4'}, body: bytesB}),
          ]);
          if (!upA.ok || !upB.ok) {
            await fetch('/api/viewer-tests', {
              method: 'POST',
              headers: {'Content-Type': 'application/json', Authorization: auth},
              body: JSON.stringify({subAction: 'revoke', testId: data.testId}),
            }).catch(() => {});
            throw Error('Clip upload failed before invites could be issued.');
          }
          const mintRes = await fetch('/api/viewer-tests', {
            method: 'POST',
            headers: {'Content-Type': 'application/json', Authorization: auth},
            body: JSON.stringify({subAction: 'mintInvites', testId: data.testId, count: Math.min(8, targetInvites)}),
          });
          const mintData = await mintRes.json().catch(() => ({}));
          if (!mintRes.ok) {
            throw Error(mintData.error || 'Could not issue invite links after upload.');
          }
          activeTest = {
            mode: 'remote',
            id: data.testId,
            title,
            question,
            versionAId: varA.id,
            versionBId: varB.id,
            variantAName: varA.name,
            variantBName: varB.name,
            targetInvites,
            invites: mintData.invites || [],
          };
          createdRemote = true;
        } else if (res.status !== 503) {
          const errData = await res.json().catch(() => ({}));
          throw Error(errData.error || 'Could not create remote viewer test.');
        }
      }

      if (!createdRemote) {
        // Local same-browser blind test fallback when remote Supabase viewer storage isn't provisioned yet
        const testId = crypto.randomUUID();
        const invites = [];
        const initialCount = Math.min(8, targetInvites);
        for (let i = 0; i < initialCount; i++) {
          const variant = allocateBalancedVariant(invites.map(x => x.variant));
          invites.push({token: crypto.randomUUID().replace(/-/g, ''), variant, used: false});
        }
        const store = readLocalTests();
        store[testId] = {id: testId, title, question, variantAName: varA.name, variantBName: varB.name, targetInvites, revoked: false, invites};
        writeLocalTests(store);
        const source = getSourceClip?.();
        if (source?.file) {
          await saveLocalViewerClips(testId, {
            blob: source.file,
            duration: source.duration || 0,
            variantA: {cuts: varA.snapshot?.cuts || [], speed: varA.snapshot?.speed || '1'},
            variantB: {cuts: varB.snapshot?.cuts || [], speed: varB.snapshot?.speed || '1'},
          });
        }
        activeTest = {
          mode: 'local',
          id: testId,
          title,
          question,
          versionAId: varA.id,
          versionBId: varB.id,
          variantAName: varA.name,
          variantBName: varB.name,
          targetInvites,
          invites,
        };
      }
      renderInvites();
      await refreshResults();
      updateCreateButton();
      $('.vt-status').textContent = activeTest.mode === 'remote'
        ? 'Private remote viewer test is live. Share individual invite links below.'
        : 'Local viewer test created (remote Supabase storage not configured yet — links work in this browser).';
      message?.('Private viewer test created.');
    } catch (err) {
      $('.vt-status').textContent = err?.message || 'Could not create viewer test.';
    } finally {
      updateCreateButton();
    }
  };

  $('.vt-refresh').onclick = refreshResults;
  $('.vt-revoke').onclick = async () => {
    if (!activeTest) return;
    if (!confirm('Close this test and delete/revoke its invite links?')) return;
    if (activeTest.mode === 'remote') {
      try {
        const auth = await getAuth();
        if (!auth) throw Error('Sign in again before revoking a remote viewer test.');
        const res = await fetch('/api/viewer-tests', {
          method: 'POST',
          headers: {'Content-Type': 'application/json', Authorization: auth},
          body: JSON.stringify({subAction: 'revoke', testId: activeTest.id}),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          $('.vt-status').textContent = data.error || 'Could not close test on server. Please retry deletion.';
          return;
        }
      } catch (err) {
        $('.vt-status').textContent = err?.message || 'Could not revoke remote viewer test. Please retry.';
        return;
      }
    } else {
      const store = readLocalTests();
      delete store[activeTest.id];
      writeLocalTests(store);
      await deleteLocalViewerClips(activeTest.id);
    }
    activeTest = null;
    $('.vt-invites').replaceChildren();
    $('.vt-results').replaceChildren();
    $('.vt-status').textContent = 'Viewer test closed and invite links revoked.';
    updateCreateButton();
  };

  return {
    syncVersionOptions(idA, idB, note) {
      syncVersionOptions();
      if (idA && [...$('.vt-var-a').options].some(o => o.value === idA)) $('.vt-var-a').value = idA;
      if (idB && [...$('.vt-var-b').options].some(o => o.value === idB)) $('.vt-var-b').value = idB;
      if (idA || idB) {
        details.open = true;
        checkRemoteStatus();
        updateCreateButton();
      }
      if (note) $('.vt-status').textContent = note;
      if (idA || idB) details.scrollIntoView({behavior: 'smooth', block: 'center'});
    },
  };
}
