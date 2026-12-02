import test from 'node:test';
import assert from 'node:assert/strict';
import {callbackState,authError} from '../creator-studio/auth-flow.js';
test('OAuth callback removes credentials but keeps Reel intent and destination',()=>{
 assert.deepEqual(callbackState('https://cutline.example/?code=secret&reel=123#live-insights'),{code:'secret',error:null,cleanUrl:'/?reel=123#live-insights'});
});
test('OAuth errors use safe local messages and remove provider details',()=>{
 const state=callbackState('https://cutline.example/#error=access_denied&error_description=secret');
 assert.match(state.error,/cancelled/);assert.equal(state.cleanUrl,'/');assert.doesNotMatch(state.error,/secret/);
 assert.equal(callbackState('https://cutline.example/#access_token=private&refresh_token=private').cleanUrl,'/');
});
test('expired PKCE and network errors provide actionable retry guidance',()=>{
 assert.match(authError(Error('code verifier missing')),/this tab/);
 assert.match(authError(Error('Failed to fetch')),/connection/);
 assert.doesNotMatch(authError(Error('secret token')),/secret/);
});
