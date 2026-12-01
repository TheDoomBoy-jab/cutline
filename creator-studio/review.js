const $ = id => document.getElementById(id);
const video = document.querySelector('video');
const params = new URLSearchParams(location.hash.slice(1));
let hash, url, generation = 0, notes = [];
try {
  const rows = JSON.parse(params.get('notes') || '[]');
  notes = rows.slice(0,12).filter(n=>Number.isFinite(n.time)&&n.time>=0&&typeof n.text==='string'&&n.text.length<=240);
} catch {}
$('approved').checked = params.get('approved') === 'yes';
function render(){
  $('notes').replaceChildren();
  for(const note of notes){
    const button=document.createElement('button');button.textContent=note.time.toFixed(1)+'s';
    button.onclick=()=>{video.currentTime=note.time;};
    const item=document.createElement('li');item.append(button,document.createTextNode(note.text));$('notes').append(item);
  }
}
$('file').onchange=async()=>{
  const current=++generation,file=$('file').files[0];
  $('feedback').hidden=true;video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url);
  if(!file)return;
  $('status').textContent='Checking the edit…';
  try {
    const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
    if(current!==generation)return;
    const next=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
    if(params.has('edit')&&params.get('edit')!==next)throw Error('Choose the MP4 this review link was made for.');
    if(hash&&hash!==next){notes=[];$('approved').checked=false;}
    hash=next;url=URL.createObjectURL(file);video.src=url;
    $('feedback').hidden=false;$('status').textContent='Ready to review.';render();
  }catch(error){if(current===generation)$('status').textContent=error.message;}
};
$('add').onclick=()=>{
  const text=$('note').value.trim();if(!text)return;
  if(notes.length>=12){$('status').textContent='This review already has 12 notes.';return;}
  notes.push({time:Math.round(video.currentTime*100)/100,text});$('note').value='';render();
};
$('share').onclick=async()=>{
  const target=new URL(location.href);
  target.hash=new URLSearchParams({edit:hash,notes:JSON.stringify(notes),approved:$('approved').checked?'yes':'no'}).toString();
  $('link').href=target.href;$('link').textContent='Review link for this MP4';
  try{await navigator.clipboard.writeText(target.href);$('status').textContent='Link copied. Send it along with the MP4.';}
  catch{$('status').textContent='Copy the review link below and send it along with the MP4.';}
};
