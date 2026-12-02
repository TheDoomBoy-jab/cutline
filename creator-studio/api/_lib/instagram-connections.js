import {
  authorizeUrl, configFromEnv, cookieValue, equalState, exchangeInstagramCode,
  INSIGHTS_SCOPE, postFromSameOrigin, randomState, readJsonBody, redirect, respond, seal, unseal,
} from './instagram.js';
import {reelStore} from './reel-store.js';
import {openVault, VaultError} from './vault.js';

const stateName = '__Host-cutline-ig-vault-state';
const stateCookie = (value, age) => stateName + '=' + value + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + age;
export const isInstagramId = id => typeof id === 'string' && /^\d{1,30}$/.test(id);

export function directConfig(env = process.env) {
  const explicit = env.CUTLINE_DIRECT_INSTAGRAM_APP_ID || env.CUTLINE_DIRECT_INSTAGRAM_APP_SECRET;
  if (!explicit && env.CUTLINE_INSTAGRAM_LOGIN === 'facebook') return null;
  return configFromEnv({
    ...env, CUTLINE_INSTAGRAM_LOGIN:'instagram',
    ...(explicit ? {CUTLINE_INSTAGRAM_APP_ID:env.CUTLINE_DIRECT_INSTAGRAM_APP_ID,
      CUTLINE_INSTAGRAM_APP_SECRET:env.CUTLINE_DIRECT_INSTAGRAM_APP_SECRET} : {}),
  });
}

export function isDirectCallback(req) {
  try {return new URL(req.url || '/', 'https://cutline.invalid').searchParams.get('state')?.startsWith('vault.');}
  catch {return false;}
}

export async function completeDirectConnection(req, res) {
  const config = directConfig();
  if (!config) return respond(res,503,{error:'Instagram connection is awaiting setup.'});
  const url = new URL(req.url,config.origin);
  const pending = unseal(cookieValue(req,stateName),config.key);
  const back = (result,clear = true) => redirect(res,
    config.origin + '/?instagramConnection=' + result + '#account-reels',clear ? [stateCookie('',0)] : []);
  if (!pending?.owner || pending.expiresAt <= Date.now() || !equalState(pending.state,url.searchParams.get('state'))) return back('expired',false);
  if (url.searchParams.has('error')) return back('cancelled');
  const code = url.searchParams.get('code');
  if (!code || code.length > 4096) return back('failed');
  try {
    const login = await exchangeInstagramCode(config, code);
    if (!isInstagramId(login.userId) || !login.permissions.includes(INSIGHTS_SCOPE)) return back('permission');
    const connection = {owner:pending.owner,accountId:login.userId,username:login.username,
      token:login.token,expiresAt:Date.now()+login.expiry*1000,permissions:login.permissions};
    const store = reelStore();
    if (!store) return back('failed');
    const saved = await store.saveInstagram(pending.owner,login.userId,seal(connection,config.key));
    return back(saved ? 'connected' : 'limit');
  } catch {
    return back('failed');
  }
}

export async function directConnection(req,res,{action,accountId}) {
  try {
    const {owner} = await openVault(req);
    const config = directConfig();
    const store = config && reelStore();
    if (action === 'connections' && req.method === 'GET') {
      const values = store ? await store.listInstagram(owner) : [];
      const accounts = values.map(value => unseal(value,config.key))
        .filter(entry => entry?.owner === owner && isInstagramId(entry.accountId))
        .map(({accountId,username,expiresAt}) => ({accountId,username,connected:expiresAt>Date.now()}));
      return respond(res,200,{configured:Boolean(store),accounts});
    }
    if (!store) return respond(res,503,{error:'Instagram connection is awaiting Meta app setup.'});
    if (action === 'connections') {
      if (!postFromSameOrigin(req,config)) return respond(res,403,{error:'Request not allowed.'});
      const body = await readJsonBody(req);
      if (body?.action === 'disconnect' && isInstagramId(body.accountId)) {
        await store.removeInstagram(owner,body.accountId);
        return respond(res,200,{disconnected:true});
      }
      if (body?.action !== 'connect') return respond(res,400,{error:'Choose an account action.'});
      const state = 'vault.' + randomState();
      const token = seal({owner,state,expiresAt:Date.now()+600000},config.key);
      const url = new URL(authorizeUrl(config,state));
      // Discover and read only. Publishing uses its own connection and approval.
      url.searchParams.set('scope',['instagram_business_basic',INSIGHTS_SCOPE].join(','));
      return respond(res,200,{authorize:url.href},{'Set-Cookie':stateCookie(token,600)});
    }
    if (!isInstagramId(accountId)) return respond(res,400,{error:'Choose an Instagram account.'});
    const connection = unseal(await store.getInstagram(owner,accountId),config.key);
    if (!connection || connection.owner !== owner || connection.accountId !== accountId || connection.expiresAt <= Date.now()) {
      return respond(res,401,{error:'Reconnect this Instagram account to refresh its Reels.'});
    }
    return {config, session:{...connection,userId:accountId}, ticketOwner:owner + ':' + accountId};
  } catch (error) {
    return respond(res,error instanceof VaultError ? error.status : 502,{
      error:error instanceof VaultError ? error.message : 'Could not access the Instagram connection.',
    });
  }
}
