import {instagramAccount} from './instagram-account-session.js';
import {listPublishedReels,savePublishedReel,clearPublishedReels} from './published-reels.js';
import {accumulateHistory} from './reel-metrics.js';

const $ = id => document.getElementById('account-reels-' + id);
const records = new Map();
let account,owner,after,timer,busy=false,paused=false,controller;
let tracked = new Set();
const interval = 120000;
const format = value => Number.isFinite(value) ? value.toLocaleString() : '—';
function element(tag,text) { const node=document.createElement(tag);node.textContent=text;return node; }
function render() {
  $('grid').replaceChildren();
  for (const reel of records.values()) {
    const card=element('article','');
    card.className='account-reel-card';
    const label=element('label','');
    const check=document.createElement('input');check.type='checkbox';check.checked=tracked.has(reel.mediaId);
    check.setAttribute('aria-label','Track ' + (reel.caption || reel.publishedDate));
    check.onchange=()=>{
      if(check.checked) tracked.add(reel.mediaId);else tracked.delete(reel.mediaId);
      try {localStorage.setItem(owner+'-tracked',JSON.stringify([...tracked]));} catch {}
      if(!busy&&!paused) refresh();
    };
    label.append(check,document.createTextNode(' Track this Reel'));
    card.append(label,element('h3',reel.caption || 'Untitled Reel'),element('p',reel.publishedDate));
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
    card.append(element('p',reel.error || (reel.fetchedAt ? 'Updated '+new Date(reel.fetchedAt).toLocaleString() : 'Waiting for insights')));
    if(/^https:\/\/(www\.)?instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(reel.permalink)) {const link=element('a','View on Instagram ↗');link.href=reel.permalink;link.target='_blank';link.rel='noopener';card.append(link);}
    $('grid').append(card);
  }
}
async function call(url,options={}) {
  const response=await fetch(url,{...options,cache:'no-store',signal:controller?.signal});
  const data=await response.json();
  if(!response.ok) {if([401,403].includes(response.status)) {paused=true;$('connect').hidden=false;}throw Error(data.error || 'Could not load Reels.');}
  return data;
}
function schedule() {clearTimeout(timer);if(!paused&&!document.hidden)timer=setTimeout(refresh,interval);}
async function load(more=false) {
  if(busy)return;
  busy=true;controller=new AbortController();$('status').textContent='Finding your Reels…';
  try {
    const data=await call('/api/instagram/account-reels'+(more&&after?'?after='+encodeURIComponent(after):''));
    if(controller.signal.aborted)return;
    for(const reel of data.reels) {
      records.set(reel.mediaId,{...records.get(reel.mediaId),...reel,ticketAt:Date.now()});
      if(tracked.size<6&&!sessionStorage.getItem(owner+'-discovered'))tracked.add(reel.mediaId);
    }
    sessionStorage.setItem(owner+'-discovered','1');
    localStorage.setItem(owner+'-tracked',JSON.stringify([...tracked]));
    after=data.after;$('more').hidden=!after;
    $('status').textContent=records.size+' Reels loaded for @'+account.username+'.';render();
  } catch(error) {if(!controller.signal.aborted)$('status').textContent=error.message;}
  finally {busy=false;}
  if(!paused&&!document.hidden)refresh();
}
async function refresh() {
  if(busy||paused||document.hidden)return;
  busy=true;controller=new AbortController();clearTimeout(timer);
  let failures=0;
  try {
    const latest=await call('/api/instagram/account-reels');
    if(controller.signal.aborted)return;
    for(const reel of latest.reels)records.set(reel.mediaId,{...records.get(reel.mediaId),...reel});
    const selected=[...records.values()].filter(reel=>tracked.has(reel.mediaId)&&reel.ticket);

    for(let i=0;i<selected.length;i+=12) {
      const chunk=selected.slice(i,i+12);
      
      const data=await call('/api/instagram/account-reels',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tickets:chunk.map(reel=>reel.ticket)})});
      if(controller.signal.aborted)return;
      for(const report of data.reports) {
        const reel=records.get(report.mediaId);if(!reel)continue;
        if(report.status!=='ready'){reel.error=report.error || 'Instagram has not returned insights yet.';failures++;continue;}
        Object.assign(reel,report,{error:undefined,history:accumulateHistory(reel.history,report)});
        const {ticket,ticketAt,...snapshot}=reel;
        await savePublishedReel(snapshot,owner).catch(()=>{$('status').textContent='This browser could not save trend history.';});
      }
      render();
    }
    $('status').textContent=selected.length ? `Following ${selected.length} Reels for @${account.username}. ${failures ? failures+' reports are unavailable; previous snapshots are retained.' : 'Updated '+new Date().toLocaleTimeString()+'.'}` : 'Select the Reels you want to track.';
  } catch(error) {if(!controller.signal.aborted)$('status').textContent=error.message;}
  finally {busy=false;schedule();}
}
$('load').onclick=()=>{paused=false;load();};$('more').onclick=()=>load(true);$('refresh').onclick=()=>{paused=false;refresh();};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume updates':'Pause updates';if(paused){clearTimeout(timer);controller?.abort();$('status').textContent='Updates paused.';}else refresh();};
$('disconnect').onclick=async()=>{
  paused=true;clearTimeout(timer);controller?.abort();
  try {const response=await fetch('/api/instagram/disconnect',{method:'POST'});if(!response.ok)throw Error('Could not disconnect. Please retry.');await clearPublishedReels(owner).catch(()=>{});localStorage.removeItem(owner+'-tracked');location.reload();}
  catch(error){$('status').textContent=error.message;}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);controller?.abort();}else if(account?.connected&&!document.getElementById('studio-workspace').hidden)refresh();});
async function initialize() {
  paused=false;
  account=await instagramAccount;
  $('connect').hidden=!account.configured;
  $('connect').textContent=account.connected?'Reconnect Instagram':'Connect Instagram';
  if(!account.connected){$('status').textContent=account.configured?'Connect your Creator or Business account to load your Reels.':'Instagram connection is awaiting Meta app setup. Your existing Windsor tracker remains available below.';return;}
  owner='instagram-'+account.userId;
  try{tracked=new Set(JSON.parse(localStorage.getItem(owner+'-tracked')||'[]'));}catch{}
  for(const reel of await listPublishedReels(owner).catch(()=>[]))records.set(reel.mediaId,reel);
  for(const id of ['load','refresh','pause','disconnect'])$(id).hidden=false;
  render();await load();
}
// Do not reveal or fetch account data while a cloud-vault MFA challenge is active.
let started=false;
new MutationObserver(()=>{if(!started&&!document.getElementById('studio-workspace').hidden){started=true;initialize().catch(error=>$('status').textContent=error.message);}else if(document.getElementById('studio-workspace').hidden){paused=true;started=false;clearTimeout(timer);controller?.abort();records.clear();$('grid').replaceChildren();}}).observe(document.getElementById('studio-workspace'),{attributes:true,attributeFilter:['hidden']});
if(!document.getElementById('studio-workspace').hidden){started=true;initialize().catch(error=>$('status').textContent=error.message);}
