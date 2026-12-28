import test from 'node:test';
import assert from 'node:assert/strict';
import {configFromEnv, seal, unseal, equalState} from '../creator-studio/api/_lib/instagram.js';
import {baseEnv, withInstagram} from './fixtures/instagram.mjs';

const connections = 'action=connections';

test('the login page is Meta’s own, with the setup this site was given', () => withInstagram({}, async ({call, login}) => {
  const opened = await call('start');
  assert.equal(opened.status, 303);
  assert.match(opened.headers['Set-Cookie'][0], /HttpOnly; Secure; SameSite=Lax/);
  const {authorize} = await login();
  assert.equal(authorize.origin, 'https://www.facebook.com');
  assert.equal(authorize.searchParams.get('config_id'), '77');
  assert.equal(authorize.searchParams.get('redirect_uri'), 'https://cutline.example/api/instagram/callback');
  assert.doesNotMatch(authorize.href, /fixture-secret/);
  const display = async agent => new URL((await call('start', {agent})).headers.Location).searchParams.get('display');
  assert.equal(await display('Mozilla/5.0 (Linux; Android 16) Chrome/148.0 Mobile Safari/537.36'), 'popup', 'a phone must come back in the same tab');
  assert.equal(await display('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/148.0 Safari/537.36'), null);
}));

test('without a login configuration the older Instagram Login is used, and songs are off', () => withInstagram({
  env:{CUTLINE_INSTAGRAM_LOGIN_CONFIG_ID:undefined},
  scopes:['instagram_business_basic','instagram_business_content_publish','instagram_business_manage_insights'],
}, async ({call, login}) => {
  const {authorize, result, cookie} = await login();
  assert.equal(authorize.origin, 'https://www.instagram.com');
  assert.match(authorize.searchParams.get('scope'), /instagram_business_manage_insights/);
  assert.equal(result, 'signed-in');
  const {data} = await call('account-reels', {params:connections, cookie});
  assert.equal(data.songs, false);
  assert.equal(data.accounts[0].canPublish, true);
  assert.equal((await call('sounds', {params:'account=915', cookie})).status, 503);
}));

test('settings must be safe, and a sealed session can’t be changed', () => {
  assert.throws(() => configFromEnv({...baseEnv, CUTLINE_PUBLIC_ORIGIN:'http://cutline.example'}));
  assert.equal(configFromEnv({}), null);
  const {key} = configFromEnv(baseEnv);
  const sealed = seal({token:'private-token'}, key);
  assert.equal(unseal(sealed, key).token, 'private-token');
  assert.equal(unseal(sealed.slice(0,-2) + 'xx', key), null);
  assert.equal(equalState('é'.repeat(43), 'a'.repeat(43)), false);
});

test('signing in with Instagram needs no Cutline account and never shows the token', () => withInstagram({}, async ({call, login}) => {
  assert.deepEqual((await call('account-reels', {params:connections})).data, {configured:true, accounts:[]});
  const {result, cookie, back} = await login();
  assert.equal(result, 'signed-in');
  assert.doesNotMatch(JSON.stringify(back.headers), /private-token/);
  const {data} = await call('account-reels', {params:connections, cookie});
  assert.equal(data.owner, 'instagram:915');
  assert.deepEqual(data.accounts, [{accountId:'915', username:'creator915', connected:true, canPublish:true}]);
  assert.doesNotMatch(JSON.stringify(data), /private-token/);
  assert.equal((await call('account-reels', {params:connections, body:{action:'logout'}, cookie, from:'https://other.example'})).status, 403);
  const out = await call('account-reels', {params:connections, body:{action:'logout'}, cookie});
  assert.match(out.headers['Set-Cookie'], /Max-Age=0/);
}));

test('a login that can’t be used says why and saves nothing', () => withInstagram({}, async ({call, login, meta}) => {
  const bad = await call('callback', {params:'code=fixture&state=wrong', cookie:'__Host-cutline-ig-state=expected'});
  assert.match(bad.headers.Location, /instagram=expired/);
  assert.equal(bad.headers['Set-Cookie'].length, 0, 'a newer login in another tab keeps its cookie');
  const elsewhere = await call('callback', {params:'code=fixture&state=fixture'});
  assert.match(elsewhere.headers.Location, /instagram=other-browser/);
  assert.equal(meta.calls.length, 0);
  meta.scopes = ['instagram_basic'];
  assert.equal((await login()).result, 'permission');
  meta.scopes = ['instagram_basic','instagram_manage_insights'];
  meta.accounts = [];
  const none = await login();
  assert.equal(none.result, 'no-account');
  assert.doesNotMatch(none.cookie, /session=./);
}));

