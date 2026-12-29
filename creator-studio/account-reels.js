import {requestInstagram, goToInstagram, instagramResultText, takeInstagramResult} from './instagram-client.js';
import {vault} from './reel-vault.js';
import {listPublishedReels,savePublishedReel} from './published-reels.js';
import {accumulateHistory} from './reel-metrics.js';
import {summarizeAccountPerformance} from './reel-briefing.js';
const $=id=>document.getElementById('account-reels-'+id);
const records=new Map();
export function getAccountReelsSnapshot(){return [...records.values()];}
let activeVault,owner,controller,timer,epoch=0,paused=false,busy=false;
let tracked=new Set();
let linked = [];
let configured = false;
let songs = false;
let pages = new Map();
let tickets = new Map();
let opened = '';
const loginResult = takeInstagramResult();
let feedback = instagramResultText();
let finishing = loginResult === 'finish';
let checked = false; // whether the connected accounts were read since the last sign-in
const interval=120000;
const rangeDays=()=>$('range').value==='all'?'all':Number($('range').value);
const sinceDate=()=>rangeDays()==='all'?'':new Date(Date.now()-rangeDays()*86400000).toISOString().slice(0,10);
// The Insights explorer (reel-explorer.js) draws folders and files from this state.
function knownAccounts() {
  const list = new Map();
  for (const account of linked) list.set(account.accountId,{id:account.accountId,name:'@' + account.username,username:account.username,connected:account.connected,canPublish:account.canPublish,linked:true});
  // Reels saved earlier stay readable after their account is disconnected.
  for (const reel of records.values()) {
    const id = reel.accountId || '';
    if (list.has(id)) continue;
    list.set(id,{id,name:reel.username ? '@' + reel.username : id ? 'Account ' + id : 'Saved Reels',username:reel.username || '',connected:false,canPublish:false,linked:false});
  }
  return [...list.values()];
}
export function getExplorerState() {
  return {
    signedIn:Boolean(activeVault),
    checked,
    configured,
    songs,
    signedInWithInstagram:activeVault?.kind === 'instagram',
    accounts:knownAccounts(),
    reels:[...records.values()],
    tracked:[...tracked],
    hasMore:!$('more').hidden,
    busy,
  };
}
function emitState() {
  document.dispatchEvent(new CustomEvent('cutline-explorer-state',{detail:getExplorerState()}));
}
export function setTracked(mediaId,on) {
  if (on) tracked.add(mediaId); else tracked.delete(mediaId);
  try {localStorage.setItem(owner+'-tracked',JSON.stringify([...tracked]));} catch {}
  emitState();
}
export function disconnectAccountById(accountId,button) {
  const account = linked.find(item=>item.accountId===accountId);
  if (account) return disconnectAccount(account,button || {});
}
export function openReel(mediaId) {
  const reel = records.get(mediaId);
  if (!reel) return;
  document.dispatchEvent(new CustomEvent('cutline-instagram-reel-selected', {detail: {reel}}));
  document.dispatchEvent(new CustomEvent('cutline-view-reel',{detail:reel}));
  opened = mediaId;
  return refreshReel(mediaId).then(problem=>{if(problem) $('status').textContent = problem;});
}
function render() {
  emitState();
  const briefingBox=document.getElementById('account-briefing');
  const briefingText=document.getElementById('account-briefing-text');
  if(briefingBox&&briefingText){
    const summary=summarizeAccountPerformance([...records.values()]);
    briefingBox.hidden=!summary.available;
    briefingText.textContent=summary.summary;
  }
  const allReels = [...records.values()];
  try {
    localStorage.setItem('cutline-instagram-reels-cache', JSON.stringify(allReels.slice(0, 50).map(r => ({
      mediaId: r.mediaId,
      caption: r.caption,
      username: r.username,
      publishedDate: r.publishedDate,
      permalink: r.permalink,
      thumbnailUrl: r.thumbnailUrl,
    }))));
  } catch {}
  document.dispatchEvent(new CustomEvent('cutline-reels-updated', {detail: {reels: allReels}}));
  document.dispatchEvent(new CustomEvent('cutline-account-reels-updated',{detail:[...records.values()]}));
}

/** Reads one Reel's latest numbers. Resolves to a message when Instagram has none to give. */
export async function refreshReel(mediaId) {
  const session = activeVault;
  const reel = records.get(mediaId);
  const ticket = tickets.get(mediaId);
  if (!reel || !ticket) return busy ? 'Still loading this account. Try again in a moment.' : 'Connect this Reel’s Instagram account to update its numbers.';
  try {
    const {reports} = await requestInstagram(session,{account:reel.accountId},{tickets:[ticket]});
    if (session!==activeVault) return;
    const latest = reports[0];
    if (latest?.status !== 'ready') {
      return latest?.error || 'Instagram has no numbers for this Reel yet.';
    }
    const current = records.get(reel.mediaId) || reel;
    const report = {...latest,metrics:{...current.metrics,...latest.metrics}};
    const updated = {...current,...report,history:accumulateHistory(current.history,report)};
    records.set(reel.mediaId,updated);
    await savePublishedReel(updated,session.owner).catch(()=>{});
    if (session!==activeVault) return;
    render();
    document.dispatchEvent(new CustomEvent('cutline-view-reel',{detail:updated}));
  } catch(error) {
    return error.message;
  }
}

