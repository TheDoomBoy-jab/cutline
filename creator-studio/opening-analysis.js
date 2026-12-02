export function assessOpening({audio, frames, duration}) {
  if (!Number.isFinite(duration) || duration <= 0 || (!audio && !frames)) return null;
  const horizon = Math.min(3, duration);
  const openingSilence = audio?.silent?.find(gap => gap.start < .1)?.end ?? 0;
  const firstPeak = audio?.peaks?.find(at => at <= horizon) ?? null;
  const firstCut = frames?.cuts?.find(cut => cut.at <= horizon)?.at ?? null;
  const motion = frames?.motion?.filter(point => point.at <= horizon) ?? [];
  const averageMotion = motion.length ? motion.reduce((sum, point) => sum + point.difference, 0) / motion.length : null;
  const signals = [
    {label:'Opening quiet', value:`${Math.min(openingSilence,horizon).toFixed(2)}s`, observation: openingSilence >= .5 ? 'Review the opening audio gap.' : 'No long opening audio gap detected.'},
    {label:'First audio peak', value:firstPeak === null ? 'None detected' : `${firstPeak.toFixed(2)}s`, observation:'An audio peak can be music, a sound effect, or speech.'},
    {label:'First scene change', value:firstCut === null ? 'None detected' : `${firstCut.toFixed(2)}s`, observation:'Camera motion may be present without a scene change.'},
    {label:'Average visual change', value:averageMotion === null ? 'Unavailable' : averageMotion.toFixed(1), observation:'Mean pixel difference across sampled frames in the opening.'},
  ];
  if (!audio || (audio.status && audio.status !== 'audible')) signals.splice(0, 2);
  const concerns = [openingSilence >= .5, firstCut === null && averageMotion !== null && averageMotion < 5].filter(Boolean).length;
  return {initialSilenceSeconds:audio?.status === "audible" ? Math.min(openingSilence,horizon) : null, averageMotion, windowSeconds:horizon, assessment:concerns === 0 ? 'No measured opening concerns' : concerns === 1 ? 'One opening concern to review' : 'Several opening concerns to review', signals, predictionAvailable:false};
}