test('Meta’s refusal is told apart from a creator who cancelled', () => withInstagram({}, async ({call}) => {
  const end = async error => {
    const cookie = (await call('start')).headers['Set-Cookie'][0].split(';')[0];
    const state = unseal(cookie.slice(cookie.indexOf('=') + 1), configFromEnv(baseEnv).key).state;
    return (await call('callback', {params:'error=' + error + '&state=' + state, cookie})).headers.Location;
  };
  assert.match(await end('access_denied'), /instagram=cancelled/);
  assert.match(await end('server_error'), /instagram=refused/);
}));

test('accounts added to a vault are encrypted, private to their owner, and removable', () => withInstagram({}, async ({call, login, meta}) => {
  assert.equal((await call('account-reels', {params:connections, body:{action:'connect'}, as:'owner-a', from:'https://other.example'})).status, 403);
  const first = await login({as:'owner-a'});
  assert.equal(first.result, 'finish');
  meta.accounts = [{id:'916',username:'creator916'}, {id:'917',username:'creator917'}];
  await login({as:'owner-a'});
  const list = async as => (await call('account-reels', {params:connections, as})).data.accounts.map(account => account.accountId);
  assert.deepEqual(await list('owner-a'), ['915','916','917']);
  assert.deepEqual(await list('owner-b'), []);
  assert.doesNotMatch(JSON.stringify([...meta.rows.values()]), /private-token/);
  assert.equal((await call('account-reels', {params:'account=915', as:'owner-b'})).status, 401);
  // Another account can't finish a login it did not start.
  assert.equal((await call('account-reels', {params:connections, body:{action:'finish'}, as:'owner-b', cookie:first.cookie})).status, 409);
  await call('account-reels', {params:connections, body:{action:'disconnect', accountId:'915'}, as:'owner-a'});
  assert.deepEqual(await list('owner-a'), ['916','917']);
}));

const media = {data:[
  {id:'10',media_product_type:'REELS',caption:'One',timestamp:'2026-12-02T00:00:00Z',like_count:4},
  {id:'11',media_product_type:'FEED'},
], paging:{next:'https://graph.facebook.com/?access_token=private-token',cursors:{after:'nextPage'}}};

test('Reels and their numbers come from the creator’s own account', () => withInstagram({
  graph:url => url.pathname.endsWith('/915/media') ? media
    // Meta refuses the whole request when one metric is not available.
    : url.searchParams.get('metric').includes('reels_skip_rate') ? new Response('{}', {status:400})
    : {data:[{name:'views',values:[{value:0}]},{name:'saved',total_value:{value:2}},{name:'ig_reels_avg_watch_time',values:[{value:6000}]}]},
}, async ({call, login}) => {
  await login({as:'owner-a'});
  const page = await call('account-reels', {params:'account=915', as:'owner-a'});
  assert.equal(page.data.reels.length, 1);
  assert.equal(page.data.after, 'nextPage');
  assert.equal(page.data.reels[0].metrics.media_like_count, 4);
  assert.doesNotMatch(JSON.stringify(page.data), /private-token/);
  const ticket = page.data.reels[0].ticket;
  const {data} = await call('account-reels', {params:'account=915', as:'owner-a', body:{tickets:[ticket]}});
  assert.equal(data.reports[0].metrics.media_views, 0);
  assert.equal(data.reports[0].metrics.media_reach, undefined, 'a missing number is not a zero');
  assert.equal(data.reports[0].metrics.media_reel_avg_watch_time, 6000);
}));

test('only a signed selection from the same owner can be read', () => withInstagram({
  graph:url => url.pathname.endsWith('/media') ? media : assert.fail('must not read insights'),
}, async ({call, login}) => {
  await login({as:'owner-a'});
  await login({as:'owner-b'});
  const {data} = await call('account-reels', {params:'account=915', as:'owner-a'});
  const ask = (as, tickets, from) => call('account-reels', {params:'account=915', as, body:{tickets}, from});
  assert.equal((await ask('owner-b', [data.reels[0].ticket])).status, 403);
  assert.equal((await ask('owner-a', ['junk'])).status, 403);
  assert.equal((await ask('owner-a', Array(13).fill('x'))).status, 400);
  assert.equal((await ask('owner-a', [data.reels[0].ticket], 'https://other.example')).status, 403);
  assert.equal((await call('account-reels', {params:'account=915'})).status, 401);
}));
