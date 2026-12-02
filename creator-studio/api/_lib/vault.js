import {seal, unseal} from './instagram.js';

export function vaultConfig(env = process.env) {
  const url = env.CUTLINE_SUPABASE_URL?.replace(/\/$/, '');
  const publishableKey = env.CUTLINE_SUPABASE_PUBLISHABLE_KEY;
  const encryptionKey = Buffer.from(env.CUTLINE_VAULT_KEY || '', 'base64url');
  if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
      !publishableKey?.startsWith('sb_publishable_') || encryptionKey.length !== 32) return null;
  return {url, publishableKey, encryptionKey};
}

export class VaultError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function openVault(req) {
  const config = vaultConfig();
  if (!config) throw new VaultError(503, 'The account vault is awaiting setup.');
  const token = req.headers.authorization?.match(/^Vault ([\w.-]{20,4096})$/)?.[1];
  if (!token) throw new VaultError(401, 'Sign in to open your vault.');
  const headers = {apikey:config.publishableKey, Authorization:'Bearer ' + token};
  const auth = await fetch(config.url + '/auth/v1/user', {headers, redirect:'error', signal:AbortSignal.timeout(8000)});
  if (!auth.ok) throw new VaultError(auth.status >= 500 ? 502 : 401, 'Could not verify your sign-in.');
  const user = await auth.json();
  const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
  if (!user?.id || claims.sub !== user.id || claims.role !== 'authenticated') throw new VaultError(401, 'Sign in to open your vault.');
  if (user.factors?.some(factor => factor.status === 'verified') && claims.aal !== 'aal2') {
    throw new VaultError(403, 'Verify your authenticator code to open the vault.');
  }

  async function db(query, method = 'GET', body) {
    const response = await fetch(config.url + '/rest/v1/cutline_windsor?' + query, {
      redirect:'error', signal:AbortSignal.timeout(8000), method,
      headers:{...headers, 'Content-Type':'application/json', Prefer:'resolution=merge-duplicates,return=minimal'},
      body:body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new VaultError(response.status === 403 ? 403 : 502, 'Could not access the vault.');
    return method === 'GET' ? response.json() : undefined;
  }
  const owner = 'owner=eq.' + encodeURIComponent(user.id);
  return {
    owner:user.id,
    async getKey() {
      const [row] = await db('select=ciphertext&limit=1&' + owner);
      const credential = unseal(row?.ciphertext, config.encryptionKey);
      return credential?.owner === user.id ? credential.key : null;
    },
    setKey: key => db('on_conflict=owner', 'POST', {
      owner:user.id, ciphertext:seal({owner:user.id, key}, config.encryptionKey),
    }),
    clearKey: () => db(owner, 'DELETE'),
  };
}

export async function getWindsorKey(req) {
  if (req.headers.authorization?.startsWith('Vault ')) {
    const key = await (await openVault(req)).getKey();
    if (!key) throw new VaultError(401, 'Connect Windsor in your vault first.');
    return key;
  }
  return req.headers.authorization?.match(/^Bearer ([\x21-\x7e]{8,256})$/)?.[1];
}
