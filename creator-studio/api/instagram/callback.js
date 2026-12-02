import {exchangeFacebookCode} from '../_lib/instagram-audio.js';
import {configFromEnv,randomState,validSession,stateCookie,equalState,clearStateCookie,makeSessionCookie,seal,getJson,redirect,respond} from '../_lib/instagram.js';
export default async function handler(req,res){
  if(req.method!=='GET')return respond(res,405,{error:'method_not_allowed'},{Allow:'GET'});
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
    const body=new URLSearchParams({client_id:config.id,client_secret:config.secret,grant_type:'authorization_code',redirect_uri:config.redirectUri,code});
    const short=await getJson('https://api.instagram.com/oauth/access_token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});
    const grant=Array.isArray(short.data)?short.data.length===1?short.data[0]:null:short;
    if(!grant?.access_token)throw Error('No access token returned');
    const exchange=new URL('https://graph.instagram.com/access_token');exchange.searchParams.set('grant_type','ig_exchange_token');exchange.searchParams.set('client_secret',config.secret);exchange.searchParams.set('access_token',grant.access_token);
    const long=await getJson(exchange);
    if(!long?.access_token||!Number.isFinite(Number(long.expires_in))||Number(long.expires_in)<=0)throw Error('No long-lived token returned');
    const profile=await getJson('https://graph.instagram.com/me?fields=user_id,username',{headers:{Authorization:`Bearer ${long.access_token}`}});
    const user=Array.isArray(profile.data)?profile.data.length===1?profile.data[0]:null:profile;
    if(!user?.username||!user?.user_id)throw Error('Profile unavailable');
    const permissions = Array.isArray(grant.permissions) ? grant.permissions
      : typeof grant.permissions === 'string' ? grant.permissions.split(/[\s,]+/) : [];
    return connected(req, res, config, {
      token:long.access_token, permissions, expiry:Number(long.expires_in),
      userId:String(user.user_id), username:String(user.username),
    });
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
