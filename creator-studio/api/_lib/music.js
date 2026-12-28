import {respond, readJsonBody, postFromSameOrigin} from './instagram.js';
import {openAccount} from './instagram-connections.js';
import {VaultError} from './vault.js';
import {fastCatalogSearch, fastDeezerFullSearch, isAllowedPreviewUrl, isAllowedSourceUrl} from '../../music-catalog.js';

const musicServices=new Set(['soundcloud','qobuz','tidal','deezer','amazon','yandex','grilledcheese']);
function searchInput(body) {
  const query=String(body?.query || '').trim().replace(/\s+/g,' ');
  const service=String(body?.service || 'soundcloud').toLowerCase();
  if(!query || query.length>100 || !musicServices.has(service)) throw Error('Enter a song or artist and choose a supported music source.');
  return {query,service,fullTrack:body.fullTrack===true};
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
    ...(isAllowedSourceUrl(track.url) ? {url: track.url} : {}),
  })).filter(track=>/^[a-f0-9-]{36}$/.test(track.id)&&track.title):[];
}

export function readySearchStatus(result) {
  return {state:'ready',kind:'search',tracks:safeTracks(result)};
}

function sanitizeFastTracks(tracks) {
  return tracks.slice(0, 12).map(t => ({
    id: t.id,
    title: t.title,
    artist: t.artist,
    previewUrl: isAllowedPreviewUrl(t.previewUrl) ? t.previewUrl : '',
    previewOnly: true,
  })).filter(t => t.previewUrl);
}

