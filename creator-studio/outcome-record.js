export function createOutcomeRecord({sourceId, analyzedAt, editPlan, opening, strategy, outcome = null}) {
  if (!sourceId || !analyzedAt || !editPlan || !opening) throw Error('An analyzed source and edit plan are required.');
  if (outcome !== null) {
    if (!['creator-import', 'instagram-insights'].includes(outcome.source) || !Number.isFinite(outcome.measuredAtHours) || outcome.measuredAtHours <= 0) throw Error('Outcome source and measurement time are required.');
    for (const value of Object.values(outcome.metrics ?? {})) if (!Number.isFinite(value) || value < 0) throw Error('Outcome metrics must be nonnegative numbers.');
  }
  return {schema:'cutline-outcome/v1', sourceId, analyzedAt, strategy:strategy ?? 'manual-review', editPlan, opening, outcome};
}
