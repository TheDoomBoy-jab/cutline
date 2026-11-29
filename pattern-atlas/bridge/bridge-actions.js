import {patterns} from '../catalog.js';
export function registerActions(actions){actions.register({name:'list_patterns',description:'Read the public narrative pattern catalog and its structured beats.',effect:'read',availability:'bridge',callerOrigins:['*'],inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>({patterns})})}
