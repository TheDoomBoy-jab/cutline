import {isPublicHttpsUrl, readJsonBody, respond} from '../_lib/instagram.js';
import {getWindsorKey, VaultError} from '../_lib/vault.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return respond(res, 405, {error:'Use POST.'}, {Allow:'POST'});
  let key;
  try { key = await getWindsorKey(req); }
  catch (error) {
    return respond(res, error instanceof VaultError ? error.status : 502, {error:error instanceof VaultError ? error.message : 'Vault unavailable.'});
  }
  if (!key) return respond(res, 401, {error:'Enter a Windsor API key.'});

  let body;
  try { body = await readJsonBody(req); }
  catch { return respond(res, 400, {error:'Invalid publish request.'}); }
  const {confirmed, account, videoUrl, caption, shareToFeed} = body ?? {};
  if (confirmed !== true || typeof account !== 'string' || !/^\d{8,24}$/.test(account) ||
      typeof videoUrl !== 'string' || videoUrl.length > 2083 || !isPublicHttpsUrl(videoUrl) ||
      typeof caption !== 'string' || caption.length > 2200 || typeof shareToFeed !== 'boolean') {
    return respond(res, 400, {error:'Review the account, video, caption and feed setting before publishing.'});
  }

  const url = new URL('https://connectors.windsor.ai/instagram/actions');
  url.searchParams.set('api_key', key);
  let submitted = false;
  try {
    const supported = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(8000)});
    if ([401,403].includes(supported.status)) return respond(res, 403, {error:'Windsor denied access. Check your key and write permissions.'});
    if (!supported.ok) return respond(res, 502, {error:'Could not check Windsor publishing access.'});
    const catalog = await supported.json();
    if (!(Array.isArray(catalog) ? catalog : catalog.actions)?.some(action => action.id === 'create_video_post')) {
      return respond(res, 403, {error:'Reel publishing is unavailable. Check Windsor write permissions.'});
    }
    submitted = true;
    const upstream = await fetch(url, {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(55000),
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({account, action:'create_video_post', params:{
        video_url:videoUrl, caption, share_to_feed:shareToFeed,
      }}),
    });
    if ([401,403].includes(upstream.status)) return respond(res, 403, {error:'Windsor denied publishing. Check your account and write permissions.'});
    if (!upstream.ok) throw Error('Unconfirmed');
    const data = await upstream.json();
    const receipt = data.result ?? data;
    const mediaId = typeof receipt === 'string'
      ? receipt.match(/Published video post[^\n]*Media id:\s*(\d{8,24})\./i)?.[1]
      : receipt.media_id ?? receipt.mediaId;
    if (typeof mediaId !== 'string' || !/^\d{8,24}$/.test(mediaId)) throw Error('Missing receipt');
    return respond(res, 200, {mediaId, publishedDate:new Date().toISOString().slice(0,10), caption});
  } catch {
    return respond(res, 502, {error:submitted
      ? 'Publication could not be confirmed. Check Instagram before submitting again.'
      : 'Could not check Windsor publishing access.'});
  }
}
