export const STRATEGIES = ['preserve', 'trim-quiet', 'tight-opening'];

export function createPolicy() {
  return {schema:'cutline-policy/v1', version:1, outcomes:[], strategies:Object.fromEntries(STRATEGIES.map(name=>[name,{count:0,rewardSum:0}])), previousSnapshot:null};
}

export function addOutcome(policy, record) {
  return addOutcomes(policy,[record]);
}

export function addOutcomes(policy, records) {
  const next=structuredClone(policy);
  const ids=new Set(next.outcomes.map(item=>item.id));
  for(const record of records) {
  if (!STRATEGIES.includes(record.strategy)) throw Error('Unknown editing strategy');
  if (!record.id || ids.has(record.id)) throw Error('Outcome needs a unique post ID');
  if (!Number.isFinite(record.reach) || record.reach<0 || !Number.isFinite(record.followers) || record.followers<=0) throw Error('Reach and follower count must be valid');
  const reward=Math.min(3,record.reach/record.followers);
  next.version++;
  next.outcomes.push({...record,reward});
  ids.add(record.id);
  next.strategies[record.strategy].count++;
  next.strategies[record.strategy].rewardSum+=reward;
  }
  return next;
}

export function newInstagramOutcomes(policy, records) {
  const known = new Set(policy.outcomes.map(outcome => outcome.id));
  return records.filter(record => {
    if (record.source !== 'instagram-insights' || !record.accountId || !record.eligible ||
        !Number.isFinite(record.measuredAtHours) || record.measuredAtHours < 24 ||
        record.measuredAtHours > 26 || known.has(record.id)) return false;
    known.add(record.id);
    return true;
  });
}

export function commitBatchWithSnapshot(policy, records) {
  const snapshot = {
    version: policy.version,
    outcomes: structuredClone(policy.outcomes),
    strategies: structuredClone(policy.strategies),
  };
  const updated = addOutcomes(policy, records);
  updated.previousSnapshot = snapshot;
  const batchAdded = updated.outcomes.slice(policy.outcomes.length);
  const cohort = outcome => outcome.source === 'instagram-insights' ? 'instagram:' + outcome.accountId : 'csv';
  const comparable = new Set(batchAdded.map(cohort));
  const previous = comparable.size === 1 ? policy.outcomes.filter(outcome => comparable.has(cohort(outcome))) : [];
  const prevMean = previous.length ? previous.reduce((sum, outcome) => sum + outcome.reward, 0) / previous.length : null;
  const batchMean = batchAdded.length ? batchAdded.reduce((sum, outcome) => sum + outcome.reward, 0) / batchAdded.length : null;
  const degraded = prevMean !== null && batchMean !== null && batchMean < prevMean * 0.9;
  return {policy: updated, batchMean, prevMean, degraded};
}

export function rollbackPolicy(policy) {
  if (!policy?.previousSnapshot) throw Error('No previous policy snapshot available to roll back.');
  return {
    schema: 'cutline-policy/v1',
    version: policy.version + 1,
    outcomes: structuredClone(policy.previousSnapshot.outcomes),
    strategies: structuredClone(policy.previousSnapshot.strategies),
    previousSnapshot: null,
  };
}

export function recommendUCB(policy, minimumPerStrategy = 2) {
  const total = Object.values(policy.strategies).reduce((sum, s) => sum + s.count, 0);
  const counts = Object.values(policy.strategies).map(s => s.count);
  const ready = Math.min(...counts) >= minimumPerStrategy && total > 0;
  const scored = STRATEGIES.map(name => {
    const stat = policy.strategies[name];
    const mean = stat.count ? stat.rewardSum / stat.count : 0;
    const bonus = stat.count ? Math.sqrt((2 * Math.log(Math.max(2, total))) / stat.count) : 3;
    return {name, count: stat.count, mean: Number(mean.toFixed(3)), ucb: Number((mean + bonus).toFixed(3)), mode: stat.count < minimumPerStrategy ? 'explore' : 'exploit'};
  }).sort((a, b) => (a.count === 0) !== (b.count === 0) ? (a.count === 0 ? -1 : 1) : b.ucb - a.ucb);
  return {
    ready,
    leader: scored[0].name,
    arms: scored,
    reason: ready ? 'UCB1 bandit balances observed reward with exploration bonus. Advisory only.' : `Exploring: need at least ${minimumPerStrategy} posts per strategy for stable comparison.`,
  };
}

export function recommend(policy, minimumPerStrategy=5) {
  const counts=Object.values(policy.strategies).map(item=>item.count);
  if (Math.min(...counts)<minimumPerStrategy) return {ready:false,reason:`Need ${minimumPerStrategy} measured posts per strategy before comparing them.`,counts:policy.strategies};
  const scored=STRATEGIES.map(name=>({name,mean:policy.strategies[name].rewardSum/policy.strategies[name].count}));
  scored.sort((a,b)=>b.mean-a.mean);
  return {ready:true,strategy:scored[0].name,averages:scored,reason:'Historical relative reach comparison. This is observational evidence, not a causal experiment.'};
}

export function parseOutcomes(text) {
  const lines=text.trim().split(/\r?\n/);
  if (lines[0]?.trim()!=='id,strategy,reach,followers') throw Error('CSV header must be id,strategy,reach,followers');
  return lines.slice(1).filter(Boolean).map((line,index)=>{
    const cells=line.split(',');
    if(cells.length!==4)throw Error(`Row ${index+2} must have four fields`);
    if(!cells[2].trim()||!cells[3].trim())throw Error(`Row ${index+2} needs reach and followers`);
    return {id:cells[0].trim(),strategy:cells[1].trim(),reach:Number(cells[2]),followers:Number(cells[3])};
  });
}
