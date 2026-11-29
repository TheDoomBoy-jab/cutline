import {createPolicy,commitBatchWithSnapshot,rollbackPolicy,recommend,recommendUCB,parseOutcomes} from './learning-policy.js';

export function setupLearning() {
  const section=document.createElement('section');
  section.className='panel';
  section.innerHTML='<h2>Learning ledger (RL bandit)</h2><p>Import outcomes from your own posts or pull connected Instagram Insights. Each row tracks strategy, reach, and followers. Recommendations stay in shadow/review mode with 1-click rollback.</p><label for="outcomes-file">Post outcomes CSV</label><input id="outcomes-file" type="file" accept=".csv,text/csv"><p class="small">Columns: id,strategy,reach,followers. Strategies: preserve, trim-quiet, tight-opening.</p><label for="learning-minimum">Minimum posts per strategy</label><input id="learning-minimum" type="number" min="2" max="100" value="5"><div class="edit-actions"><button class="button" id="rollback-policy" disabled>Rollback last batch</button><button class="button" id="clear-outcomes">Clear imported outcomes</button></div><div class="policy-bars" id="policy-bars"></div><div id="learning-result" role="status"></div>';
  document.querySelector('#history').append(section);
  const output=section.querySelector('#learning-result');
  const bars=section.querySelector('#policy-bars');
  const rollbackBtn=section.querySelector('#rollback-policy');
  const key='cutline-policy-v1';
  let policy;
  try {const saved=JSON.parse(localStorage.getItem(key));policy=saved?.schema==='cutline-policy/v1'&&Array.isArray(saved.outcomes)?saved:createPolicy()} catch {policy=createPolicy()}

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
    const result=recommend(policy,minimum);
    const ucb=recommendUCB(policy,Math.min(2,minimum));
    renderBars(ucb);
    rollbackBtn.disabled=!policy.previousSnapshot;
    const base=`${policy.outcomes.length} outcomes · policy v${policy.version}. ${result.ready?`Review suggestion: ${result.strategy}. ${result.reason}`:result.reason} Bandit leader (UCB1): ${ucb.leader}.`;
    output.textContent=extra?`${extra} ${base}`:base;
  };

  function ingestRecords(records, label='batch') {
    const {policy:next,degraded}=commitBatchWithSnapshot(policy,records);
    localStorage.setItem(key,JSON.stringify(next));
    policy=next;
    show(degraded?`Notice: ${label} reward was lower than prior average; rollback is available.`:`Committed ${records.length} ${label} outcome(s).`);
  }

  section.querySelector('#learning-minimum').oninput=()=>show();
  show();
  section.querySelector('#outcomes-file').onchange=async event=>{
    const file=event.target.files[0];if(!file)return;
    try{
      if(file.size>1024*1024)throw Error('CSV exceeds 1 MB');
      ingestRecords(parseOutcomes(await file.text()), 'CSV');
    }catch(error){output.textContent=`Import stopped: ${error.message}. Existing outcomes were kept.`}
  };
  rollbackBtn.onclick=()=>{
    try{policy=rollbackPolicy(policy);localStorage.setItem(key,JSON.stringify(policy));show('Rolled back to previous snapshot.')}
    catch(error){output.textContent=error.message}
  };
  section.querySelector('#clear-outcomes').onclick=()=>{
    if(!confirm('Clear all locally imported learning outcomes?'))return;
    localStorage.removeItem(key);policy=createPolicy();show();
  };
  document.addEventListener('cutline-import-outcomes',event=>{
    const records=event.detail?.records;
    if(!Array.isArray(records)||!records.length)return;
    try{ingestRecords(records,'Instagram Insights')}
    catch(error){output.textContent=`Insights import stopped: ${error.message}`}
  });
}
