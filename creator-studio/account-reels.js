import {vault} from './reel-vault.js';
import {listPublishedReels,savePublishedReel} from './published-reels.js';
import {accumulateHistory} from './reel-metrics.js';
import {summarizeAccountPerformance} from './reel-briefing.js';
const $=id=>document.getElementById('account-reels-'+id);
const records=new Map();
export function getAccountReelsSnapshot(){return [...records.values()];}
let owner,activeVault,controller,timer,epoch=0,paused=false,busy=false;
let tracked=new Set();
const interval=120000;
const format=value=>Number.isFinite(value)?value.toLocaleString():'—';
function element(tag,text) { const node=document.createElement(tag);node.textContent=text;return node; }
function render() {
  $('grid').replaceChildren();
  for (const reel of records.values()) {
    if($('account').value && reel.accountId!==$('account').value)continue;
    if($('only-tracked').checked&&!tracked.has(reel.mediaId))continue;
    const card=element('article','');
    card.className='account-reel-card';
    const label=element('label','');
    const check=document.createElement('input');check.type='checkbox';check.checked=tracked.has(reel.mediaId);
    check.setAttribute('aria-label','Track ' + (reel.caption || reel.publishedDate));
    check.onchange=()=>{
      if(check.checked) tracked.add(reel.mediaId);else tracked.delete(reel.mediaId);
      try {localStorage.setItem(owner+'-tracked',JSON.stringify([...tracked]));} catch {}
      render();
    };
    label.append(check,document.createTextNode(' Track this Reel'));
    card.append(label,element('h3',reel.caption || 'Untitled Reel'),element('p',(reel.username ? '@'+reel.username+' · ' : '')+reel.publishedDate));
    const stats=element('dl','');stats.className='account-reel-stats';
    for(const [key,name] of [['media_views','Views'],['media_reach','Reached'],['media_saved','Saves'],['media_shares','Shares']]) {
      const pair=element('div','');pair.append(element('dt',name),element('dd',format(reel.metrics?.[key])));stats.append(pair);
    }
    card.append(stats);
    const history=(reel.history || []).filter(item=>Number.isFinite(item.metrics?.media_views));
    if(history.length>=2) {
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 300 90');svg.setAttribute('role','img');svg.setAttribute('aria-label','Views over time. Exact observations in trend history below.');
      const values=history.map(item=>item.metrics.media_views),max=Math.max(...values,1),start=Date.parse(history[0].fetchedAt),span=Date.parse(history.at(-1).fetchedAt)-start || 1;
      const line=document.createElementNS(svg.namespaceURI,'polyline');line.setAttribute('points',history.map((item,i)=>`${5+(Date.parse(item.fetchedAt)-start)/span*290},${85-values[i]/max*75}`).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','3');svg.append(line);card.append(svg);
      const detail=element('details','');detail.append(element('summary','Trend history'));
      const list=element('ul','');for(const point of history.slice(-20)) list.append(element('li',new Date(point.fetchedAt).toLocaleString()+': '+format(point.metrics.media_views)+' views'));detail.append(list);card.append(detail);
    } else card.append(element('p','A trend appears after a second observation, at least 15 minutes later.'));
    card.append(element('p',reel.error || (reel.fetchedAt ? 'Windsor data from '+new Date(reel.fetchedAt).toLocaleString() : 'Waiting for insights')));
    if(/^https:\/\/(www\.)?instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(reel.permalink)) {const link=element('a','View on Instagram ↗');link.href=reel.permalink;link.target='_blank';link.rel='noopener';card.append(link);}
    $('grid').append(card);
  }
  const briefingBox=document.getElementById('account-briefing');
  const briefingText=document.getElementById('account-briefing-text');
  if(briefingBox&&briefingText){
    const summary=summarizeAccountPerformance([...records.values()]);
    briefingBox.hidden=!summary.available;
    briefingText.textContent=summary.summary;
  }
  document.dispatchEvent(new CustomEvent('cutline-account-reels-updated',{detail:[...records.values()]}));
}

function schedule(delay=interval){clearTimeout(timer);if(activeVault?.connected&&!paused&&!document.hidden)timer=setTimeout(refresh,delay);}
function accounts(){
 const selected=$('account').value;
 const values=new Map([...records.values()].map(reel=>[reel.accountId,reel.username||'Connected account']));
 $('account').replaceChildren(new Option('All connected accounts',''));
 for(const [id,name]of values)$('account').add(new Option(name,id));
 if(values.has(selected))$('account').value=selected;
}
async function refresh(){
 if(busy||paused||document.hidden||!activeVault?.connected)return;
 const run=epoch,session=activeVault;
 const abort=new AbortController();controller=abort;busy=true;clearTimeout(timer);
 $('status').textContent='Checking your connected accounts…';
 try{
  const response=await fetch('/api/instagram/live-insights',{method:'POST',headers:{'Content-Type':'application/json',Authorization:await session.auth()},body:JSON.stringify({action:'discover',days:Number($('range').value)}),signal:abort.signal});
  const data=await response.json();
  if(run!==epoch||abort.signal.aborted)return;
  if(!response.ok){if([401,403].includes(response.status))paused=true;throw Error(data.error||'Could not load Reels.');}
  if(data.status==='pending'){$('status').textContent='Windsor is preparing your library. Checking again shortly; saved reports remain visible.';return;}
  const first=localStorage.getItem(owner+'-tracked')===null;
  const next=new Map();let cacheFailed=false;
  for(const reel of data.reels){
   const previous=records.get(reel.mediaId);
   const latest=previous?.fetchedAt && (!reel.fetchedAt||previous.fetchedAt>reel.fetchedAt)?{...reel,...previous}:reel;
   const record={...latest,history:accumulateHistory(previous?.history,latest)};
   next.set(reel.mediaId,record);
   if(first&&tracked.size<6)tracked.add(reel.mediaId);
   await savePublishedReel(record,owner).catch(()=>{cacheFailed=true;});
   if(run!==epoch||abort.signal.aborted)return;
  }
  records.clear();for(const [id,reel]of next)records.set(id,reel);
  try{localStorage.setItem(owner+'-tracked',JSON.stringify([...tracked]));}catch{cacheFailed=true;}
  accounts();render();
  $('status').textContent=data.reels.length+(data.reels.length===1?' Reel':' Reels')+' found in the last '+data.days+' days. Checked '+new Date(data.checkedAt).toLocaleTimeString()+'.'+(data.truncated?' Showing the newest 500. Choose a smaller date range for a complete list.':'')+(cacheFailed?' Device storage unavailable; this session still works.':'');
 }catch(error){if(run===epoch&&!abort.signal.aborted)$('status').textContent=error.message;}
 finally{if(run===epoch){busy=false;schedule();}}
}
async function activate(session){
 epoch++;const run=epoch;controller?.abort();clearTimeout(timer);busy=false;paused=false;
 activeVault=session;records.clear();tracked.clear();$('grid').replaceChildren();
 for(const id of ['load','refresh','pause'])$(id).hidden=!session?.connected;
 $('connect').hidden=!!session?.connected;
 $('pause').textContent='Pause updates';
 if(!session?.connected){$('status').textContent=session?'Save your Windsor connection once in the vault below to find your Reels automatically.':'Sign in with Google or GitHub to open your Reel library.';return;}
 owner=session.owner;
 try{tracked=new Set(JSON.parse(localStorage.getItem(owner+'-tracked')||'[]'));}catch{}
 const cached=await listPublishedReels(owner).catch(()=>[]);
 if(run!==epoch)return;
 const since=Date.now()-Number($('range').value)*86400000;
 for(const reel of cached)if(reel.source==='windsor'&&Date.parse(reel.publishedDate)>=since)records.set(reel.mediaId,reel);
 accounts();render();refresh();
}
$('load').onclick=$('refresh').onclick=()=>{paused=false;$('pause').textContent='Pause updates';refresh();};
$('range').onchange=()=>{activate(activeVault);};
$('account').onchange=$('only-tracked').onchange=render;
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume updates':'Pause updates';if(paused){clearTimeout(timer);controller?.abort();$('status').textContent='Updates paused.';}else refresh();};
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);controller?.abort();}else refresh();});
document.addEventListener('cutline-vault-change',({detail})=>activate(detail).catch(error=>$('status').textContent=error.message));
if(vault)activate(vault).catch(error=>$('status').textContent=error.message);
