import {getAgentTimelineState,getEditorialState} from './app.js';
import {registerEditorialActions} from './editorial-actions.js';
import {getAccountReelsSnapshot} from './account-reels.js';
import {summarizeAccountPerformance} from './reel-briefing.js';
import {buildMusicBrief} from './music-advisor.js';
import {getSmartMergeSnapshot} from './smart-merge.js';
import {suggestTrimsAction} from './line-trims.js';
import {captionRequestForAgent,LANGUAGES,REGISTERS} from './caption-localizer.js';
import {brandRequestForAgent,brandReplyForAgent} from './brand-check.js';
export function registerActions(actions){
  actions.register({name:'get_timeline_findings',description:'Read local video measurements. Distinguish illustrative sample data from real video analysis.',effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>getAgentTimelineState()});
  actions.register({name:'get_recent_reel_performance',description:'Read the creator’s recent Instagram Reels and measured views, reach, saves, and shares from their connected account.',effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>summarizeAccountPerformance(getAccountReelsSnapshot())});
  actions.register({name:'get_music_brief',description:'Get the pacing- and niche-matched Instagram trending audio brief for the current video.',effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>{const t=getAgentTimelineState();const e=getEditorialState();return buildMusicBrief({niche:e.niche,goal:e.goal,pacingStyle:t.pacingStyle,cutsPer10Seconds:t.telemetry?.cutsPer10Seconds,audioStatus:t.audioStatus,duration:t.durationSeconds});}});
  actions.register({name:'get_smart_merge_results',description:'Read the Smart merge results when the visitor combines several raw clips into one take: clip count, raw and merged seconds, cuts by kind (repeated line, false start, stutter, filler, dead air), and per clip the kept seconds and delivery labels. Delivery labels are audio measurements (pace, pauses, fillers, volume), not a judgment of confidence. No transcript text or footage. If nothing is merged yet, tell the visitor to choose Many raw clips at the top of the studio.',effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>getSmartMergeSnapshot()});
  actions.register({name:'get_caption_request',description:'Read the caption lines on the page as a ready-made request for Lingo Bridge. Call only when the visitor asks to translate or adapt their captions. Changes nothing and sends nothing to the partner. Returns ok false with a reason when there are no captions yet.',effect:'read',inputSchema:{type:'object',properties:{target_language:{type:'string',enum:Object.keys(LANGUAGES)},register:{type:'string',enum:Object.keys(REGISTERS)}},required:['target_language','register'],additionalProperties:false},execute:args=>captionRequestForAgent(args)});
  actions.register({name:'get_brand_request',description:'Prepare the current edit for a review by Brand Desk. Call only when the visitor asks to check the video with the brand. Attaches the timings and captions privately and returns the exact request text to pass on. Sends nothing. Returns ok false with a reason when no video is ready.',effect:'read',slyData:{writes:['cut_sheet']},inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>brandRequestForAgent()});
  actions.register({name:'get_brand_reply',description:'Read the answer Brand Desk sent privately and show its notes beside the edit. Returns only the decision and how many notes there are. Changes nothing in the edit.',effect:'read',slyData:{reads:['brand_reply']},inputSchema:{type:'object',properties:{},additionalProperties:false},execute:(args,context)=>brandReplyForAgent(context)});
  actions.register(suggestTrimsAction());
  registerEditorialActions(actions,getEditorialState);
}
