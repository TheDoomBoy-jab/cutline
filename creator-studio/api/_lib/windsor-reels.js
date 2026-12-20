import {respond} from './instagram.js';
import {getWindsorKey,VaultError} from './vault.js';
export const ALL_TIME_FROM='2020-08-01';
const metrics=['media_views','media_reach','media_saved','media_shares'];
export const discoveryFields=['account_id','user_name','media_id','media_caption','media_permalink','media_thumbnail_url','media_type','media_product_type','timestamp','data_fetched_at',...metrics];
function utc(value) {
  if(typeof value!=='string')return null;
  const normalized=/[zZ]$|[+-]\d{2}:?\d{2}$/.test(value)?value:value+'Z';
  const time=Date.parse(normalized);return Number.isFinite(time)?new Date(time).toISOString():null;
}
export function normalizeReels(rows) {
  const records=new Map();
  for(const row of rows) {
    const mediaId=String(row?.media_id||'');
    if(!/^\d{8,24}$/.test(mediaId))continue;
    const permalink=typeof row.media_permalink==='string'&&/^https:\/\/(www\.)?instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(row.media_permalink)?row.media_permalink:'';
    if(!['REEL','REELS'].includes(String(row.media_type).toUpperCase())&&String(row.media_product_type).toUpperCase()!=='REELS'&&!permalink.includes('/reel/'))continue;
    const fetchedAt=utc(row.data_fetched_at),published=utc(row.timestamp);
    const thumbnailUrl=typeof row.media_thumbnail_url==='string'&&/^https:\/\/.+/.test(row.media_thumbnail_url)?row.media_thumbnail_url.slice(0,1000):'';
    const reel={mediaId,accountId:String(row.account_id||''),username:String(row.user_name||''),caption:String(row.media_caption||'').slice(0,2200),permalink,thumbnailUrl,publishedDate:published?.slice(0,10)||'',
      fetchedAt,metrics:Object.fromEntries(metrics.map(field=>[field,Number.isFinite(row[field])&&row[field]>=0?row[field]:null])),source:'windsor'};
    const key=reel.accountId+':'+mediaId,previous=records.get(key);
    if(!previous||(fetchedAt||'')>=(previous.fetchedAt||''))records.set(key,reel);
  }
  return [...records.values()].sort((a,b)=>b.publishedDate.localeCompare(a.publishedDate));
}
export default async function handler(req,res) {
  if(req.method!=='POST')return respond(res,405,{error:'Use POST.'},{Allow:'POST'});
  try {
    const key=await getWindsorKey(req);
    if(!key)return respond(res,401,{error:'Connect Windsor in your vault first.'});
    const days=req.body?.days??30;
    if(![30,90,365,'all'].includes(days))return respond(res,400,{error:'Choose 30, 90 or 365 days, or all time.'});
    const url=new URL('https://connectors.windsor.ai/instagram');
    // "all": every Reel since Instagram launched Reels (Aug 2020), not just recent ones.
    const range=days==='all'?{date_from:ALL_TIME_FROM,date_to:new Date().toISOString().slice(0,10)}:{date_preset:`last_${days}dT`};
    url.search=new URLSearchParams({api_key:key,fields:discoveryFields.join(','),...range}).toString();
    const upstream=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(days==='all'?25000:12000)});
    if([401,403].includes(upstream.status))return respond(res,403,{error:'Windsor access needs attention. Check your saved connection.'});
    if(upstream.status===429)return respond(res,429,{error:'Windsor is busy. Automatic checking will retry later.'},{'Retry-After':'120'});
    if(!upstream.ok)return respond(res,502,{error:'Windsor could not return the Reel library.'});
    const body=await upstream.json();
    if(body.status==='pending')return respond(res,202,{status:'pending'});
    if(!Array.isArray(body.data))return respond(res,502,{error:'Windsor did not return a report.'});
    const reels=normalizeReels(body.data);
    return respond(res,200,{status:'ready',reels:reels.slice(0,500),truncated:reels.length>500,checkedAt:new Date().toISOString(),days});
  }catch(error){return respond(res,error instanceof VaultError?error.status:502,{error:error instanceof VaultError?error.message:'Could not reach Windsor. Try again shortly.'});}
}
