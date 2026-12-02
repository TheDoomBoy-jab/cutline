import {respond, readJsonBody} from './_lib/instagram.js';
import {openVault, vaultConfig, VaultError} from './_lib/vault.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const config = vaultConfig();
    if (!config) return respond(res, 200, {configured:false});
    try {
      const settings = await fetch(config.url + '/auth/v1/settings', {
        headers:{apikey:config.publishableKey}, redirect:'error', signal:AbortSignal.timeout(5000),
      });
      if (!settings.ok) throw Error('Auth settings unavailable');
      const {external,disable_signup} = await settings.json();
      const providers = ['google', 'github'].filter(provider => external?.[provider] === true);
      return respond(res, 200, providers.length
        ? {url:config.url, publishableKey:config.publishableKey, providers, allowSignup:disable_signup!==true}
        : {configured:false});
    } catch {
      return respond(res, 503, {error:'Could not check vault sign-in.'});
    }
  }
  if (req.method !== 'POST') return respond(res, 405, {error:'Use GET or POST.'}, {Allow:'GET, POST'});
  let body;
  try { body = await readJsonBody(req); }
  catch { return respond(res, 400, {error:'Invalid vault request.'}); }
  try {
    const vault = await openVault(req);
    if (body?.action === 'status') return respond(res, 200, {connected:Boolean(await vault.getKey())});
    if (body?.action === 'disconnect') {
      await vault.clearKey();
      return respond(res, 200, {connected:false});
    }
    if (body?.action !== 'connect' || typeof body.key !== 'string' || !/^[\x21-\x7e]{8,256}$/.test(body.key)) {
      return respond(res, 400, {error:'Enter a Windsor API key.'});
    }
    const url = new URL('https://connectors.windsor.ai/instagram');
    url.search = new URLSearchParams({api_key:body.key, fields:'account_name', date_preset:'last_1dT'}).toString();
    const check = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(12000)});
    if ([401,403].includes(check.status)) return respond(res, 403, {error:'Windsor denied access. Check your API key and Instagram connection.'});
    if (!check.ok || !Array.isArray((await check.json()).data)) return respond(res, 502, {error:'Could not verify your Windsor connection.'});
    await vault.setKey(body.key);
    return respond(res, 200, {connected:true});
  } catch (error) {
    return respond(res, error instanceof VaultError ? error.status : 502, {
      error:error instanceof VaultError ? error.message : 'Vault temporarily unavailable.',
    });
  }
}
