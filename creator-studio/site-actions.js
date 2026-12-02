import {getAgentTimelineState,getEditorialState} from './app.js';
import {registerEditorialActions} from './editorial-actions.js';
import {getAccountReelsSnapshot} from './account-reels.js';
import {summarizeAccountPerformance} from './reel-briefing.js';
import {buildMusicBrief} from './music-advisor.js';
export function registerActions(actions){
  actions.register({name:'get_timeline_findings',description:'Read local video measurements. Distinguish illustrative sample data from real video analysis.',effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>getAgentTimelineState()});
  actions.register({name:'get_recent_reel_performance',description:'Read the creator’s recent Instagram Reels and measured views, reach, saves, and shares from Windsor.',effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>summarizeAccountPerformance(getAccountReelsSnapshot())});
  actions.register({name:'get_music_brief',description:'Get the pacing- and niche-matched Instagram trending audio brief for the current video.',effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>{const t=getAgentTimelineState();const e=getEditorialState();return buildMusicBrief({niche:e.niche,goal:e.goal,pacingStyle:t.pacingStyle,cutsPer10Seconds:t.telemetry?.cutsPer10Seconds,audioStatus:t.audioStatus,duration:t.durationSeconds});}});
  registerEditorialActions(actions,getEditorialState);
}
