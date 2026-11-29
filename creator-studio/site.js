import {validatePeerRequest,askPeerConsent} from './privacy.js';
import {addReceipt} from './receipts.js';
const status=document.querySelector('#assistant-status');
const ledger=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Peer privacy receipts';const entries=document.createElement('div');const emptyReceipts=document.createElement('p');emptyReceipts.className='small muted';emptyReceipts.textContent='No peer requests recorded in this session yet.';entries.append(emptyReceipts);ledger.append(summary,entries);document.querySelector('.assistant').append(ledger);
function record(info,payload,decision){if(emptyReceipts.parentNode===entries)emptyReceipts.remove();const receipt=addReceipt(info,payload,decision);const line=document.createElement('pre');line.textContent=JSON.stringify(receipt,null,2);entries.append(line)}
try{
 const response=await fetch('./config.json');if(!response.ok)throw Error('Configuration unavailable');const config=await response.json();
 const {boot}=await import('./runtime/index.js');const {engine}=await boot('#agent-app',{originUrl:new URL('./',import.meta.url).href,sandboxWorkerUrl:new URL('./runtime/sandbox-worker.js',import.meta.url).href});
 engine.onConsent=async info=>{const payload=validatePeerRequest(info,config);if(!payload){record(info,null,'blocked-invalid-payload');return 'decline'}const decision=await askPeerConsent(info,payload);record(info,payload,decision);return decision};
 status.textContent='Assistant ready. Connect your provider in AI model settings.';
}catch(error){status.textContent='Assistant unavailable. Local analysis remains available.';console.error(error)}
