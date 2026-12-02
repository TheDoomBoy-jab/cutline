import {getAgentTimelineState,getEditorialState} from './app.js';
import {registerEditorialActions} from './editorial-actions.js';
import {getAccountReelsSnapshot} from './account-reels.js';
import {summarizeAccountPerformance} from './reel-briefing.js';
export function registerActions(actions){
  actions.register({name:'get_timeline_findings',description:'Read local video measurements. Distinguish illustrative sample data from real video analysis.',effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>getAgentTimelineState()});
  actions.register({name:'get_recent_reel_performance',description:'Read the creator’s recent Instagram Reels and measured views, reach, saves, and shares from Windsor.',effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>summarizeAccountPerformance(getAccountReelsSnapshot())});
  registerEditorialActions(actions,getEditorialState);
}
