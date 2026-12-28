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
    const response = await fetch(config.url + '/rest/v1/cutline_instagram?' + query, {
      redirect:'error', signal:AbortSignal.timeout(8000), method,
      headers:{...headers, 'Content-Type':'application/json', Prefer:'resolution=merge-duplicates,return=minimal'},
      body:body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 404) throw new VaultError(503, 'Instagram connections are awaiting setup.');
    if (!response.ok) throw new VaultError(response.status === 403 ? 403 : 502, 'Could not access the vault.');
    return method === 'GET' ? response.json() : undefined;
  }
  const mine = 'owner=eq.' + encodeURIComponent(user.id);
  const open = row => {
    const connection = unseal(row?.ciphertext, config.encryptionKey);
    return connection?.owner === user.id && connection.accountId === row.account_id ? connection : null;
  };
  return {
    owner:user.id,
    async listInstagram() {
      return (await db('select=account_id,ciphertext&order=account_id&' + mine)).map(open).filter(Boolean);
    },
    async getInstagram(accountId) {
      const [row] = await db('select=account_id,ciphertext&limit=1&' + mine + '&account_id=eq.' + encodeURIComponent(accountId));
      return open(row);
    },
    saveInstagram: connections => db('on_conflict=owner,account_id', 'POST', connections.map(connection => ({
      owner:user.id, account_id:connection.accountId,
      ciphertext:seal({...connection, owner:user.id}, config.encryptionKey),
    }))),
    removeInstagram: accountId => db(mine + '&account_id=eq.' + encodeURIComponent(accountId), 'DELETE'),
  };
}