function schedule(delay=interval){clearTimeout(timer);if(linked.some(account=>account.connected)&&!paused&&!document.hidden)timer=setTimeout(refresh,delay);}
function accounts(){
 const selected=$('account').value;
 const values=new Map([...records.values()].filter(reel=>reel.accountId).map(reel=>[reel.accountId,reel.username||'Account ' + reel.accountId]));
 for (const account of linked) values.set(account.accountId,account.username);
 $('account').replaceChildren(new Option('All connected accounts',''));
 for(const [id,name]of values)$('account').add(new Option(name,id));
 if(values.has(selected))$('account').value=selected;
}
// The first load reads back through the whole chosen period, up to FIRST_PAGES pages.
const FIRST_PAGES = 6;
async function listReels(session, accountId, signal, nextPage) {
  const since = sinceDate();
  const firstLoad = !pages.has(accountId);
  let after = nextPage ? pages.get(accountId) : null;
  if (nextPage && !after) return [];
  const found = [];
  for (let page = 0; page < (firstLoad ? FIRST_PAGES : 1); page++) {
    const data = await requestInstagram(session,{account:accountId, ...(after ? {after} : {})},undefined,signal);
    after = data.reels.some(reel=>reel.publishedDate<since) ? null : data.after;
    found.push(...data.reels.filter(reel=>reel.publishedDate>=since));
    if (firstLoad || nextPage) pages.set(accountId,after);
    if (!after || signal.aborted) break;
  }
  return found;
}

async function loadAccount(session, account, signal, nextPage = false) {
  const accountId = account.accountId;
  const firstLoad = !pages.has(accountId);
  const reels = await listReels(session,accountId,signal,nextPage);
  if (signal.aborted) return [];
  for (const reel of reels) tickets.set(reel.mediaId,reel.ticket);
  if (firstLoad && !reels.some(reel=>tracked.has(reel.mediaId))) for (const reel of reels.slice(0,6)) tracked.add(reel.mediaId);
  const listed = new Map(reels.map(reel=>[reel.mediaId,reel]));
  const known = [...records.values()].filter(reel=>reel.accountId===accountId && tracked.has(reel.mediaId) && tickets.has(reel.mediaId) && !listed.has(reel.mediaId));
  const checked = reel => records.get(reel.mediaId)?.fetchedAt || '';
  // Tracked Reels come first, the ones checked longest ago before the rest, then the newest.
  const wanted = nextPage ? reels.slice(0,12) : [
    ...[...reels.filter(reel=>tracked.has(reel.mediaId)),...known].sort((a,b)=>checked(a).localeCompare(checked(b))),
    ...reels.filter(reel=>!tracked.has(reel.mediaId) && !checked(reel)),
  ].slice(0,12);
  const reports = new Map();
  if (wanted.length) {
    try {
      const result = await requestInstagram(session,{account:accountId},{tickets:wanted.map(reel=>tickets.get(reel.mediaId))},signal);
      for (const report of result.reports) reports.set(report.mediaId,report);
    } catch {
      if (signal.aborted) return [];
    }
  }
  return [...reels,...known.filter(reel=>reports.has(reel.mediaId))].map(({ticket,...reel})=>{
    const report = reports.get(reel.mediaId);
    const prior = records.get(reel.mediaId);
    const ready = report?.status==='ready';
    return {...reel,source:'instagram',...(prior?.uploadedByCutline ? {uploadedByCutline:true} : {}),
      metrics:{...prior?.metrics,...reel.metrics,...(ready ? report.metrics : {})},
      fetchedAt:ready ? report.fetchedAt : prior?.fetchedAt,
      error:report?.error};
  });
}

async function disconnectAccount(account,button) {
  const session = activeVault;
  // An Instagram sign-in is the connection, so disconnecting it means logging out.
  if (session?.kind === 'instagram') { document.getElementById('header-logout').click(); return false; }
  button.disabled = true;
  try {
    await requestInstagram(session,{action:'connections'},{action:'disconnect',accountId:account.accountId});
    if (session===activeVault) await activate(session);
    return true;
  } catch(error) {
    if (session===activeVault) $('status').textContent = error.message;
    button.disabled = false;
  }
}

