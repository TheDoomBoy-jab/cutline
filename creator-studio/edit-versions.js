import {saveEditDraft, loadEditDraft} from './edit-drafts.js';
import {setupViewerTestsUI} from './viewer-tests-ui.js';
import {normalizePlatformOutcome, parseVersionResultsCsv, matchPublishedReelToExport, compareMatchedAgeVersions} from './published-links.js';
import {loadCreatorPresets, saveCreatorPreset, deleteCreatorPreset} from './reach-study.js';

export function validateOutcome({reach, plays, saves, shares, hours}) {
  const values = {reach, plays, saves, shares, hours};
  for (const [key, value] of Object.entries(values)) {
    if (!Number.isFinite(value) || value < 0 || (key !== 'hours' && !Number.isInteger(value))) throw Error('Enter whole, nonnegative counts and a valid measurement age.');
  }
  if (hours <= 0) throw Error('Measurement age must be greater than zero.');
  return {...values, source: 'creator-reported', recordedAt: new Date().toISOString()};
}

export function describeOutcome(outcome) {
  if (!outcome) return 'No real-world results recorded yet.';
  const reachText = outcome.reach === null || outcome.reach === undefined ? 'missing reach' : `${outcome.reach} accounts reached`;
  const playsText = outcome.plays === null || outcome.plays === undefined ? 'missing plays' : `${outcome.plays} plays`;
  const hasRates = Number.isFinite(outcome.reach) && outcome.reach > 0 && Number.isFinite(outcome.saves) && Number.isFinite(outcome.shares);
  const rate = hasRates ? `${((outcome.saves + outcome.shares) / outcome.reach * 100).toFixed(1)} saves + shares per 100 accounts reached` : 'Engagement rate unavailable';
  return `${reachText} · ${playsText} after ${outcome.hours} hours (${outcome.source || 'recorded'}). ${rate}. Platform differences and audience context can affect results; this does not prove the edit caused the result.`;
}

export function snapshotSignature(snapshot) {
  const file = snapshot.musicFile;
  return JSON.stringify({...snapshot, musicFile: file ? {name:file.name,size:file.size,lastModified:file.lastModified,type:file.type} : null});
}

