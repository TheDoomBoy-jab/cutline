export function validatePeerRequest(info,config){
  if(info.kind!=='network'||info.peerOrigin!==new URL(config.peerNetworkUrl).host)return null;
  let request;try{request=JSON.parse(info.requestText)}catch{return null}
  if(!request||Array.isArray(request)||JSON.stringify(Object.keys(request).sort())!==JSON.stringify(['desired_arc','duration_seconds','goal','niche']))return null;
  if(!Number.isFinite(request.duration_seconds)||request.duration_seconds<1||request.duration_seconds>config.maxDurationSeconds)return null;
  if(!config.niches.includes(request.niche)||!config.goals.includes(request.goal)||!config.arcs.includes(request.desired_arc))return null;
  return request;
}
export function askPeerConsent(info,request){return new Promise(resolve=>{
  const dialog=document.createElement('dialog');const heading=document.createElement('h2');heading.id='peer-consent-heading-'+crypto.randomUUID();dialog.setAttribute('aria-labelledby',heading.id);heading.textContent='Contact Pattern Atlas?';const host=document.createElement('p');host.textContent=info.peerOrigin;const payload=document.createElement('pre');payload.textContent=JSON.stringify(request,null,2);const note=document.createElement('p');note.textContent='Only these fields are sent. Your private canon, video and history are excluded.';
  const allow=document.createElement('button');allow.textContent='Allow this request';const deny=document.createElement('button');deny.textContent='Decline';const finish=decision=>{dialog.close();dialog.remove();resolve(decision)};allow.onclick=()=>finish('allow');deny.onclick=()=>finish('decline');dialog.addEventListener('cancel',event=>{event.preventDefault();finish('decline')});dialog.append(heading,host,payload,note,allow,deny);document.body.append(dialog);dialog.showModal();deny.focus();
})}
