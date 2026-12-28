import {
  authorizeUrl, allows, clearPendingCookie, clearSessionCookie, clearStateCookie, configFromEnv, equalState, exchangeCode, isPhone,
  makePendingCookie, makeSessionCookie, makeStateCookie, MAX_ACCOUNTS, pendingCookie, postFromSameOrigin, randomState,
  readJsonBody, redirect, respond, seal, sessionCookie, stateCookie, unseal,
} from './instagram.js';
import {reelStore} from './reel-store.js';
import {openVault, VaultError} from './vault.js';

// One connection per Instagram account: {owner, accountId, username, token, provider,
// permissions, expiresAt, grantId}. A creator signed in to Cutline keeps them encrypted
// in their vault. A creator who signs in with Instagram itself has no vault, so the
// one login they approved lives in an encrypted cookie that page scripts cannot read.

const COOKIE_AGE = 60 * 86400;
export const isInstagramId = id => typeof id === 'string' && /^\d{1,30}$/.test(id);

function connectionsFrom(grant, provider) {
  return grant.accounts.map(({id, username}) => ({
    accountId:id, username, token:grant.token, provider, permissions:grant.permissions,
    expiresAt:grant.expiresAt, grantId:grant.grantId,
  }));
}

function cookieAccounts(req, config) {
  const grant = unseal(sessionCookie(req), config.key);
  if (grant?.purpose !== 'session' || grant.provider !== config.provider || !(grant.expiresAt > Date.now())) return null;
  const connections = connectionsFrom(grant, config.provider);
  return {
    owner:grant.owner, kind:'instagram',
    listInstagram:async () => connections,
    getInstagram:async id => connections.find(connection => connection.accountId === id) ?? null,
  };
}

/** Whoever is asking: a Cutline account (its vault) or an Instagram sign-in (its cookie). */
export async function openAccount(req, config = configFromEnv()) {
  if (req.headers.authorization?.startsWith('Vault ')) return {...await openVault(req), kind:'vault'};
  const account = config && cookieAccounts(req, config);
  if (!account) throw new VaultError(401, 'Sign in to continue.');
  return account;
}

export async function openConnection(req, config, accountId) {
  if (!isInstagramId(accountId)) throw new VaultError(400, 'Choose an Instagram account.');
  const account = await openAccount(req, config);
  const connection = await account.getInstagram(accountId);
  if (!connection || connection.provider !== config.provider || !(connection.expiresAt > Date.now())) {
    throw new VaultError(401, 'Reconnect this Instagram account to keep using it.');
  }
  return {...connection, owner:account.owner};
}

export function respondError(res, error, fallback) {
  return error instanceof VaultError ? respond(res, error.status, {error:error.message}) : respond(res, 502, {error:fallback});
}

/** Starts a login. `owner` is the Cutline account to attach it to, or null to sign in with Instagram. */
export function beginLogin(req, config, owner = null) {
  const state = randomState();
  return {url:authorizeUrl(config, state, isPhone(req)), cookie:makeStateCookie(seal({state, owner, expiresAt:Date.now() + 600000}, config.key))};
}

export async function completeLogin(req, res) {
  let config;
  try { config = configFromEnv(); } catch {}
  if (!config) return respond(res, 503, {error:'Instagram login is awaiting Meta app setup.'});
  const url = new URL(req.url, config.origin);
  const pending = unseal(stateCookie(req), config.key);
  const back = (result, cookies = [clearStateCookie()], reason = '') => {
    if (!['signed-in','finish'].includes(result)) console.warn('Instagram login ended:', result, reason);
    return redirect(res, config.origin + '/?instagram=' + result + '#live-insights', cookies);
  };
  // Phones can hand Instagram's page to another app, which returns to a browser that never
  // started this login. It can't be finished there: anyone could have sent that link.
  if (!stateCookie(req)) return back('other-browser', []);
  // A newer login in another tab may own the cookie, so a mismatch leaves it alone.
  if (!pending || pending.expiresAt <= Date.now() || !equalState(pending.state, url.searchParams.get('state'))) return back('expired', []);
  if (url.searchParams.has('error')) {
    const denied = url.searchParams.get('error') === 'access_denied';
    const reason = ['error','error_reason','error_code'].map(name => (url.searchParams.get(name) ?? '').replace(/[^\w-]/g, '').slice(0, 60)).join(' ');
    return back(denied ? 'cancelled' : 'refused', undefined, reason);
  }
  const code = url.searchParams.get('code');
  if (!code || code.length > 4096) return back('failed');
  try {
    const grant = {...await exchangeCode(config, code), provider:config.provider, grantId:randomState()};
    if (!grant.accounts.length) return back('no-account');
    if (!allows(grant, 'insights')) return back('permission');
    if (pending.owner) {
      // The vault only opens with the creator's own sign-in, so the page finishes the save.
      return back('finish', [clearStateCookie(), makePendingCookie(seal({...grant, purpose:'pending', owner:pending.owner, savedBy:Date.now() + 600000}, config.key))]);
    }
    const session = seal({...grant, purpose:'session', owner:'instagram:' + grant.accounts[0].id}, config.key);
    const age = Math.min(COOKIE_AGE, Math.floor((grant.expiresAt - Date.now()) / 1000));
    return back('signed-in', [clearStateCookie(), makeSessionCookie(session, age)]);
  } catch (error) {
    return back('failed', undefined, error.message);
  }
}