export function setupEditVersions(host, {getKey, capture, apply, ready, message, getAuth = async () => null, applyPreset = null, getSourceClip = null, encodeVersionClip = null}) {
  host.innerHTML = `<details class="studio-disclosure"><summary>💾 Saved versions and post results</summary>
    <p>Keep different edits of this video on this device. Saving a version includes its captions, framing and music. Reopen the original video to use them later.</p>
    <label>Version name <input class="version-name" maxlength="80" placeholder="Opening with the question"></label>
    <button class="button version-save" type="button">Save this version</button>
    <label>Saved versions <select class="version-list"><option value="">Choose a version</option></select></label>
    <div class="edit-actions"><button class="button version-load" type="button">Use this version</button><button class="button version-delete" type="button">Delete version</button></div>
    <p class="version-result" role="status"></p>
    <p class="version-comparison small muted" role="status"></p>
    <details><summary>Record published results</summary><p>Enter or import the actual results for the selected version. Compare at the same age after posting; topic and audience differences can affect results.</p>
    <label>Hours since posting <input class="result-hours" type="number" min="0.1" step="0.1" value="24"></label>
    <label>Accounts reached <input class="result-reach" type="number" min="0" step="1"></label>
    <label>Plays <input class="result-plays" type="number" min="0" step="1"></label>
    <label>Saves <input class="result-saves" type="number" step="1"></label>
    <label>Shares <input class="result-shares" type="number" min="0" step="1"></label>
    <button class="button result-save" type="button">Save results</button>
    <label class="small">Or import Insights CSV (hours,reach,plays,saves,shares) <input class="result-csv" type="file" accept=".csv,text/csv"></label>
    <button class="button result-export" type="button">Download experiment history</button></details>
    <details><summary>Reusable presets (This device only)</summary>
      <p class="small">Save your pacing, framing, and caption style to reuse on future clips. Cutline never trains on your private edits.</p>
      <div class="edit-actions"><input class="preset-name" maxlength="60" placeholder="Fast hook + speaker glide"><button class="button preset-save" type="button">Save preset</button></div>
      <div class="edit-actions"><select class="preset-select"><option value="">Choose preset…</option></select><button class="button preset-apply" type="button">Apply preset</button><button class="button preset-delete" type="button">Delete</button></div>
    </details></details>`;
  const $ = s => host.querySelector(s);
  let versions = [], sourceKey = null, busy = false;
  const selected = () => versions.find(v => v.id === $('.version-list').value);
  const viewerTestsUI = setupViewerTestsUI(host.querySelector('details'), {
    getVersions: () => versions,
    applyVersion: id => {
      const v = versions.find(item => item.id === id);
      if (!v) return message('Save or select that version on this clip first.');
      apply(structuredClone(v.snapshot));
      message(`Applied ${v.name}. Undo returns to your previous edit.`);
    },
    getAuth,
    getSourceClip,
    encodeVersionClip,
    message,
  });

  function renderPresets(selectedId = '') {
    const sel = $('.preset-select');
    if (!sel) return;
    const presets = loadCreatorPresets();
    sel.replaceChildren(new Option('Choose preset…', ''));
    for (const p of presets) sel.add(new Option(`${p.name} (${p.speed}×)`, p.id));
    if (selectedId && presets.some(p => p.id === selectedId)) sel.value = selectedId;
  }
  renderPresets();

  function render(id = '') {
    const select = $('.version-list');
    select.replaceChildren(new Option('Choose a version', ''));
    for (const version of versions) select.add(new Option(version.name, version.id));
    select.value = id;
    showResult();
    const cmp = compareMatchedAgeVersions(versions);
    if ($('.version-comparison')) $('.version-comparison').textContent = cmp.summary;
    viewerTestsUI.syncVersionOptions();
  }
  function showResult() {
    const version = selected();
    $('.version-result').textContent = version ? describeOutcome(version.outcomes?.at(-1)) : 'Select a saved version to review or record its results.';
    for (const name of ['reach', 'plays', 'saves', 'shares']) $(`.result-${name}`).value = '';
  }
  async function refresh() {
    const key = ready() ? getKey() : null;
    sourceKey = key; versions = []; render();
    if (!key) return;
    try {
      const record = await loadEditDraft(`versions:${key}`);
      if (sourceKey !== key || getKey() !== key) return;
      versions = record?.snapshot?.versions || []; render();
    } catch { message('Saved versions are unavailable. Check browser storage permissions.'); }
  }
  async function action(work) {
    if (!ready() || busy) return;
    if (sourceKey !== getKey()) { await refresh(); return; }
    busy = true;
    const key = sourceKey;
    try { await work(key); }
    catch (error) { message(error.message || 'Could not save this version.'); }
    finally { busy = false; }
  }
  async function persist(next, key, id) {
    await saveEditDraft(`versions:${key}`, {versions: next});
    if (sourceKey !== key || getKey() !== key) return;
    versions = next; render(id); message('Saved on this device.');
  }
  $('.version-save').onclick = () => action(async key => {
    const name = $('.version-name').value.trim();
    if (!name) throw Error('Give this version a name first.');
    if (versions.length >= 12) throw Error('Delete an old version before saving another (12 per video).');
    const version = {id: crypto.randomUUID(), name, createdAt: new Date().toISOString(), snapshot: structuredClone(capture()), outcomes: []};
    await persist([...versions, version], key, version.id);
  });
  $('.version-load').onclick = () => action(() => {
    const version = selected();
    if (!version) throw Error('Choose a saved version first.');
    apply(structuredClone(version.snapshot)); message(`Using ${version.name}. Undo returns to your previous edit.`);
  });
  $('.version-delete').onclick = () => action(async key => {
    const version = selected();
    if (!version) throw Error('Choose a saved version first.');
    if (!confirm(`Delete “${version.name}” and its recorded results from this device?`)) return;
    await persist(versions.filter(v => v.id !== version.id), key, '');
  });
  $('.version-list').onchange = showResult;
  $('.result-save').onclick = () => action(async key => {
    const version = selected();
    if (!version) throw Error('Choose the version you published first.');
    const values = {};
    for (const name of ['reach', 'plays', 'saves', 'shares', 'hours']) {
      const input = $(`.result-${name}`);
      if (input.value === '') throw Error('Fill in every result; use 0 only for a measured zero.');
      values[name] = input.valueAsNumber;
    }
    const outcome = validateOutcome(values);
    await persist(versions.map(v => v.id === version.id ? {...v, outcomes: [...v.outcomes, outcome]} : v), key, version.id);
  });
  $('.result-csv')?.addEventListener('change', event => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    action(async key => {
      const version = selected();
      if (!version) throw Error('Choose the version to attach CSV results to first.');
      const imported = parseVersionResultsCsv(await file.text());
      await persist(versions.map(v => v.id === version.id ? {...v, outcomes: [...(v.outcomes || []), ...imported]} : v), key, version.id);
      message(`Imported ${imported.length} result row(s) onto ${version.name}.`);
    });
  });
  $('.preset-save')?.addEventListener('click', () => {
    try {
      const snap = capture();
      const saved = saveCreatorPreset({
        name: $('.preset-name')?.value || 'Custom Reel preset',
        speed: snap.speed,
        captionColor: snap.captionColor,
        burn: snap.burn,
        evidenceNote: selected()?.outcomes?.at(-1) ? describeOutcome(selected().outcomes.at(-1)) : '',
      });
      renderPresets(saved.id);
      message(`Saved local preset “${saved.name}”.`);
    } catch (err) { message(err.message); }
  });
  $('.preset-apply')?.addEventListener('click', () => {
    const preset = loadCreatorPresets().find(p => p.id === $('.preset-select')?.value);
    if (!preset) return message('Choose a saved preset first.');
    applyPreset?.(preset);
  });
  $('.preset-delete')?.addEventListener('click', () => {
    const id = $('.preset-select')?.value;
    if (!id) return;
    deleteCreatorPreset(id);
    renderPresets();
    message('Deleted preset from this device.');
  });
  document.addEventListener('cutline-reels-updated', ({detail}) => {
    if (!ready() || !versions.length || !Array.isArray(detail?.reels)) return;
    for (const reel of detail.reels) {
      if (!reel?.uploadedByCutline || !reel?.mediaId) continue;
      for (const v of versions) {
        if (!v.exports?.length) continue;
        const alreadyLinked = v.outcomes?.some(o => o.mediaId === reel.mediaId);
        const match = matchPublishedReelToExport(v.exports, {outputHash: reel.outputHash, mediaId: reel.mediaId, caption: reel.caption});
        if (match && !alreadyLinked) {
          const outcome = normalizePlatformOutcome({
            mediaId: reel.mediaId,
            permalink: reel.permalink,
            publishedDate: reel.publishedDate,
            metrics: reel.metrics || {},
            source: 'instagram-insights',
          });
          action(async key => {
            await persist(versions.map(item => item.id === v.id ? {...item, outcomes: [...(item.outcomes || []), outcome]} : item), key, v.id);
          });
          break;
        }
      }
    }
  });
  $('.result-export').onclick = () => action(() => {
    const data = {schema: 'cutline-experiments/v1', sourceKey, versions: versions.map(({snapshot, ...v}) => ({...v, editPlan: {...snapshot, musicFile: undefined}, musicFilename: snapshot.musicFile?.name || null}))};
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type:'application/json'}));
    const link = document.createElement('a'); link.href = url; link.download = 'cutline-experiment-history.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  return {
    refresh,
    matchSnapshot(snapshot) {
      const version = selected();
      return version && snapshotSignature(version.snapshot) === snapshotSignature(snapshot) ? version.id : null;
    },
    async saveOpeningPair({nameA, snapshotA, nameB, snapshotB, diffSummary = ''}) {
      if (!ready()) throw Error('Load and analyze your own video before branching an A/B viewer test.');
      let opened = false;
      await action(async key => {
        const filtered = versions.filter(v => v.name !== nameA && v.name !== nameB);
        if (filtered.length > 10) throw Error('Delete old versions before branching a new A/B pair (12 max per clip).');
        const vA = {id: crypto.randomUUID(), name: nameA, createdAt: new Date().toISOString(), snapshot: structuredClone(snapshotA), outcomes: []};
        const vB = {id: crypto.randomUUID(), name: nameB, createdAt: new Date().toISOString(), snapshot: structuredClone(snapshotB), outcomes: []};
        await persist([...filtered, vA, vB], key, vB.id);
        const outer = host.querySelector('details');
        if (outer) outer.open = true;
        viewerTestsUI.syncVersionOptions(
          vA.id,
          vB.id,
          `Branched A/B pair (${diffSummary || 'same body cuts, speed, music, and captions'}). Review and check consent below to create invite links.`,
        );
        opened = true;
      });
      return opened;
    },
    async recordExport(id, outputHash, key) {
      if (!id || sourceKey !== key || !ready() || getKey() !== key) return;
      await action(async currentKey => {
        const version = versions.find(v => v.id === id);
        if (!version) return;
        const exports = [...(version.exports || []), {outputHash, exportedAt: new Date().toISOString()}];
        await persist(versions.map(v => v.id === id ? {...v, exports} : v), currentKey, id);
      });
    },
  };
}
