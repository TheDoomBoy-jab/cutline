import {configFromEnv,randomState,makeStateCookie,authorizeUrl,redirect,respond} from '../_lib/instagram.js';
export default function handler(req,res){
  if(req.method!=='GET')return respond(res,405,{error:'method_not_allowed'},{Allow:'GET'});
  try{const config=configFromEnv();if(!config)return respond(res,503,{error:'instagram_not_configured'});
    const state=randomState();redirect(res,authorizeUrl(config,state),[makeStateCookie(state)]);
  }catch{return respond(res,503,{error:'instagram_configuration_invalid'})}
}
