import {parseHistory,assessHistory} from './history-model.js';

export function setupHistory(state,$){
  let posts=[];
  const result=$('#history-result'),status=$('#history-status'),compare=$('#compare-history');
  $('#history-file').addEventListener('change',async event=>{
    const file=event.target.files[0];if(!file)return;
    try{if(file.size>5*1024*1024)throw Error('CSV exceeds the 5 MB local import limit');posts=parseHistory(await file.text());status.textContent=`Imported ${posts.length} posts locally. Nothing was uploaded.`;compare.disabled=false;result.textContent='Ready to compare after analyzing your video.'}
    catch(error){posts=[];compare.disabled=true;status.textContent=error.message;result.textContent='Import a valid creator-history CSV.'}
  });
  compare.addEventListener('click',()=>{
    const opening=state.audio?.silent.find(s=>s.start<.1)?.end??0;
    const draft={niche:$('#history-niche').value.trim(),duration:state.file&&state.frames?state.duration:NaN,opening:state.audio && (!state.audio.status || state.audio.status==='audible')?opening:NaN,cuts:state.frames?state.frames.cuts.length/state.duration*10:NaN};
    const assessment=assessHistory(posts,draft);result.replaceChildren();result.classList.remove('empty');
    const heading=document.createElement('h4');heading.textContent=assessment.ready?assessment.verdict:'Cannot form a verdict yet';result.append(heading);
    const paragraph=document.createElement('p');paragraph.textContent=assessment.ready?assessment.validation.beatsBaseline&&assessment.comparable?`Compared with ${assessment.neighbors} similar older posts. Typical relative reach: ${assessment.typical.toFixed(2)}× followers. Historical similarity range: ${assessment.range[0].toFixed(2)}–${assessment.range[1].toFixed(2)}×.`:`The historical model was not reliable enough to report a comparison. Your median past relative reach was ${assessment.typical.toFixed(2)}× followers.`:assessment.reason;result.append(paragraph);
    if(assessment.ready){const validation=document.createElement('p');validation.textContent=`Chronological check: ${assessment.validation.olderTraining} older training posts; ${assessment.validation.newestHoldout} newer holdout posts. ${assessment.validation.beatsBaseline?'Model beat the simple creator baseline.':'Model did not beat the simple creator baseline; treat the comparison as inconclusive.'}`;result.append(validation);const caveat=document.createElement('p');caveat.className='small muted';caveat.textContent=assessment.disclaimer;result.append(caveat)}
  });
}