async function refresh(nextPage = false){
 const connected = linked.filter(account=>account.connected);
 if(busy||paused||document.hidden||!activeVault||!connected.length)return;
 const run=epoch,session=activeVault;
 const abort=new AbortController();controller=abort;busy=true;clearTimeout(timer);
 $('status').textContent='Checking your Instagram accounts…';
 try{
  const selected = nextPage && $('account').value ? connected.filter(account=>account.accountId===$('account').value) : connected;
  let failure = '', failures = 0;
  for (const account of selected) {
    const fresh = await loadAccount(session,account,abort.signal,nextPage).catch(error=>{failures++;failure=error.message;return [];});
    if (run!==epoch||abort.signal.aborted) return;
    for (const reel of fresh) {
      const updated = {...reel,history:accumulateHistory(records.get(reel.mediaId)?.history,reel)};
      records.set(reel.mediaId,updated);
      await savePublishedReel(updated,owner).catch(()=>{});
      if (run!==epoch||abort.signal.aborted) return;
    }
    render();
  }
  try {localStorage.setItem(owner+'-tracked',JSON.stringify([...tracked]));} catch {}
  $('more').hidden = ![...pages.values()].some(Boolean);
  accounts();
  busy = false;
  render();
  $('status').textContent = (feedback ? feedback + ' ' : '') + (!failures ? 'Instagram Reels updated.'
    : failures===selected.length ? failure : 'Some Instagram accounts could not refresh. Saved Reels remain available.');
  feedback = undefined;
  // The Reel being read may have been opened before its account finished loading.
  if (tickets.has(opened)) await refreshReel(opened);
 }catch(error){if(run===epoch&&!abort.signal.aborted)$('status').textContent=error.message;}
 finally{if(run===epoch){busy=false;schedule();}}
}
let connecting=false;
async function activate(session){
 connecting=true;
 const run=epoch+1;
 try{await openAccounts(session);}finally{if(run===epoch)connecting=false;}
}
async function openAccounts(session){
 epoch++;const run=epoch;controller?.abort();clearTimeout(timer);busy=false;paused=false;checked=false;
 activeVault=session;records.clear();tracked.clear();linked=[];pages=new Map();tickets=new Map();opened='';
 configured=false;songs=false;
 $('grid').replaceChildren();$('more').hidden=true;$('direct').hidden=true;
 for(const id of ['load','refresh','pause']) $(id).hidden=true;
 $('pause').textContent='Pause updates';
 if(!session){$('status').textContent=feedback||'Sign in to see your own Reels.';emitState();return;}
 owner=session.owner;
 try{tracked=new Set(JSON.parse(localStorage.getItem(owner+'-tracked')||'[]'));}catch{}
 const connectionCheck = new AbortController();
 controller = connectionCheck;
 if (finishing) {
   finishing = false;
   feedback = await requestInstagram(session,{action:'connections'},{action:'finish'},connectionCheck.signal)
     .then(({connected})=>'Connected ' + connected.map(name=>'@'+name).join(', ') + '.', error=>{
       // The login itself is still good for ten minutes, so a dropped connection gets another try.
       if(error instanceof TypeError && run===epoch) finishing = true;
       return error.message;
     });
   if(run!==epoch)return;
 }
 const [cached,meta]=await Promise.all([
   listPublishedReels(owner).catch(()=>[]),
   requestInstagram(session,{action:'connections'},undefined,connectionCheck.signal).catch(error=>({error:error.message})),
 ]);
 if(run!==epoch)return;
 checked=!meta.error;
 linked=meta.accounts||[];
 configured=Boolean(meta.configured);
 songs=Boolean(meta.songs);
 const since=sinceDate();
 for(const reel of cached) if(reel.publishedDate>=since) records.set(reel.mediaId,reel);
 const ready=linked.some(account=>account.connected);
 $('direct').hidden=!configured;
 $('direct').textContent=session.kind==='instagram' ? 'Change Instagram accounts' : linked.length ? 'Connect another Instagram account' : 'Connect Instagram';
 for(const id of ['load','refresh','pause']) $(id).hidden=!ready;
 accounts();render();
 if(ready) refresh();
 else {
   $('status').textContent=feedback || meta.error || (configured ?
     'Connect Instagram to see your Reels and their numbers.' : 'Instagram login is not set up on this site yet.');
   feedback=undefined;
 }
}
$('direct').onclick = async event => {
 const session=activeVault;
 const button=event.currentTarget;
 button.disabled=true;
 try {
   const {authorize}=await requestInstagram(session,{action:'connections'},{action:'connect'});
   if (session===activeVault) goToInstagram(authorize);
 } catch(error) {
   if (session===activeVault) $('status').textContent=error.message;
 } finally {
   button.disabled=false;
 }
};
$('more').onclick=()=>refresh(true);

$('load').onclick=$('refresh').onclick=()=>{paused=false;$('pause').textContent='Pause updates';refresh();};
$('range').onchange=()=>{activate(activeVault);};
$('account').onchange=$('only-tracked').onchange=render;
document.addEventListener('cutline-reel-published',({detail})=>{
  if (!activeVault || !detail?.mediaId) return;
  records.set(detail.mediaId,{...records.get(detail.mediaId),...detail});
  accounts();render();
});
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume updates':'Pause updates';if(paused){clearTimeout(timer);controller?.abort();$('status').textContent='Updates paused.';}else refresh();};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    clearTimeout(timer);
    // Leaving the page may stop a refresh, but never the check for accounts or the end of a login.
    if(busy)controller?.abort();
  }else if(activeVault&&!checked&&!connecting)activate(activeVault);
  else refresh();
});
document.addEventListener('cutline-vault-change',({detail})=>activate(detail).catch(error=>$('status').textContent=error.message));
if(vault)activate(vault).catch(error=>$('status').textContent=error.message);
