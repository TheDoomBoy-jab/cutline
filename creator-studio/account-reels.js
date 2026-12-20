import {requestInstagram} from './direct-instagram.js';
import {vault} from './reel-vault.js';
import {listPublishedReels,savePublishedReel} from './published-reels.js';
import {accumulateHistory} from './reel-metrics.js';
import {summarizeAccountPerformance} from './reel-briefing.js';
const $=id=>document.getElementById('account-reels-'+id);
const records=new Map();
export function getAccountReelsSnapshot(){return [...records.values()];}
let owner,activeVault,controller,timer,epoch=0,paused=false,busy=false;
let tracked=new Set();
let directAccounts = [];
let directConfigured = false;
let pages = new Map();
let tickets = new Map();
const connectionStatuses = {
  connected:'Instagram connected.',
  permission:'Reconnect Instagram and approve Insights access.',
  cancelled:'Instagram connection was cancelled.',
  expired:'The connection request expired. Try again.',
  limit:'This vault already has 12 connected Instagram accounts.',
  failed:'Instagram could not finish connecting. Try again.',
};
const callbackURL = new URL(location.href);
const connectionResult = callbackURL.searchParams.get('instagramConnection');
let connectionFeedback = Object.hasOwn(connectionStatuses,connectionResult) ? connectionStatuses[connectionResult] : undefined;
if (connectionFeedback) {
  callbackURL.searchParams.delete('instagramConnection');
  history.replaceState(null,'',callbackURL.pathname + callbackURL.search + callbackURL.hash);
}
const interval=120000;
const rangeDays=()=>$('range').value==='all'?'all':Number($('range').value);
const sinceDate=()=>rangeDays()==='all'?'':new Date(Date.now()-rangeDays()*86400000).toISOString().slice(0,10);
// The Insights explorer (reel-explorer.js) draws folders and files from this state.
function knownAccounts() {
  const list = new Map();
  for (const account of directAccounts) list.set(account.accountId,{id:account.accountId,name:'@' + account.username,username:account.username,connected:account.connected,direct:true});
  for (const reel of records.values()) {
    const id = reel.accountId || '';
    if (list.has(id)) continue;
    list.set(id,{id,name:reel.username ? '@' + reel.username : id ? 'Account ' + id : 'Saved Reels',username:reel.username || '',connected:Boolean(activeVault?.connected),direct:false});
  }
  return [...list.values()];
}
export function getExplorerState() {
  return {
    signedIn:Boolean(activeVault),
    windsorConnected:Boolean(activeVault?.connected),
    directConfigured,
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
  const account = directAccounts.find(item=>item.accountId===accountId);
  if (account) return disconnectAccount(account,button || {});
}
export function openReel(mediaId) {
  const reel = records.get(mediaId);
  if (!reel) return;
  document.dispatchEvent(new CustomEvent('cutline-windsor-reel-selected', {detail: {reel}}));
  if (reel.source === 'instagram') showReport(reel,{});
  else document.dispatchEvent(new CustomEvent('cutline-open-reel',{detail:reel}));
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
    localStorage.setItem('cutline-windsor-reels-cache', JSON.stringify(allReels.slice(0, 50).map(r => ({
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

async function showReport(reel, button) {
  const session = activeVault;
  const ticket = tickets.get(reel.mediaId);
  button.disabled = true;
  try {
    if (reel.metrics) document.dispatchEvent(new CustomEvent('cutline-view-reel',{detail:reel}));
    if (!ticket) return;
    const {reports} = await requestInstagram(session,{account:reel.accountId},{tickets:[ticket]});
    if (session!==activeVault) return;
    const latest = reports[0];
    if (latest?.status !== 'ready') {
      $('status').textContent = latest?.error || 'Instagram has not returned metrics for this Reel yet.';
      return;
    }
    const updated = {...reel,...latest,history:accumulateHistory(reel.history,latest)};
    records.set(reel.mediaId,updated);
    await savePublishedReel(updated,session.owner).catch(()=>{});
    if (session!==activeVault) return;
    render();
    document.dispatchEvent(new CustomEvent('cutline-view-reel',{detail:updated}));
  } catch(error) {
    if (session===activeVault) $('status').textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

function schedule(delay=interval){clearTimeout(timer);if((activeVault?.connected||directAccounts.some(account=>account.connected))&&!paused&&!document.hidden)timer=setTimeout(refresh,delay);}
function accounts(){
 const selected=$('account').value;
 const values=new Map([...records.values()].filter(reel=>reel.accountId).map(reel=>[reel.accountId,reel.username||'Account ' + reel.accountId]));
 for (const account of directAccounts) values.set(account.accountId,account.username);
 $('account').replaceChildren(new Option('All connected accounts',''));
 for(const [id,name]of values)$('account').add(new Option(name,id));
 if(values.has(selected))$('account').value=selected;
}
async function loadDirectAccount(session, account, signal, nextPage = false) {
  const accountId = account.accountId;
  const after = nextPage ? pages.get(accountId) : null;
  if (nextPage && !after) return [];
  const data = await requestInstagram(session,{account:accountId, ...(after ? {after} : {})},undefined,signal);
  if (!pages.has(accountId) || nextPage) pages.set(accountId,data.after);
  const since = sinceDate();
  const reels = data.reels.filter(reel=>reel.publishedDate>=since);
  if (data.reels.some(reel=>reel.publishedDate<since)) pages.set(accountId,null);
  if (signal.aborted) return [];
  for (const reel of reels) if (reel.ticket) tickets.set(reel.mediaId,reel.ticket);
  const first = ![...records.values()].some(reel=>reel.accountId===accountId && reel.source==='instagram');
  const known = [...records.values()].filter(reel=>reel.accountId===accountId && tracked.has(reel.mediaId) && tickets.has(reel.mediaId))
    .map(reel=>({...reel,ticket:tickets.get(reel.mediaId)}));
  const selected = [...new Map([...reels.filter(reel=>tracked.has(reel.mediaId)),...known].map(reel=>[reel.mediaId,reel])).values()];
  const wanted = selected.length && !nextPage ? selected.sort((a,b)=>(a.fetchedAt||'').localeCompare(b.fetchedAt||'')) : reels.slice(0,first || nextPage ? 6 : 3);
  const byId = new Map();
  if (wanted.length) {
    try {
      const result = await requestInstagram(session,{account:accountId},{tickets:wanted.slice(0,12).map(reel=>reel.ticket)},signal);
      for (const report of result.reports) byId.set(report.mediaId,report);
    } catch {
      if (signal.aborted) return [];
    }
  }
  const listed = new Set(reels.map(reel=>reel.mediaId));
  const measured = known.filter(reel=>byId.has(reel.mediaId)&&!listed.has(reel.mediaId));
  return [...reels,...measured].map(({ticket,...reel})=>{
    const report = byId.get(reel.mediaId);
    const prior = records.get(reel.mediaId);
    if (first && wanted.some(item=>item.mediaId===reel.mediaId)) tracked.add(reel.mediaId);
    return {...reel,source:'instagram',...((prior?.uploadedByCutline || reel.uploadedByCutline) ? {uploadedByCutline:true} : {}),
      ...(report?.status==='ready' ? {metrics:report.metrics,fetchedAt:report.fetchedAt}
        : {metrics:prior?.metrics,fetchedAt:prior?.fetchedAt,error:report?.error})};
  });
}

async function disconnectAccount(account,button) {
  const session = activeVault;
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
 if(busy||paused||document.hidden||!activeVault)return;
 const run=epoch,session=activeVault;
 const abort=new AbortController();controller=abort;busy=true;clearTimeout(timer);
 $('status').textContent='Checking your connected accounts…';
 try{
  const connected = directAccounts.filter(account=>account.connected);
  if (connected.length) {
    const selected = nextPage && $('account').value ? connected.filter(account=>account.accountId===$('account').value) : connected;
    let failures = 0;
    for (const account of selected) {
      const fresh = await loadDirectAccount(session,account,abort.signal,nextPage).catch(()=>{failures++;return [];});
      if (run!==epoch||abort.signal.aborted) return;
      for (const reel of fresh) {
        const previous = records.get(reel.mediaId);
        const updated = {...reel,history:accumulateHistory(previous?.history,reel)};
        records.set(reel.mediaId,updated);
        await savePublishedReel(updated,owner).catch(()=>{});
        if (run!==epoch||abort.signal.aborted) return;
      }
    }
    try {localStorage.setItem(owner+'-tracked',JSON.stringify([...tracked]));} catch {}
    $('more').hidden = ![...pages.values()].some(Boolean);
    accounts();render();
    $('status').textContent = (connectionFeedback ? connectionFeedback + ' ' : '') +
      (failures ? 'Some Instagram accounts could not refresh. Saved Reels remain available.' : 'Instagram Reels updated.');
    connectionFeedback = undefined;
    return;
  }
  if (!session.connected) return;
  const response=await fetch('/api/instagram/live-insights',{method:'POST',headers:{'Content-Type':'application/json',Authorization:await session.auth()},body:JSON.stringify({action:'discover',days:rangeDays()}),signal:abort.signal});
  const data=await response.json();
  if(run!==epoch||abort.signal.aborted)return;
  if(!response.ok){if([401,403].includes(response.status))paused=true;throw Error(data.error||'Could not load Reels.');}
  if(data.status==='pending'){$('status').textContent='Windsor is preparing your library. Checking again shortly; saved reports remain visible.';return;}
  const first=localStorage.getItem(owner+'-tracked')===null;
  const next=new Map([...records].filter(([,reel])=>reel.source==='instagram'||reel.uploadedByCutline));let cacheFailed=false;
  for(const reel of data.reels){
   const previous=records.get(reel.mediaId);
   const latest=previous?.fetchedAt && (!reel.fetchedAt||previous.fetchedAt>reel.fetchedAt)?{...reel,...previous}:reel;
   const record={...latest,...(previous?.uploadedByCutline ? {uploadedByCutline:true} : {}),history:accumulateHistory(previous?.history,latest)};
   next.set(reel.mediaId,record);
   if(first&&tracked.size<6)tracked.add(reel.mediaId);
   await savePublishedReel(record,owner).catch(()=>{cacheFailed=true;});
   if(run!==epoch||abort.signal.aborted)return;
  }
  records.clear();for(const [id,reel]of next)records.set(id,reel);
  try{localStorage.setItem(owner+'-tracked',JSON.stringify([...tracked]));}catch{cacheFailed=true;}
  accounts();render();
  $('status').textContent=data.reels.length+(data.reels.length===1?' Reel':' Reels')+(data.days==='all'?' found.':' found in the last '+data.days+' days.')+' Checked '+new Date(data.checkedAt).toLocaleTimeString()+'.'+(data.truncated?' Showing the newest 500. Choose a shorter period for a complete list.':'')+(cacheFailed?' Device storage unavailable; this session still works.':'');
 }catch(error){if(run===epoch&&!abort.signal.aborted)$('status').textContent=error.message;}
 finally{if(run===epoch){busy=false;schedule();}}
}
async function activate(session){
 epoch++;const run=epoch;controller?.abort();clearTimeout(timer);busy=false;paused=false;
 activeVault=session;records.clear();tracked.clear();directAccounts=[];pages=new Map();tickets=new Map();
 directConfigured=false;
 $('grid').replaceChildren();$('more').hidden=true;$('direct').hidden=true;$('connect').hidden=true;
 for(const id of ['load','refresh','pause']) $(id).hidden=true;
 $('pause').textContent='Pause updates';
 if(!session){$('status').textContent=document.getElementById('sign-in')?.hidden?'Sign in to open your Reel explorer.':'Sign in to open your Reel library.';emitState();return;}
 owner=session.owner;
 try{tracked=new Set(JSON.parse(localStorage.getItem(owner+'-tracked')||'[]'));}catch{}
 const connectionCheck = new AbortController();
 controller = connectionCheck;
 const [cached,meta]=await Promise.all([
   listPublishedReels(owner).catch(()=>[]),
   requestInstagram(session,{action:'connections'},undefined,connectionCheck.signal).catch(()=>null),
 ]);
 if(run!==epoch)return;
 directAccounts=meta?.accounts||[];
 directConfigured=Boolean(meta?.configured);
 const since=sinceDate();
 for(const reel of cached) if(reel.publishedDate>=since) records.set(reel.mediaId,reel);
 $('direct').hidden=!directConfigured;
 $('direct').textContent=directAccounts.length ? 'Connect another Instagram account' : 'Connect Instagram';
 $('connect').hidden=!!session.connected || directAccounts.some(account=>account.connected);
 for(const id of ['load','refresh','pause']) $(id).hidden=!session.connected&&!directAccounts.some(account=>account.connected);
 accounts();render();
 if(session.connected||directAccounts.some(account=>account.connected)) refresh();
 else $('status').textContent=connectionFeedback || (directConfigured ?
   'Connect Instagram to find your Reels and Insights.' : 'Direct Instagram connection is awaiting Meta app setup. Windsor is available as an option.');
}
$('direct').onclick = async event => {
 const session=activeVault;
 const button=event.currentTarget;
 button.disabled=true;
 try {
   const {authorize}=await requestInstagram(session,{action:'connections'},{action:'connect'});
   const url=new URL(authorize);
   if (session===activeVault && url.origin==='https://www.instagram.com') location.assign(url);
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
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);controller?.abort();}else refresh();});
document.addEventListener('cutline-vault-change',({detail})=>activate(detail).catch(error=>$('status').textContent=error.message));
if(vault)activate(vault).catch(error=>$('status').textContent=error.message);
