import {validateLocalizeRequest,LANGUAGES,REGISTERS} from './caption-localizer.js';
import {validateBrandRequest} from './brand-check.js';
export function validatePeerRequest(info,config,{captionLines=[],cutSheet=null}={}){
  if(info.kind==='network'&&isBrandDesk(info,config))return validateBrandRequest(info.requestText,cutSheet);
  if(info.kind==='network'&&isLocalizer(info,config))return validateLocalizeRequest(info.requestText,captionLines);
  if(info.kind!=='network'||info.peerOrigin!==new URL(config.peerNetworkUrl).host)return null;
  let request;try{request=JSON.parse(info.requestText)}catch{return null}
  if(!request||Array.isArray(request)||JSON.stringify(Object.keys(request).sort())!==JSON.stringify(['desired_arc','duration_seconds','goal','niche']))return null;
  if(!Number.isFinite(request.duration_seconds)||request.duration_seconds<1||request.duration_seconds>config.maxDurationSeconds)return null;
  if(!config.niches.includes(request.niche)||!config.goals.includes(request.goal)||!config.arcs.includes(request.desired_arc))return null;
  return request;
}
const isLocalizer=(info,config)=>Boolean(config.localizerNetworkUrl)&&info.peerOrigin===new URL(config.localizerNetworkUrl).host;
const isBrandDesk=(info,config)=>Boolean(config.brandDeskNetworkUrl)&&info.peerOrigin===new URL(config.brandDeskNetworkUrl).host;
/** What the consent card says for each partner. */
export function consentCopy(request){
  if(request.task==='review_cut'){const {duration_seconds:length,product_at:product,lines}=request.cut_sheet;return {title:'Send this cut to Brand Desk?',body:[`Length: ${length} s`,`Product appears: ${product===null?'not marked':product+' s'}`,lines.length?`${lines.length} caption ${lines.length===1?'line':'lines'}:`:'No captions',...lines.map(line=>`${line.start}–${line.end} s  ${line.text}`)].join('\n'),note:'This goes to the brand’s own site. The AI service sees only a cut number, not these lines. Your video, notes and history are excluded.'}}
  if(request.task!=='localize_captions')return {title:'Contact Pattern Atlas?',body:JSON.stringify(request,null,2),note:'Only these fields are sent. Your private canon, video and history are excluded.'};
  return {title:'Ask Lingo Bridge?',body:`Adapt ${request.lines.length} caption ${request.lines.length===1?'line':'lines'} into ${LANGUAGES[request.target_language]}, ${REGISTERS[request.register].toLowerCase()} tone:\n\n${request.lines.join('\n')}`,note:'Lingo Bridge is another creator’s site. Its published agents run in this page on your chosen AI service, which receives these caption lines. Your video, notes and history are excluded.'};
}
export function askPeerConsent(info,request){return new Promise(resolve=>{
  const copy=consentCopy(request);const dialog=document.createElement('dialog');dialog.className='partner-card';const heading=document.createElement('h2');heading.id='peer-consent-heading-'+crypto.randomUUID();dialog.setAttribute('aria-labelledby',heading.id);heading.textContent=copy.title;const host=document.createElement('p');host.className='partner-host';host.textContent=info.peerOrigin;const payload=document.createElement('pre');payload.textContent=copy.body;const note=document.createElement('p');note.textContent=copy.note;
  const allow=document.createElement('button');allow.className='primary';allow.textContent='Allow this request';const deny=document.createElement('button');deny.textContent='Decline';const finish=decision=>{dialog.close();dialog.remove();resolve(decision)};allow.onclick=()=>finish('allow');deny.onclick=()=>finish('decline');dialog.addEventListener('cancel',event=>{event.preventDefault();finish('decline')});dialog.append(heading,host,payload,note,allow,deny);document.body.append(dialog);dialog.showModal();deny.focus();
})}
