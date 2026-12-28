// A pretend Meta, Supabase and Redis, so the Instagram routes run end to end without a network.
import accountReels from '../../creator-studio/api/instagram/account-reels.js';
import callback from '../../creator-studio/api/instagram/callback.js';
import insights from '../../creator-studio/api/instagram/insights.js';
import publish from '../../creator-studio/api/instagram/publish.js';
import sounds from '../../creator-studio/api/instagram/sounds.js';
import start from '../../creator-studio/api/instagram/start.js';

export const origin = 'https://cutline.example';
export const baseEnv = {
  CUTLINE_INSTAGRAM_APP_ID:'123', CUTLINE_INSTAGRAM_APP_SECRET:'fixture-secret', CUTLINE_INSTAGRAM_LOGIN_CONFIG_ID:'77',
  CUTLINE_PUBLIC_ORIGIN:origin, CUTLINE_SESSION_KEY:Buffer.alloc(32,4).toString('base64url'),
  CUTLINE_SUPABASE_URL:'https://vault.supabase.co', CUTLINE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',
  CUTLINE_VAULT_KEY:Buffer.alloc(32,5).toString('base64url'),
};
const ALL = ['instagram_basic','instagram_content_publish','instagram_manage_insights'];
const bearer = owner => 'header.' + Buffer.from(JSON.stringify({sub:owner,role:'authenticated'})).toString('base64url') + '.signature';
const routes = {'account-reels':accountReels, callback, insights, publish, sounds, start};

export async function withInstagram({env = {}, scopes = ALL, accounts = [{id:'915',username:'creator915'}], graph = () => undefined, redis} = {}, run) {
  const settings = {...baseEnv, ...env};
  const names = [...Object.keys(settings), 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'CRON_SECRET', 'CUTLINE_GRAPH_VERSION'];
  const before = Object.fromEntries(names.map(name => [name, process.env[name]]));
  for (const name of names) delete process.env[name];
  for (const [name, value] of Object.entries(settings)) if (value !== undefined) process.env[name] = value;
  const nativeFetch = globalThis.fetch;
  const meta = {scopes, accounts, rows:new Map(), calls:[]};
  globalThis.fetch = async (value, options = {}) => {
    const url = new URL(value);
    if (url.hostname === 'redis.example' && redis) return Response.json({result:redis(...JSON.parse(options.body))});
    if (url.hostname === 'vault.supabase.co') {
      const {sub} = JSON.parse(Buffer.from(options.headers.Authorization.split('.')[1],'base64url'));
      if (url.pathname === '/auth/v1/user') return Response.json({id:sub});
      const wanted = url.searchParams.get('account_id')?.slice(3);
      if (options.method === 'POST') {
        for (const row of JSON.parse(options.body)) meta.rows.set(row.owner + '/' + row.account_id, row);
        return new Response(null, {status:201});
      }
      const owner = url.searchParams.get('owner').slice(3);
      const rows = [...meta.rows.values()].filter(row => row.owner === owner && (!wanted || row.account_id === wanted));
      if (options.method === 'DELETE') {
        for (const row of rows) meta.rows.delete(row.owner + '/' + row.account_id);
        return new Response(null, {status:204});
      }
      return Response.json(rows);
    }
    meta.calls.push(url);
    if (url.hostname === 'api.instagram.com') return Response.json({access_token:'short', permissions:meta.scopes.join(',')});
    if (url.pathname.endsWith('/access_token')) return Response.json({access_token:'private-token', expires_in:5184000});
    if (url.pathname.endsWith('/debug_token')) return Response.json({data:{is_valid:true, scopes:meta.scopes, expires_at:Math.floor(Date.now()/1000)+5184000}});
    if (url.pathname.endsWith('/me/assigned_instagram_accounts')) return Response.json({data:meta.accounts});
    if (url.pathname.endsWith('/me')) return Response.json({user_id:meta.accounts[0].id, username:meta.accounts[0].username});
    if (options.headers?.Authorization !== 'Bearer private-token') throw Error('Graph call without the creator’s token: ' + url);
    const answer = await graph(url, options);
    if (answer === undefined) throw Error('Unexpected request: ' + url);
    return answer instanceof Response ? answer : Response.json(answer);
  };

  /** Calls a route. `as` is a Cutline account; `cookie` is whatever the browser holds. */
  async function call(route, {params = '', body, as, cookie = '', from = origin, agent = ''} = {}) {
    const res = {writeHead(status, headers) { this.status = status; this.headers = headers; }, end(text) { this.data = text ? JSON.parse(text) : null; }};
    await routes[route]({method:body ? 'POST' : 'GET', url:'/api/instagram/' + route + '?' + params, body,
      headers:{cookie, 'user-agent':agent, ...(body ? {origin:from} : {}), ...(as ? {authorization:'Vault ' + bearer(as)} : {})}}, res);
    res.cookies = Object.fromEntries([res.headers?.['Set-Cookie'] ?? []].flat().map(item => item.split(';')[0].split(/=(.*)/s).slice(0,2)));
    return res;
  }
  const jar = cookies => Object.entries(cookies).map(([name, value]) => name + '=' + value).join('; ');
  /** Goes through Meta's login page and back. With `as`, adds the account to that vault. */
  async function login({as} = {}) {
    const opened = as ? await call('account-reels', {params:'action=connections', body:{action:'connect'}, as}) : await call('start');
    const authorize = new URL(as ? opened.data.authorize : opened.headers.Location);
    const back = await call('callback', {params:'code=fixture&state=' + encodeURIComponent(authorize.searchParams.get('state')), cookie:jar(opened.cookies)});
    const result = new URL(back.headers.Location).searchParams.get('instagram');
    if (as && result === 'finish') await call('account-reels', {params:'action=connections', body:{action:'finish'}, as, cookie:jar(back.cookies)});
    return {result, cookie:jar(back.cookies), back, authorize};
  }
  try { await run({call, login, jar, meta}); }
  finally {
    globalThis.fetch = nativeFetch;
    for (const [name, value] of Object.entries(before)) if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
}
