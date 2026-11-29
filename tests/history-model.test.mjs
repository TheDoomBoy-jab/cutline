import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHistory,assessHistory} from '../creator-studio/history-model.js';

const header='date,niche,duration_seconds,reach,followers_at_post,opening_silence_seconds,cuts_per_10_seconds';
function fixture(count){return [header,...Array.from({length:count},(_,i)=>{const date=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);return `${date},education,${20+i%5},${500+(i%4)*250},1000,${i%3*.2},${2+i%4}`})].join('\n')}
test('CSV validation rejects missing reach and malformed history',()=>{assert.throws(()=>parseHistory('date,duration_seconds\n2026-01-01,20'),/Missing columns/);assert.throws(()=>parseHistory(header+'\n2026-01-01,education,20,-4,1000,0,2'),/invalid numeric/)});
test('abstains with fewer than twelve comparable posts',()=>{const posts=parseHistory(fixture(11));const result=assessHistory(posts,{niche:'education',duration:22,opening:.2,cuts:3});assert.equal(result.ready,false);assert.match(result.reason,/12 comparable posts/)});
test('uses newest posts as holdout and returns uncertainty',()=>{const posts=parseHistory(fixture(20));const result=assessHistory(posts,{niche:'education',duration:22,opening:.2,cuts:3});assert.equal(result.ready,true);assert.equal(result.validation.olderTraining,16);assert.equal(result.validation.newestHoldout,4);assert.ok(result.range[0]<=result.relativeReach&&result.range[1]>=result.relativeReach)});
