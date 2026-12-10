import test from 'node:test';
import assert from 'node:assert/strict';
import {createCreatorAiHandler} from '../creator-studio/api/_lib/creator-ai.js';
import {VaultError} from '../creator-studio/api/_lib/vault.js';
const env={CUTLINE_CREATOR_GEMINI_API_KEY:'test-secret',CUTLINE_CREATOR_AI_MODEL:'test-model'};
const req=()=>({method:'POST',headers:{host:'cutline.example',origin:'https://cutline.example'},body:{messages:[{role:'user',content:'Suggest camera moves'}]}});
function response(){let status,text='';return {writeHead(s){status=s;},end(body){text+=body||'';},result(){return {status,body:JSON.parse(text)}}};}
test('creator AI requires sign-in and same origin before calling Gemini',async()=>{
 let calls=0;const handler=createCreatorAiHandler({env,authenticate:async()=>{throw new VaultError(401,'Sign in');},request:async()=>{calls++;}});
 const denied=response();await handler(req(),denied);assert.equal(denied.result().status,401);
 const cross=req();cross.headers.origin='https://other.example';const result=response();await handler(cross,result);assert.equal(result.result().status,403);assert.equal(calls,0);
 const config=response();await handler({method:'GET'},config);assert.deepEqual(config.result().body,{configured:true,model:'test-model'});assert.ok(!JSON.stringify(config.result()).includes('test-secret'));
});
test('creator AI keeps server model and secret private and bounds repeat requests',async()=>{
 let time=0,calls=0;
 const handler=createCreatorAiHandler({env,now:()=>time,authenticate:async()=>({owner:'test-owner'}),request:async(url,init)=>{
 calls++;const body=JSON.parse(init.body);assert.equal(body.model,'test-model');assert.equal(body.max_tokens,4096);assert.equal(init.headers.Authorization,'Bearer test-secret');return new Response(JSON.stringify({choices:[{message:{content:'{"moves":[]}'}}]}));
 }});
 for(let i=0;i<12;i++){const res=response();await handler(req(),res);assert.equal(res.result().status,200);assert.ok(!JSON.stringify(res.result()).includes('test-secret'));}
 const limited=response();await handler(req(),limited);assert.equal(limited.result().status,429);assert.equal(calls,12);
 time=60001;const next=response();await handler(req(),next);assert.equal(next.result().status,200);
});
test('creator AI suppresses upstream error details and rejects invalid requests',async()=>{
 const handler=createCreatorAiHandler({env,authenticate:async()=>({owner:'test-owner'}),request:async()=>new Response('private provider detail test-secret',{status:500})});
 const result=response();await handler(req(),result);assert.equal(result.result().status,502);assert.ok(!JSON.stringify(result.result()).includes('test-secret'));
 const bad=req();bad.body.messages=[];const invalid=response();await handler(bad,invalid);assert.equal(invalid.result().status,400);
});
