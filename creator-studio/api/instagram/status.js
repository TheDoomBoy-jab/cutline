import {configFromEnv,sessionCookie,unseal,respond} from '../_lib/instagram.js';
export default function handler(req,res){
  if(req.method!=='GET')return respond(res,405,{error:'method_not_allowed'},{Allow:'GET'});
  let config;try{config=configFromEnv()}catch{return respond(res,503,{configured:false,error:'instagram_configuration_invalid'})}
  if(!config)return respond(res,200,{configured:false,connected:false});
  const session=unseal(sessionCookie(req),config.key),connected=Boolean(session?.token&&session?.userId&&session?.username&&session?.expiresAt>Date.now());
  return respond(res,200,{configured:true,connected,...(connected?{username:session.username,expiresAt:new Date(session.expiresAt).toISOString()}: {})});
}
