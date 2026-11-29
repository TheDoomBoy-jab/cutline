// Persist only editable project choices; media and analytics remain in page memory.
export function setupProject($){
 const sharing=document.createElement('label');const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.id='share-canon';sharing.append(checkbox,document.createTextNode(' Share these canon notes with my selected AI provider for continuity review'));$('#lore').append(sharing);
 const history=$('#history');history.classList.remove('stage');history.querySelector('.eyebrow').textContent='OPTIONAL / CREATOR HISTORY';$('#timeline').append(history);
 let restoring=true;
 const fields=['niche','goal','canon-input','cover-title','format-select'];
 queueMicrotask(()=>{try{const saved=JSON.parse(localStorage.getItem('cutline-project-v1')||'{}');for(const id of fields)if(typeof saved[id]==='string'){const field=$('#'+id);if(field.tagName==='SELECT'&&![...field.options].some(option=>option.value===saved[id]))continue;field.value=saved[id];field.dispatchEvent(new Event('change'));if(field.tagName!=='SELECT')field.dispatchEvent(new Event('input'))}}catch{}finally{restoring=false}});
 for(const id of fields){const field=$('#'+id);field.addEventListener('input',()=>{if(restoring)return;const saved=Object.fromEntries(fields.map(key=>[key,$('#'+key).value]));try{localStorage.setItem('cutline-project-v1',JSON.stringify(saved))}catch{}})}
 const button=document.createElement('button');button.className='button';button.textContent='Clear saved project';button.onclick=()=>{try{localStorage.removeItem('cutline-project-v1')}catch{}for(const id of fields){const el=$('#'+id);if(el.tagName==='SELECT')el.selectedIndex=0;else el.value='';el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'))}};$('#lore').append(button);
}