const revoke = async connections => {
  const store = reelStore();
  for (const {grantId, expiresAt} of store ? connections : []) {
    if (grantId) await store.revoke(grantId, Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
  }
};

/** Lists, adds and removes connected accounts. */
export async function handleConnections(req, res) {
  try {
    const config = configFromEnv();
    if (req.method === 'GET') {
      if (!config) return respond(res, 200, {configured:false, accounts:[]});
      let account;
      try { account = await openAccount(req, config); }
      catch (error) {
        // Signed out is a normal answer here: the sign-in page asks before anyone is signed in.
        if (error instanceof VaultError && error.status === 401 && !req.headers.authorization) return respond(res, 200, {configured:true, accounts:[]});
        throw error;
      }
      const connections = await account.listInstagram();
      return respond(res, 200, {
        configured:true, songs:config.provider === 'unified',
        ...(account.kind === 'instagram' ? {owner:account.owner} : {}),
        accounts:connections.map(connection => {
          const connected = connection.provider === config.provider && connection.expiresAt > Date.now();
          return {accountId:connection.accountId, username:connection.username, connected,
            canPublish:connected && allows(connection, 'publish')};
        }),
      });
    }
    if (!config) return respond(res, 503, {error:'Instagram login is awaiting Meta app setup.'});
    if (!postFromSameOrigin(req, config)) return respond(res, 403, {error:'Request not allowed.'});
    const body = await readJsonBody(req);
    if (body?.action === 'logout') {
      const session = cookieAccounts(req, config);
      // Logging out must work even when the post queue can't be reached.
      if (session) await revoke(await session.listInstagram()).catch(() => {});
      return respond(res, 200, {signedOut:true}, {'Set-Cookie':clearSessionCookie()});
    }
    const account = await openAccount(req, config);
    if (body?.action === 'connect') {
      const login = beginLogin(req, config, account.kind === 'vault' ? account.owner : null);
      return respond(res, 200, {authorize:login.url}, {'Set-Cookie':login.cookie});
    }
    if (account.kind !== 'vault') return respond(res, 400, {error:'Log out to disconnect this Instagram account.'});
    if (body?.action === 'finish') {
      const grant = unseal(pendingCookie(req), config.key);
      if (grant?.purpose !== 'pending' || grant.owner !== account.owner || !(grant.savedBy > Date.now())) {
        return respond(res, 409, {error:'That Instagram login expired. Connect again.'});
      }
      const added = connectionsFrom(grant, config.provider);
      const known = new Set((await account.listInstagram()).map(connection => connection.accountId));
      if (new Set([...known, ...added.map(connection => connection.accountId)]).size > MAX_ACCOUNTS) {
        return respond(res, 409, {error:`You can connect up to ${MAX_ACCOUNTS} Instagram accounts. Disconnect one first.`});
      }
      await account.saveInstagram(added);
      return respond(res, 200, {connected:added.map(connection => connection.username)}, {'Set-Cookie':clearPendingCookie()});
    }
    if (body?.action === 'disconnect' && isInstagramId(body.accountId)) {
      const connection = await account.getInstagram(body.accountId);
      await account.removeInstagram(body.accountId);
      // One login can cover several accounts; only stop its background posts once none are left.
      if (connection && !(await account.listInstagram()).some(other => other.grantId === connection.grantId)) await revoke([connection]);
      return respond(res, 200, {disconnected:true});
    }
    return respond(res, 400, {error:'Choose an account action.'});
  } catch (error) {
    return respondError(res, error, 'Could not reach your Instagram connections. Try again.');
  }
}
