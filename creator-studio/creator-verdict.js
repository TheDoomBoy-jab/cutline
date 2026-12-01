export function creatorVerdict({audio,frames,duration,findings,sample,audioStatus = audio?.status}) {
  if (!duration || (!audio && !frames)) return {headline:'Start with a video',detail:'Load and analyze a clip to get a plain-language review.',action:'Load a video, then select Review video.'};
  const visualReview = {
    silent:'The decoded audio track is silent',
    'low-level':'This clip has very low audio throughout',
    'no-track':'This video has no audio track',
    unverified:'The audio could not be verified'
  };
  if (Object.hasOwn(visualReview, audioStatus)) {
    const firstCut = frames?.cuts?.[0]?.at;
    return {headline:visualReview[audioStatus], detail:'Quiet-cut suggestions are off for this clip.',
      action:Number.isFinite(firstCut) ? 'Watch the first scene change at ' + firstCut.toFixed(1) + 's and check whether the opening reads clearly.' : 'Watch the opening and check whether the visuals tell the story on their own.',
      at:Number.isFinite(firstCut) ? firstCut : 0};
  }
  const opening=audio?.silent?.find(gap=>gap.start<.1&&gap.end>=.5);
  const longGap=audio?.silent?.find(gap=>gap.start>.1&&gap.end-gap.start>=1);
  const staticFinding=findings?.find(item=>item.title==='Long stretch without a detected cut');
  if(opening)return {headline:'Your opening starts quiet',detail:`The first ${opening.end.toFixed(1)} seconds have low audio energy. Listen to see whether that pause helps the hook.`,action:`Review the video at 0.0 seconds before trimming.`,at:0};
  if(longGap)return {headline:'One quiet moment deserves a look',detail:`Audio is quiet near ${longGap.start.toFixed(1)} seconds. Cutline has suggested a removable interval, but the visual may still carry the story.`,action:`Watch around ${longGap.start.toFixed(1)} seconds, then select the cut only if it helps.`,at:longGap.start};
  if(staticFinding)return {headline:'Check the pacing at one point',detail:staticFinding.detail,action:`Watch around ${staticFinding.at.toFixed(1)} seconds and decide whether the shot needs a change.`,at:staticFinding.at};
  if(!audio)return {headline:'Visual review is ready',detail:'Audio could not be measured for this file. Listen to the opening and quiet moments yourself before editing.',action:'Review the opening with sound enabled.'};
  return {headline:sample?'Sample review ready':'No major timing issue measured',detail:'The measured audio gaps and sampled scene changes did not trigger a timing concern. Watch the clip once for story and clarity.',action:'Review the opening and cover before exporting.'};
}
