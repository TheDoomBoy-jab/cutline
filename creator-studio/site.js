import {validatePeerRequest,askPeerConsent} from './privacy.js';
import {addReceipt} from './receipts.js';
import {connectLocalizer,currentCaptionLines} from './caption-localizer.js';
import {connectBrandDesk,currentCutSheet,openBrandWindow} from './brand-check.js';
const status=document.querySelector('#assistant-status');
const ledger=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Sharing history';const entries=document.createElement('div');const emptyReceipts=document.createElement('p');emptyReceipts.className='small muted';emptyReceipts.textContent='No requests to share information this session.';entries.append(emptyReceipts);ledger.append(summary,entries);document.querySelector('.assistant-tools').append(ledger);
function record(info,payload,decision){if(emptyReceipts.parentNode===entries)emptyReceipts.remove();const receipt=addReceipt(info,payload,decision);const line=document.createElement('pre');line.textContent=JSON.stringify(receipt,null,2);entries.append(line)}
try{
 const response=await fetch('./config.json');if(!response.ok)throw Error('Configuration unavailable');const config=await response.json();
 const {boot}=await import('./runtime/index.js');const {engine}=await boot('#agent-app',{originUrl:new URL('./',import.meta.url).href,sandboxWorkerUrl:new URL('./runtime/sandbox-worker.js',import.meta.url).href});
 import('./chat-polish.js').then(({polishChat})=>polishChat(document.querySelector('#agent-app'),config)).catch(error=>console.warn('Chat polish unavailable',error));
 import('./agent-deck.js').then(({mountAgentDeck})=>mountAgentDeck({engine,host:document.querySelector('#agent-app'),networkUrl:new URL('./cutline_studio.network.json',import.meta.url).href,manifestUrl:new URL('./agent-manifest.json',import.meta.url).href,input:document.querySelector('#ns-input'),send:()=>document.querySelector('#ns-send')?.click()})).catch(error=>console.warn('Agent deck unavailable',error));
 engine.onConsent=async info=>{const payload=validatePeerRequest(info,config,{captionLines:currentCaptionLines(),cutSheet:currentCutSheet()});if(!payload){record(info,null,'blocked-invalid-payload');return 'decline'}const decision=await askPeerConsent(info,payload);record(info,payload,decision);return decision};
 if(config.localizerNetworkUrl)connectLocalizer(engine,config.localizerNetworkUrl);
 if(config.brandDeskNetworkUrl){connectBrandDesk(engine,config.brandDeskNetworkUrl);const {setActionWindowPrompt}=await import('./runtime/action-transport.js');setActionWindowPrompt(openBrandWindow)}
 status.textContent='Your chosen AI service receives your messages and any review details you share. Your video stays here.';
 try{
  const chatCfg=await fetch('/api/vault?action=chat',{cache:'no-store'});
  if(chatCfg.ok){
   const info=await chatCfg.json();
   const badge=document.querySelector('#agent-app .ns-llmbadge');
   const hasByok=Boolean(engine?.byokKey || engine?.top?.llm?.apiKey);
   if(info?.configured){
    if(badge){badge.className='ns-llmbadge real';badge.textContent=info.model?`Gemini connected · ${info.model}`:'Gemini connected';}
    status.textContent='Edit assistant connected via Gemini. Messages only share details you approve; your video stays on this device.';
   }else if(!hasByok){
    if(badge){badge.className='ns-llmbadge pending';badge.textContent='Connect API key in Chat settings';}
    status.textContent='Local editing tools are ready. Open Chat settings below to connect an API key (or set GEMINI_API_KEY in Vercel) to enable live Q&A.';
   }
  }
 }catch{}
}catch(error){status.textContent='Assistant unavailable. Local analysis remains available.';console.error(error)}
