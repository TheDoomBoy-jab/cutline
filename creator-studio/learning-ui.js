import {createPolicy,commitBatchWithSnapshot,rollbackPolicy,recommend,recommendUCB,parseOutcomes,newInstagramOutcomes,addOutcomes} from './learning-policy.js';
import {loadReachStudy, freezeReachStudyPlan, resetReachStudy, addReachStudyOutcome, evaluateReachStudy} from './reach-study.js';

export function setupLearning() {
  const section=document.createElement('section');
  section.className='panel';
  section.innerHTML='<h2>Edit strategy tracker</h2><p>Compare how different edit styles perform across your own posts (Manual CSV or connected Instagram Insights).</p><label for="outcomes-file">Post outcomes CSV</label><input id="outcomes-file" type="file" accept=".csv,text/csv"><p class="small">Columns: id,strategy,reach,followers. Strategies: preserve, trim-quiet, tight-opening.</p><label for="learning-source">Outcome source</label><select id="learning-source"><option value="csv">Manual CSV</option></select><label for="learning-minimum">Minimum posts per strategy</label><input id="learning-minimum" type="number" min="2" max="100" value="5"><div class="edit-actions"><button class="button" id="rollback-policy" disabled>Rollback last batch</button><button class="button" id="clear-outcomes">Clear imported outcomes</button></div><div class="policy-bars" id="policy-bars"></div><div id="learning-result" role="status"></div>';
  document.querySelector('#history').append(section);
  const output=section.querySelector('#learning-result');
  const bars=section.querySelector('#policy-bars');
  const rollbackBtn=section.querySelector('#rollback-policy');
  const key='cutline-policy-v2';
  let policy;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    const legacy = JSON.parse(localStorage.getItem('cutline-policy-v1'));
    const manual = legacy?.outcomes?.filter(outcome => !outcome.id.startsWith('ig:')) ?? [];
    policy = saved?.schema === 'cutline-policy/v1' && Array.isArray(saved.outcomes)
      ? saved : addOutcomes(createPolicy(), manual);
  } catch {
    policy = createPolicy();
  }
  const source = section.querySelector('#learning-source');
  function showSources(preferred = source.value) {
    const accounts = new Map(policy.outcomes.filter(outcome => outcome.source === 'instagram-insights' && outcome.accountId)
      .map(outcome => [outcome.accountId, outcome.accountName]));
    while (source.options.length > 1) source.remove(1);
    for (const [id, name] of accounts) {
      const option = document.createElement('option');
      option.value = 'instagram:' + id;
      option.textContent = (name ? '@' + name : 'Instagram account') + ' (24–26 hours)';
      source.append(option);
    }
    source.value = [...source.options].some(option => option.value === preferred) ? preferred : 'csv';
  }
  const firstAccount = policy.outcomes.find(outcome => outcome.accountId)?.accountId;
  showSources(firstAccount ? 'instagram:' + firstAccount : 'csv');

  function renderBars(ucb) {
    bars.replaceChildren();
    const maxUcb=Math.max(1,...ucb.arms.map(a=>a.ucb));
    for(const arm of ucb.arms) {
      const row=document.createElement('div');row.className='policy-row';
      const name=document.createElement('strong');name.textContent=`${arm.name} (${arm.count})`;
      const track=document.createElement('div');track.className='policy-track';
      const fill=document.createElement('div');fill.className='policy-fill';fill.style.width=`${Math.min(100,Math.round((arm.ucb/maxUcb)*100))}%`;
      track.append(fill);
      const stat=document.createElement('span');stat.textContent=`${arm.mean.toFixed(2)}x · ${arm.mode}`;
      row.append(name,track,stat);bars.append(row);
    }
  }

  const show=(extra='')=>{
    const minimum=Number(section.querySelector('#learning-minimum').value);
    if(!Number.isInteger(minimum)||minimum<2||minimum>100){output.textContent='Enter a minimum between 2 and 100 posts per strategy.';return}
    const cohort = policy.outcomes.filter(outcome =>
      (outcome.source === 'instagram-insights' ? 'instagram:' + outcome.accountId : 'csv') === source.value);
    const comparison = addOutcomes(createPolicy(), cohort);
    const result = recommend(comparison, minimum);
    const ucb = recommendUCB(comparison, minimum);
    renderBars(ucb);
    rollbackBtn.disabled=!policy.previousSnapshot;
    const base=`${cohort.length} outcomes in this source. ${result.ready?`Review suggestion: ${result.strategy}. ${result.reason}`:result.reason}${ucb.ready ? " Bandit suggestion: " + ucb.leader + "." : ""}`;
    output.textContent=extra?`${extra} ${base}`:base;
  };

  function ingestRecords(records, label='batch') {
    const {policy:next,degraded}=commitBatchWithSnapshot(policy,records);
    localStorage.setItem(key,JSON.stringify(next));
    policy=next;
    showSources(label === 'Instagram Insights' && records[0]?.accountId ? 'instagram:' + records[0].accountId : 'csv');
    show(degraded?`Notice: ${label} reward was lower than prior average; rollback is available.`:`Committed ${records.length} ${label} outcome(s).`);
  }

  source.onchange = () => show();
  section.querySelector('#learning-minimum').oninput=()=>show();
  show();
  section.querySelector('#outcomes-file').onchange=async event=>{
    const file=event.target.files[0];if(!file)return;
    try{
      if(file.size>1024*1024)throw Error('CSV exceeds 1 MB');
      source.value = 'csv';
      ingestRecords(parseOutcomes(await file.text()), 'CSV');
    }catch(error){output.textContent=`Import stopped: ${error.message}. Existing outcomes were kept.`}
  };
  rollbackBtn.onclick=()=>{
    try {
      const previous = rollbackPolicy(policy);
      const retained = new Set(previous.outcomes.map(outcome => outcome.id));
      previous.ignoredInstagramIds = [...new Set([...(policy.ignoredInstagramIds ?? []),
        ...policy.outcomes.filter(outcome => outcome.source === 'instagram-insights' && !retained.has(outcome.id)).map(outcome => outcome.id)])];
      localStorage.setItem(key, JSON.stringify(previous));
      policy = previous;
      showSources();
      show('Rolled back to previous snapshot.');
    }
    catch(error){output.textContent=error.message}
  };
  section.querySelector('#clear-outcomes').onclick=()=>{
    if(!confirm('Clear all locally imported learning outcomes?'))return;
    const cleared = {...createPolicy(), ignoredInstagramIds: [...new Set([...(policy.ignoredInstagramIds ?? []),
      ...policy.outcomes.filter(outcome => outcome.source === 'instagram-insights').map(outcome => outcome.id)])]};
    localStorage.setItem(key, JSON.stringify(cleared));
    policy = cleared;
    showSources();
    show();
  };
  document.addEventListener('cutline-import-outcomes',event=>{
    const {records, finish} = event.detail ?? {};
    if (!Array.isArray(records) || typeof finish !== 'function') return;
    try {
      const skippedIds = new Set(policy.ignoredInstagramIds ?? []);
      const fresh = newInstagramOutcomes(policy, records).filter(record => !skippedIds.has(record.id));
      if (fresh.length) ingestRecords(fresh, 'Instagram Insights');
      finish({added: fresh.length, skipped: records.length - fresh.length});
    } catch (error) {
      finish({error: error.message});
    }
  });

  const studySection = document.createElement('section');
  studySection.className = 'panel';
  studySection.innerHTML = `<h2>Reach study &amp; empirical calibration</h2>
    <p>Validate whether Cutline improves 7-day non-follower reach before relying on reach probabilities. Outcomes require real elapsed posting time; Cutline never fabricates lift from small samples.</p>
    <div class="study-progress-wrap">
      <div class="study-progress-head"><strong class="small" id="rs-progress-label">0 / 12 real posts logged</strong><span class="small muted">Calibration gate: 6+ Cutline · 4+ Usual</span></div>
      <div class="study-progress-track"><div class="study-progress-fill" id="rs-progress-fill" style="width:0%"></div></div>
    </div>
    <div class="edit-actions">
      <label class="small">Usual 7-day baseline reach <input id="rs-baseline" type="number" min="1" step="1" placeholder="500"></label>
      <label class="small">Target lift (%) <input id="rs-lift" type="number" min="5" max="200" step="1" value="25"></label>
      <button class="button" id="rs-seed-connected" type="button" hidden>Seed from connected Reels</button>
    </div>
    <label class="small"><input id="rs-consent" type="checkbox"> I consent to freeze this evaluation plan for my own posts (private to this browser)</label>
    <div class="edit-actions">
      <button class="button" id="rs-freeze" type="button">Freeze evaluation plan</button>
      <button class="button" id="rs-reset" type="button">Reset study</button>
      <button class="button" id="rs-sync-connected" type="button" hidden>Sync connected Reels (exploratory)</button>
    </div>
    <hr>
    <div class="edit-actions">
      <label class="small">Workflow arm <select id="rs-arm"><option value="cutline">Cutline</option><option value="usual">Usual workflow</option></select></label>
      <label class="small">Measured 7-day reach <input id="rs-reach" type="number" min="0" step="1"></label>
      <button class="button primary" id="rs-log" type="button">Log 7-day outcome</button>
    </div>
    <p id="rs-status" class="small muted" role="status"></p>`;
  document.querySelector('#history').append(studySection);

  let latestConnectedReels = [];
  document.addEventListener('cutline-reels-updated', ({detail}) => {
    if (Array.isArray(detail?.reels)) {
      latestConnectedReels = detail.reels.filter(r => Number.isFinite(r?.metrics?.media_reach) && r.metrics.media_reach > 0);
      const seedBtn = studySection.querySelector('#rs-seed-connected');
      const syncBtn = studySection.querySelector('#rs-sync-connected');
      if (seedBtn) {
        seedBtn.hidden = latestConnectedReels.length === 0;
        if (latestConnectedReels.length) {
          const avg = Math.round(latestConnectedReels.reduce((s, r) => s + r.metrics.media_reach, 0) / latestConnectedReels.length);
          seedBtn.textContent = `Use real Reel avg (${avg.toLocaleString()})`;
          seedBtn.dataset.avg = String(avg);
        }
      }
      if (syncBtn) syncBtn.hidden = latestConnectedReels.length === 0;
    }
  });

  function renderStudy(extra = '') {
    const {plan, records} = loadReachStudy();
    const evalResult = evaluateReachStudy(plan, records);
    const baselineInput = studySection.querySelector('#rs-baseline');
    const liftInput = studySection.querySelector('#rs-lift');
    const consentInput = studySection.querySelector('#rs-consent');
    const fill = studySection.querySelector('#rs-progress-fill');
    const progLabel = studySection.querySelector('#rs-progress-label');
    if (plan) {
      if (baselineInput) baselineInput.value = String(plan.baseline7dReach);
      if (liftInput) liftInput.value = String(plan.targetLiftPct);
      if (consentInput) consentInput.checked = Boolean(plan.consented);
    }
    const total = evalResult.totalPosts ?? 0;
    const cutCount = evalResult.cutlinePosts ?? 0;
    const usualCount = evalResult.usualPosts ?? 0;
    const expCount = evalResult.exploratoryPosts ?? 0;
    if (progLabel) progLabel.textContent = `${total} / 12 calibrated 7d non-follower posts (${cutCount} Cutline · ${usualCount} Usual${expCount ? ` · ${expCount} exploratory` : ''})`;
    if (fill) fill.style.width = `${Math.min(100, Math.round((total / 12) * 100))}%`;
    const statusEl = studySection.querySelector('#rs-status');
    if (statusEl) statusEl.textContent = extra ? `${extra} ${evalResult.message}` : evalResult.message;
  }
  renderStudy();

  studySection.querySelector('#rs-seed-connected').onclick = () => {
    const avg = Number(studySection.querySelector('#rs-seed-connected')?.dataset?.avg);
    if (Number.isFinite(avg) && avg > 0) {
      studySection.querySelector('#rs-baseline').value = String(avg);
      renderStudy(`Pre-filled real connected-Reel average reach (${avg.toLocaleString()}).`);
    }
  };

  studySection.querySelector('#rs-reset').onclick = () => {
    if (!confirm('Clear the current evaluation plan and logged outcomes to start a fresh study?')) return;
    resetReachStudy();
    renderStudy('Started a fresh study.');
  };

  studySection.querySelector('#rs-sync-connected').onclick = () => {
    try {
      const {plan} = loadReachStudy();
      if (!plan?.consented) throw Error('Check consent and freeze your baseline evaluation plan first.');
      let added = 0;
      let tooYoung = 0;
      for (const reel of latestConnectedReels) {
        const pubMs = reel.publishedDate ? Date.parse(reel.publishedDate) : NaN;
        const ageHours = Number.isFinite(pubMs) ? (Date.now() - pubMs) / 3_600_000 : 0;
        if (!Number.isFinite(ageHours) || ageHours < 168) {
          tooYoung++;
          continue;
        }
        const before = loadReachStudy().records.length;
        addReachStudyOutcome({
          arm: reel.uploadedByCutline ? 'cutline' : 'usual',
          reach7d: Math.round(reel.metrics.media_reach),
          windowHours: Math.round(ageHours),
          metricType: 'total-reach',
          observational: true,
          topic: String(reel.caption || '').slice(0, 60),
          mediaId: String(reel.mediaId || ''),
        });
        if (loadReachStudy().records.length > before) added++;
      }
      const youngNote = tooYoung ? ` (${tooYoung} under 7 days skipped).` : '.';
      renderStudy(added ? `Synced ${added} >=7d Reel(s) as exploratory total-reach context${youngNote}` : `No new >=7d Reels ready to sync${youngNote}`);
    } catch (err) { renderStudy(err.message); }
  };

  studySection.querySelector('#rs-freeze').onclick = () => {
    try {
      freezeReachStudyPlan({
        baseline7dReach: studySection.querySelector('#rs-baseline').valueAsNumber,
        targetLiftPct: studySection.querySelector('#rs-lift').valueAsNumber,
        consented: studySection.querySelector('#rs-consent').checked,
      });
      renderStudy('Evaluation plan frozen.');
    } catch (err) { renderStudy(err.message); }
  };

  studySection.querySelector('#rs-log').onclick = () => {
    try {
      addReachStudyOutcome({
        arm: studySection.querySelector('#rs-arm').value,
        reach7d: studySection.querySelector('#rs-reach').valueAsNumber,
      });
      studySection.querySelector('#rs-reach').value = '';
      renderStudy('Recorded real 7-day outcome.');
    } catch (err) { renderStudy(err.message); }
  };
}
