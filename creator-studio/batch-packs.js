import {countFinished} from './work-counter.js';
const button=document.querySelector('#batch-packs');
const links=document.querySelector('#pack-links');
const urls=[];
let selection=[];
document.querySelector('#batch-files').addEventListener('change',event=>{selection=Array.from(event.target.files);},true);
button.onclick=async()=>{
  const files=selection;
  if(!files.length||files.length>10||files.reduce((n,f)=>n+f.size,0)>100*1024*1024){
    links.prepend('Choose up to 10 clips totaling 100 MB for one export. ');return;
  }
  button.disabled=true;urls.splice(0).forEach(URL.revokeObjectURL);links.replaceChildren();
  const frame=document.createElement('iframe');frame.hidden=true;frame.title='Batch export worker';
  try{
    const ready=new Promise((resolve,reject)=>{frame.onload=resolve;frame.onerror=reject;});
    frame.src='./batch-render.html';document.body.append(frame);await ready;
    const render=await frame.contentWindow.cutlineRenderer;
    for(const file of files){
      const row=document.createElement('p');links.append(row);row.textContent='Preparing '+file.name+'…';
      try{
        const bytes=await render(file);
        countFinished('export',{files:[file]});
        const url=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));urls.push(url);
        const a=document.createElement('a');a.href=url;a.download=file.name+'.zip';a.textContent='Download '+file.name+' pack';row.replaceChildren(a);
      }catch(error){row.textContent=file.name+' — '+error.message;}
    }
  }catch{links.append('Could not start batch export. Try again.');}
  finally{frame.remove();button.disabled=false;}
};
