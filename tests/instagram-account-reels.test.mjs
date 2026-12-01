import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import handler from '../creator-studio/api/instagram/account-reels.js';
import {configFromEnv,seal,INSIGHTS_SCOPE} from '../creator-studio/api/_lib/instagram.js';
const env={CUTLINE_INSTAGRAM_APP_ID:'123',CUTLINE_INSTAGRAM_APP_SECRET:'test',CUTLINE_PUBLIC_ORIGIN:'https://cutline.example',CUTLINE_SESSION_KEY:randomBytes(32).toString('base64url')};
const response=()=>({writeHead(status){this.status=status;},end(body){this.data=JSON.parse(body);}});
async function setup(fn) {
 const previous={...process.env},fetch=global.fetch;Object.assign(process.env,env);
 const config=configFromEnv(),session={userId:'99',username:'creator',token:'private',expiresAt:Date.now()+3600000,permissions:[INSIGHTS_SCOPE]};
 const req=(method='GET',body)=>({method,url:'/api/instagram/account-reels',body,headers:{origin:env.CUTLINE_PUBLIC_ORIGIN,cookie:'__Host-cutline-ig-session='+seal(session,config.key)}});
 try{await fn(req,config,session);}finally{global.fetch=fetch;for(const key of Object.keys(env)){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];}}
}
test('account list uses session owner, filters Reels, and returns no access token',()=>setup(async req=>{
 global.fetch=async(url,options)=>{assert.match(String(url),/\/99\/media\?/);assert.equal(options.headers.Authorization,'Bearer private');return {ok:true,json:async()=>({data:[{id:'10',media_product_type:'REELS',caption:'One',timestamp:'2026-12-02T00:00:00Z'},{id:'11',media_product_type:'FEED'}],paging:{next:'https://graph.instagram.com/?access_token=private',cursors:{after:'nextPage'}}})};};
 const res=response();await handler(req(),res);assert.equal(res.status,200);assert.equal(res.data.reels.length,1);assert.equal(res.data.after,'nextPage');assert.doesNotMatch(JSON.stringify(res.data),/private/);assert(res.data.reels[0].ticket);
}));
test('rejects unsigned, foreign-owner and expired media selections before network access',()=>setup(async(req,config)=>{
 global.fetch=()=>{throw Error('Must not fetch');};
 for(const ticket of ['junk',seal({purpose:'reel-insights',owner:'other',mediaId:'10',expiresAt:Date.now()+10000},config.key),seal({purpose:'reel-insights',owner:'99',mediaId:'10',expiresAt:0},config.key)]){
 const res=response();await handler(req('POST',{tickets:[ticket]}),res);assert.equal(res.status,403);
 }
 const res=response();await handler({...req(),headers:{}},res);assert.equal(res.status,401);
}));
test('batch keeps per-Reel failures separate and missing metrics distinct from zero',()=>setup(async(req,config)=>{
 global.fetch=async url=>({ok:!String(url).includes('/11/'),status:429,json:async()=>({data:[{name:'views',values:[{value:0}]},{name:'saved',total_value:{value:2}}]})});
 const tickets=['10','11'].map(mediaId=>seal({purpose:'reel-insights',owner:'99',mediaId,expiresAt:Date.now()+10000},config.key));
 const res=response();await handler(req('POST',{tickets}),res);assert.equal(res.status,200);assert.equal(res.data.reports[0].metrics.media_views,0);assert.equal(res.data.reports[0].metrics.media_reach,undefined);assert.equal(res.data.reports[1].status,'error');
}));
test('batch requires same-origin POST and limits work per request',()=>setup(async(req)=>{
 const denied=response();await handler({...req('POST',{tickets:['x']}),headers:{...req().headers,origin:'https://other.example'}},denied);assert.equal(denied.status,403);
 const large=response();await handler(req('POST',{tickets:Array(13).fill('x')}),large);assert.equal(large.status,400);
}));
