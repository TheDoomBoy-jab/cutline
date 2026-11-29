import {configFromEnv,postFromSameOrigin,clearSessionCookie,respond} from '../_lib/instagram.js';
export default function handler(req,res){
  let config;try{config=configFromEnv()}catch{return respond(res,503,{error:'instagram_configuration_invalid'})}
  if(!config)return respond(res,503,{error:'instagram_not_configured'});
  if(!postFromSameOrigin(req,config))return respond(res,403,{error:'request_not_allowed'});
  return respond(res,200,{connected:false},{'Set-Cookie':clearSessionCookie()});
}
