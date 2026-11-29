import {getAgentTimelineState,getEditorialState} from './app.js';
import {registerEditorialActions} from './editorial-actions.js';
export function registerActions(actions){actions.register({name:'get_timeline_findings',description:'Read local video measurements. Distinguish illustrative sample data from real video analysis.',effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>getAgentTimelineState()});registerEditorialActions(actions,getEditorialState)}
