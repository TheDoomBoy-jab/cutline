import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {dispatchToolCall} from '../creator-studio/runtime/runner.js';
import {TraceBus} from '../creator-studio/runtime/trace.js';
import {validatePeerRequest} from '../creator-studio/privacy.js';
test('declining consent prevents runtime from resolving or fetching the peer',async()=>{
 let contacted=false,asked=false;const config=JSON.parse(await readFile(new URL('../creator-studio/config.json',import.meta.url)));
 const target=new URL(config.peerNetworkUrl);const payload={niche:config.niches[0],goal:config.goals[0],desired_arc:config.arcs[0],duration_seconds:24};
 const ctx={trace:new TraceBus(),baseOrigin:'http://127.0.0.1:8088',displayOrigin:'127.0.0.1:8088',requestConsent:async info=>{assert.deepEqual(validatePeerRequest(info,config),payload);asked=true;return 'decline'},resolveRemote:async()=>{contacted=true;throw Error('Peer must not be contacted')}};
 const result=await dispatchToolCall(ctx,{kind:'remote',url:target.href,label:'Pattern Atlas'},{request:JSON.stringify(payload)},null,[]);
 assert.equal(asked,true);assert.equal(contacted,false);assert.match(result,/declined/);
});
test('published director can reach each specialist and each partner site has one owner',async()=>{
 const config=JSON.parse(await readFile(new URL('../creator-studio/cutline_studio.network.json',import.meta.url)));const agents=config.tools;const director=agents.find(x=>x.name==='studio_director');for(const name of ['format_architect','lore_keeper','timeline_sync_critic','frame_psychologist'])assert.ok(director.tools.includes(name));const owners=agents.filter(x=>(x.tools||[]).some(t=>typeof t==='string'&&t.startsWith('http')));assert.deepEqual(owners.map(o=>o.name),['format_architect','caption_localizer','brand_liaison']);assert.ok(director.tools.includes('caption_localizer')&&director.tools.includes('brand_liaison'));
});
