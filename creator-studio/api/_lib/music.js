import {respond, readJsonBody, postFromSameOrigin} from './instagram.js';
import {openVault, VaultError} from './vault.js';

const musicServices=new Set(['soundcloud','qobuz','tidal','deezer','amazon','yandex','grilledcheese']);
function searchInput(body) {
  const query=String(body?.query || '').trim().replace(/\s+/g,' ');
  const service=String(body?.service || 'soundcloud').toLowerCase();
  if(!query || query.length>100 || !musicServices.has(service)) throw Error('Enter a song or artist and choose a supported music source.');
  return {query,service};
}
function clipSeconds(value) {
  const seconds=Number(value);
  if(!Number.isFinite(seconds) || seconds<3 || seconds>180) throw Error('Load a video between 3 seconds and 3 minutes first.');
  return Math.ceil(seconds);
}

function workerConfig(env=process.env) {
  const token=env.CUTLINE_MUSIC_WORKER_TOKEN || '';
  let url;
  try { url=new URL(env.CUTLINE_MUSIC_WORKER_URL || ''); } catch { return null; }
  if (token.length<32 || url.username || url.password || url.search || url.hash ||
      (url.protocol!=='https:' && !(url.protocol==='http:' && ['localhost','127.0.0.1'].includes(url.hostname)))) return null;
  return {url:url.href.replace(/\/$/,''),token};
}

function sameOrigin(req) {
  const host=req.headers['x-forwarded-host'] || req.headers.host;
  const proto=req.headers['x-forwarded-proto'] || (host?.startsWith('localhost')?'http':'https');
  return Boolean(host) && postFromSameOrigin(req,{origin:`${proto}://${host}`});
}

export function readyMusicStatus(result, workerUrl) {
  const downloadUrl=new URL(result.downloadUrl || '',workerUrl);
  const worker=new URL(workerUrl);
  if (downloadUrl.origin!==worker.origin || !/^\/clips\/[A-Za-z0-9_-]{43}$/.test(downloadUrl.pathname))
    throw Error('Music worker returned an invalid clip URL.');
  return {state:'ready',downloadUrl:downloadUrl.href,title:String(result.title || '').slice(0,160),
    artist:String(result.artist || '').slice(0,120),bytes:Number(result.bytes)||0,previewOnly:result.previewOnly===true};
}

function safeTracks(result) {
  return Array.isArray(result.tracks)?result.tracks.slice(0,12).map(track=>({
    id:String(track.id || ''),title:String(track.title || '').slice(0,160),artist:String(track.artist || '').slice(0,120),
    previewOnly:track.previewOnly===true,
  })).filter(track=>/^[a-f0-9-]{36}$/.test(track.id)&&track.title):[];
}

export function readySearchStatus(result) {
  return {state:'ready',kind:'search',tracks:safeTracks(result)};
}

export default async function handler(req,res) {
  const config=workerConfig();
  if (req.method==='GET') return respond(res,200,{configured:Boolean(config)});
  if (req.method!=='POST') return respond(res,405,{error:'Use GET or POST.'},{Allow:'GET, POST'});
  if (!sameOrigin(req)) return respond(res,403,{error:'Cross-origin music requests are not allowed.'});
  if (!config) return respond(res,503,{error:'Lucida music worker is not connected yet.'});
  try {
    await openVault(req);
    const body=await readJsonBody(req,4096);
    const action=body?.action;
    let path, payload, method='POST';
    if (action==='search') {
      path='/search';
      payload={...searchInput(body),limit:12};
    } else if (action==='prepare') {
      if (typeof body?.id!=='string' || !/^[a-f0-9-]{36}$/.test(body.id)) throw Error('Select a track from the search results.');
      path='/prepare';
      payload={id:body.id,duration:clipSeconds(body.duration)};
    } else if (action==='status') {
      if (typeof body?.jobId!=='string' || !/^[a-f0-9-]{36}$/.test(body.jobId)) throw Error('Invalid music job.');
      path='/jobs/'+body.jobId;
      method='GET';
    } else throw Error('Choose search, prepare, or status.');
    const upstream=await fetch(config.url+path,{
      method,headers:{Authorization:`Bearer ${config.token}`,'Content-Type':'application/json'},
      body:method==='POST'?JSON.stringify(payload):undefined,redirect:'error',signal:AbortSignal.timeout(10000),
    });
    const result=await upstream.json();
    if (!upstream.ok) return respond(res,upstream.status>=500?502:upstream.status,{error:result?.error || 'Music worker unavailable.'});
    if (action==='search') {
      if(!/^[a-f0-9-]{36}$/.test(result.jobId || '')) throw Error('Music worker returned an invalid search job.');
      return respond(res,202,{jobId:result.jobId});
    }
    if (action==='prepare') {
      if(!/^[a-f0-9-]{36}$/.test(result.jobId || '')) throw Error('Music worker returned an invalid job.');
      return respond(res,202,{jobId:result.jobId});
    }
    if(result.state==='preparing' || result.state==='searching') return respond(res,200,{state:result.state});
    if(result.state==='failed') return respond(res,200,{state:'failed',error:String(result.error || 'Could not prepare track.').slice(0,200)});
    if(result.state!=='ready') throw Error('Music worker returned an invalid status.');
    if(result.kind==='search') return respond(res,200,readySearchStatus(result));
    return respond(res,200,readyMusicStatus(result,config.url));
  } catch(error) {
    if (error instanceof VaultError) return respond(res,error.status,{error:error.message});
    return respond(res,400,{error:error?.message || 'Could not prepare music.'});
  }
}
