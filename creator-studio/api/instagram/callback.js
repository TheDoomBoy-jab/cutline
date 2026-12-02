import {completeDirectConnection, isDirectCallback} from '../_lib/instagram-connections.js';
import {exchangeFacebookCode} from '../_lib/instagram-audio.js';
import {configFromEnv,randomState,validSession,stateCookie,equalState,clearStateCookie,makeSessionCookie,seal,getJson,exchangeInstagramCode,redirect,respond} from '../_lib/instagram.js';
export default async function handler(req,res){
  if(req.method!=='GET')return respond(res,405,{error:'method_not_allowed'},{Allow:'GET'});
  if (isDirectCallback(req)) return completeDirectConnection(req, res);
  let config;try{config=configFromEnv()}catch{return respond(res,503,{error:'instagram_configuration_invalid'})}
  if(!config)return respond(res,503,{error:'instagram_not_configured'});
  const url=new URL(req.url,config.origin),state=url.searchParams.get('state');
  if(!equalState(state,stateCookie(req)))return redirect(res,`${config.origin}/?instagram=invalid_state`);
  if(url.searchParams.has('error'))return redirect(res,`${config.origin}/?instagram=cancelled`,[clearStateCookie()]);
  const code=url.searchParams.get('code');
  if(!code||code.length>4096)return redirect(res,`${config.origin}/?instagram=missing_code`,[clearStateCookie()]);
  try{
    if (config.provider === 'facebook') {
      const login = await exchangeFacebookCode(config, code, getJson);
      if (!login) return redirect(res,config.origin + '/?instagram=choose_page', [clearStateCookie()]);
      return connected(req, res, config, login);
    }
    return connected(req, res, config, await exchangeInstagramCode(config, code));
  }catch{return redirect(res,`${config.origin}/?instagram=connection_failed`,[clearStateCookie()])}
}

function connected(req, res, config, {token,permissions,expiry,userId,username}) {
  const expiresAt = Date.now() + expiry * 1000;
  const current = validSession(req, config);
  const workflowStorage = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN;
  const grantId = current?.userId === userId && current.grantId ? current.grantId
    : workflowStorage ? randomState() : null;
  const session = seal({token,grantId,permissions,userId,username,expiresAt,provider:config.provider},config.key);
  const maxAge = Math.min(Math.floor(expiry),60*24*60*60);
  return redirect(res,config.origin + '/?instagram=connected',[clearStateCookie(),makeSessionCookie(session,maxAge)]);
}