async function probeWorker(config) {
  if (!config) return {workerReachable: false, workerReady: false, workerMode: null, workerFeatures: []};
  try {
    const res = await fetch(config.url + '/status', {
      headers: {Authorization: `Bearer ${config.token}`},
      redirect: 'error',
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return {workerReachable: false, workerReady: false, workerMode: null, workerFeatures: []};
    const data = await res.json().catch(() => ({}));
    return {
      workerReachable: true,
      workerMode: data.mode || 'local',
      workerReady: data.mode === 'brightdata' ? Boolean(data.configured) : Boolean(data.ready),
      workerNeedsVerification: Boolean(data.needsVerification),
      workerFeatures: Array.isArray(data.features) ? data.features : [],
    };
  } catch {
    return {workerReachable: false, workerReady: false, workerMode: null, workerFeatures: []};
  }
}

export async function fetchWorker(config, path, {method = 'GET', body, timeoutMs = 10000, fetchImpl = globalThis.fetch} = {}) {
  const attempts = method === 'GET' ? 2 : 1;
  let lastError;
  for (let i = 0; i < attempts; i++) {
    try {
      const upstream = await fetchImpl(config.url + path, {
        method,
        headers: {Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json'},
        body: method === 'POST' ? JSON.stringify(body) : undefined,
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
      });
      const result = await upstream.json().catch(() => ({}));
      return {upstream, result};
    } catch (error) {
      lastError = error;
    }
  }
  const err = Error(lastError?.name === 'TimeoutError' ? 'Music worker request timed out.' : 'Music worker connection hiccup. Retrying…');
  err.status = 502;
  throw err;
}

export default async function handler(req,res) {
  const config=workerConfig();
  if (req.method==='GET') {
    const wantsProbe = new URL(req.url || '/', 'http://localhost').searchParams.get('probe') === '1';
    if (!wantsProbe) return respond(res,200,{configured:true, fastCatalog:true, workerConfigured:Boolean(config)});
    const status = await probeWorker(config);
    return respond(res,200,{configured:true, fastCatalog:true, workerConfigured:Boolean(config), ...status});
  }
  if (req.method!=='POST') return respond(res,405,{error:'Use GET or POST.'},{Allow:'GET, POST'});
  if (!sameOrigin(req)) return respond(res,403,{error:'Cross-origin music requests are not allowed.'});
  try {
    await openAccount(req);
    const body=await readJsonBody(req,4096);
    const action=body?.action;

    if (action === 'stream') {
      const previewUrl = String(body?.previewUrl || '');
      if (!isAllowedPreviewUrl(previewUrl)) throw Error('Unsupported preview audio source.');
      const audioRes = await fetch(previewUrl, {redirect: 'error', signal: AbortSignal.timeout(10000)});
      if (!audioRes.ok) throw Error('Preview audio is temporarily unavailable.');
      const bytes = Buffer.from(await audioRes.arrayBuffer());
      if (!bytes.length || bytes.length > 10_000_000) throw Error('Invalid preview audio size.');
      const ct = audioRes.headers.get('content-type') || 'audio/mp4';
      res.writeHead(200, {'Content-Type': ct, 'Content-Length': bytes.length, 'Cache-Control': 'no-store'});
      return res.end(bytes);
    }

    if (action === 'cancel') {
      if (typeof body?.jobId !== 'string' || !/^[a-f0-9-]{36}$/.test(body.jobId)) {
        return respond(res, 200, {cancelled: false});
      }
      if (config) {
        await fetch(config.url + '/cancel/' + body.jobId, {
          method: 'POST',
          headers: {Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json'},
          redirect: 'error',
          signal: AbortSignal.timeout(3000),
        }).catch(() => {});
      }
      return respond(res, 200, {cancelled: true});
    }

    if (action === 'fastFallback') {
      const query = String(body?.query || '').trim().slice(0, 100);
      const fastTracks = sanitizeFastTracks(await fastCatalogSearch(query).catch(() => []));
      if (!fastTracks.length) throw Error('No preview tracks found for this query.');
      return respond(res, 200, {state: 'ready', kind: 'search', tracks: fastTracks});
    }

    if (action === 'search') {
      const input = searchInput(body);
      // Popular songs are 30-second previews straight from Deezer/iTunes; full
      // songs come from the royalty-free library in the browser
      // (music-library.js). Neither goes through the Lucida worker any more.
      if (!input.fullTrack) {
        const fastTracks = sanitizeFastTracks(await fastCatalogSearch(input.query).catch(() => []));
        return respond(res, 200, {state: 'ready', kind: 'search', tracks: fastTracks});
      }
      if (process.env.CUTLINE_LUCIDA_FULL_SONGS !== '1') {
        return respond(res, 410, {error: 'Full songs now come from the royalty-free library. Pick "Full songs · royalty-free" or upload your own audio.'});
      }
      if (input.service === 'deezer') {
        const deezerTracks = await fastDeezerFullSearch(input.query).catch(() => []);
        if (deezerTracks.length) {
          return respond(res, 200, {state: 'ready', kind: 'search', tracks: deezerTracks});
        }
      }
      if (!config) {
        if (input.fullTrack) return respond(res, 503, {error: 'Full-song search needs the connected music worker. Upload your audio or choose short previews.'});
        return respond(res, 200, {state: 'ready', kind: 'search', tracks: []});
      }
      try {
        const workerRes = await fetch(config.url + '/search', {
          method: 'POST',
          headers: {Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json'},
          body: JSON.stringify({...input, limit: 12}),
          redirect: 'error',
          signal: AbortSignal.timeout(4000),
        });
        const result = await workerRes.json().catch(() => ({}));
        if (!workerRes.ok || !/^[a-f0-9-]{36}$/.test(result.jobId || '')) {
          throw Error(result?.error || 'Full-song search is unavailable. Please retry or upload your audio.');
        }
        return respond(res, 202, {jobId: result.jobId});
      } catch (error) {
        if (input.fullTrack) throw error;
        return respond(res, 200, {state: 'ready', kind: 'search', tracks: []});
      }
    }

    if (!config) return respond(res,503,{error:'Lucida music worker is not connected yet. Choose a preview track or studio beat bed.'});

    let path, payload, method='POST';
    if (action==='prepare') {
      if (process.env.CUTLINE_LUCIDA_FULL_SONGS !== '1') {
        return respond(res, 410, {error: 'Full songs now come from the royalty-free library. Pick "Full songs · royalty-free" or upload your own audio.'});
      }
      if (typeof body?.id!=='string' || !/^[a-f0-9-]{36}$/.test(body.id)) throw Error('Select a track from the search results.');
      path='/prepare';
      payload={
        id:body.id,
        duration:clipSeconds(body.duration),
        fullTrack:body.fullTrack===true,
        ...(isAllowedSourceUrl(body?.url) ? {
          url: String(body.url).trim(),
          title: String(body?.title || '').trim().slice(0, 160),
          artist: String(body?.artist || '').trim().slice(0, 120),
        } : {}),
      };
    } else if (action==='status') {
      if (typeof body?.jobId!=='string' || !/^[a-f0-9-]{36}$/.test(body.jobId)) throw Error('Invalid music job.');
      path='/jobs/'+body.jobId;
      method='GET';
    } else throw Error('Choose search, prepare, status, cancel, stream, or fastFallback.');
    const {upstream, result} = await fetchWorker(config, path, {method, body: payload, timeoutMs: 12000});
    if (!upstream.ok) {
      const workerErr = result?.error || 'Music worker unavailable.';
      if (action === 'prepare' && payload.url && /search for the track again/i.test(workerErr)) {
        return respond(res, 503, {error: 'Full-song worker needs redeploy to prepare direct Deezer tracks. Redeploy music-worker on Railway or use Short previews (<1s, instant).'});
      }
      return respond(res,upstream.status>=500?502:upstream.status,{error:workerErr});
    }
    if (action==='prepare') {
      if(!/^[a-f0-9-]{36}$/.test(result.jobId || '')) throw Error('Music worker returned an invalid job.');
      return respond(res,202,{jobId:result.jobId});
    }
    if(result.state==='preparing' || result.state==='searching') {
      const stage = ['connecting','loading','retrying','downloading','converting'].includes(result.stage) ? result.stage : undefined;
      return respond(res,200,stage ? {state:result.state,stage} : {state:result.state});
    }
    if(result.state==='failed') return respond(res,200,{state:'failed',error:String(result.error || 'Could not prepare track.').slice(0,200)});
    if(result.state!=='ready') throw Error('Music worker returned an invalid status.');
    if(result.kind==='search') return respond(res,200,readySearchStatus(result));
    return respond(res,200,readyMusicStatus(result,config.url));
  } catch(error) {
    if (error instanceof VaultError) return respond(res,error.status,{error:error.message});
    return respond(res,error?.status || 400,{error:error?.message || 'Could not prepare music.'});
  }
}
