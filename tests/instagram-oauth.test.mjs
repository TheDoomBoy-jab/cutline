import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {configFromEnv,authorizeUrl,seal,unseal,equalState} from '../creator-studio/api/_lib/instagram.js';
import start from '../creator-studio/api/instagram/start.js';
import callback from '../creator-studio/api/instagram/callback.js';
import status from '../creator-studio/api/instagram/status.js';
import disconnect from '../creator-studio/api/instagram/disconnect.js';

const originalEnv={...process.env};
const env={CUTLINE_INSTAGRAM_APP_ID:'123456789',CUTLINE_INSTAGRAM_APP_SECRET:'test-secret',CUTLINE_PUBLIC_ORIGIN:'https://cutline.example',CUTLINE_SESSION_KEY:randomBytes(32).toString('base64url')};
function response(){return {statusCode:null,headers:null,body:'',writeHead(code,headers){this.statusCode=code;this.headers=headers},end(body=''){this.body=body}}}
function request(url='/',cookies='',method='GET',origin){return {url,method,headers:{cookie:cookies,...(origin?{origin}:{})}}}
function setEnv(){Object.assign(process.env,env)}
function restoreEnv(){for(const key of Object.keys(env)){if(originalEnv[key]===undefined)delete process.env[key];else process.env[key]=originalEnv[key]}}

test('OAuth URL uses Instagram app credentials, redirect and state',()=>{
  const config=configFromEnv(env),url=new URL(authorizeUrl(config,'random-state'));
  assert.equal(url.origin,'https://www.instagram.com');assert.equal(url.searchParams.get('client_id'),env.CUTLINE_INSTAGRAM_APP_ID);
  assert.equal(url.searchParams.get('redirect_uri'),'https://cutline.example/api/instagram/callback');
  assert.equal(url.searchParams.get('state'),'random-state');
  assert.match(url.searchParams.get('scope'),/instagram_business_content_publish/);
  assert.match(url.searchParams.get('scope'),/instagram_business_manage_insights/);
  assert.throws(()=>configFromEnv({...env,CUTLINE_PUBLIC_ORIGIN:'http://cutline.example'}));
});

test('encrypted session round trips and rejects tampering',()=>{
  const key=configFromEnv(env).key,encoded=seal({token:'private-token',expiresAt:Date.now()+1000},key);
  assert.equal(unseal(encoded,key).token,'private-token');
  assert.equal(unseal(encoded.slice(0,-2)+'xx',key),null);
});

test('start sets HttpOnly state cookie and redirects to Instagram',()=>{
  setEnv();try{const res=response();start(request(),res);assert.equal(res.statusCode,303);assert.match(res.headers.Location,/instagram\.com\/oauth\/authorize/);assert.match(res.headers['Set-Cookie'][0],/HttpOnly; Secure; SameSite=Lax/)}finally{restoreEnv()}
});

test('callback rejects mismatched state before contacting Instagram',async()=>{
  setEnv();const previous=global.fetch;global.fetch=()=>{throw Error('Must not fetch')};
  try{const res=response();await callback(request('/api/instagram/callback?code=hello&state=wrong','__Host-cutline-ig-state=expected'),res);assert.equal(res.statusCode,303);assert.match(res.headers.Location,/invalid_state/);assert.equal(res.headers['Set-Cookie'].length,0)}finally{global.fetch=previous;restoreEnv()}
});

test('callback exchanges code server-side and status exposes only the username',async()=>{
  setEnv();const previous=global.fetch;const calls=[];
  global.fetch=async (url,options)=>{calls.push([String(url),options]);if(calls.length===1)return {ok:true,json:async()=>({data:[{access_token:'short-token',user_id:'99'}]})};if(calls.length===2)return {ok:true,json:async()=>({access_token:'long-private-token',expires_in:3600})};return {ok:true,json:async()=>({user_id:'99',username:'creator'})}};
  try{
    const res=response();await callback(request('/api/instagram/callback?code=valid&state=abc','__Host-cutline-ig-state=abc'),res);
    assert.equal(res.statusCode,303);assert.match(res.headers.Location,/instagram=connected/);
    assert.equal(calls.length,3);assert.equal(calls[0][0],'https://api.instagram.com/oauth/access_token');
    assert.equal(calls[2][1].headers.Authorization,'Bearer long-private-token');
    const cookie=res.headers['Set-Cookie'][1].split(';')[0],check=response();status(request('/api/instagram/status',cookie),check);
    const data=JSON.parse(check.body);assert.deepEqual({configured:data.configured,connected:data.connected,username:data.username},{configured:true,connected:true,username:'creator'});
    assert.doesNotMatch(check.body,/private-token/);
  }finally{global.fetch=previous;restoreEnv()}
});

test('disconnect requires same origin POST',()=>{
  setEnv();try{const denied=response();disconnect(request('/api/instagram/disconnect','','POST','https://other.example'),denied);assert.equal(denied.statusCode,403);
    const allowed=response();disconnect(request('/api/instagram/disconnect','','POST','https://cutline.example'),allowed);assert.equal(allowed.statusCode,200);assert.match(allowed.headers['Set-Cookie'],/Max-Age=0/)}finally{restoreEnv()}
});


test('Unicode state mismatch fails cleanly and preserves a newer login state',async()=>{
  assert.equal(equalState('é'.repeat(43),'a'.repeat(43)),false);
  setEnv();const previous=global.fetch;global.fetch=()=>{throw Error('Must not fetch')};
  try{const res=response();await callback(request('/api/instagram/callback?code=hello&state='+encodeURIComponent('é'.repeat(43)),'__Host-cutline-ig-state='+('a'.repeat(43))),res);
    assert.equal(res.statusCode,303);assert.match(res.headers.Location,/invalid_state/);assert.equal(res.headers['Set-Cookie'].length,0)
  }finally{global.fetch=previous;restoreEnv()}
});

test('disconnect preserves the session when a saved background grant cannot be revoked', async () => {
  setEnv();
  const previousUrl = process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  try {
    const token = seal({token: 'test-token', username: 'creator', userId: 'user',
      grantId: 'saved-background-grant', expiresAt: Date.now() + 60000}, configFromEnv(env).key);
    const res = response();
    await disconnect(request('/api/instagram/disconnect', '__Host-cutline-ig-session=' + token,
      'POST', 'https://cutline.example'), res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.headers['Set-Cookie'], undefined);
  } finally {
    if (previousUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = previousUrl;
    restoreEnv();
  }
});
