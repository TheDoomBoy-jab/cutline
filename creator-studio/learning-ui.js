import {createPolicy,commitBatchWithSnapshot,rollbackPolicy,recommend,recommendUCB,parseOutcomes,newInstagramOutcomes,addOutcomes} from './learning-policy.js';

export function setupLearning() {
  const section=document.createElement('section');
  section.className='panel';
  section.innerHTML='<h2>Learning ledger (RL bandit)</h2><p>Import outcomes from your own posts or pull connected Instagram Insights. Each row tracks strategy, reach, and followers. Scheduled Instagram measurements and manual CSV outcomes are compared separately.</p><label for="outcomes-file">Post outcomes CSV</label><input id="outcomes-file" type="file" accept=".csv,text/csv"><p class="small">Columns: id,strategy,reach,followers. Strategies: preserve, trim-quiet, tight-opening.</p><label for="learning-source">Outcome source</label><select id="learning-source"><option value="csv">Manual CSV</option></select><label for="learning-minimum">Minimum posts per strategy</label><input id="learning-minimum" type="number" min="2" max="100" value="5"><div class="edit-actions"><button class="button" id="rollback-policy" disabled>Rollback last batch</button><button class="button" id="clear-outcomes">Clear imported outcomes</button></div><div class="policy-bars" id="policy-bars"></div><div id="learning-result" role="status"></div>';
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
}
