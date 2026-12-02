import {FACEBOOK_PUBLISH, FACEBOOK_INSIGHTS, FACEBOOK_SCOPES, facebookGraphVersion} from './instagram-audio.js';
import {randomBytes, createCipheriv, createDecipheriv, timingSafeEqual} from 'node:crypto';

const STATE_COOKIE='__Host-cutline-ig-state';
const SESSION_COOKIE='__Host-cutline-ig-session';
const HOUR=60*60;
const COOKIE_LIMIT=3900;

export function configFromEnv(env=process.env){
  const {CUTLINE_INSTAGRAM_APP_ID:id,CUTLINE_INSTAGRAM_APP_SECRET:secret,CUTLINE_PUBLIC_ORIGIN:origin,CUTLINE_SESSION_KEY:rawKey}=env;
  if(!id||!secret||!origin||!rawKey)return null;
  if(!/^\d+$/.test(id))throw Error('CUTLINE_INSTAGRAM_APP_ID must be numeric');
  const url=new URL(origin);
  if(url.protocol!=='https:'||url.pathname!=='/'||url.search||url.hash||url.username||url.password)throw Error('CUTLINE_PUBLIC_ORIGIN must be an HTTPS origin');
  const key=Buffer.from(rawKey,'base64url');
  if(key.length!==32)throw Error('CUTLINE_SESSION_KEY must be 32 random bytes, base64url encoded');
  const provider = env.CUTLINE_INSTAGRAM_LOGIN || 'instagram';
  if (!['instagram','facebook'].includes(provider)) throw Error('Unsupported Instagram login');
  const facebookLoginConfig = env.CUTLINE_FACEBOOK_LOGIN_CONFIG_ID || '';
  if (facebookLoginConfig && !/^\d+$/.test(facebookLoginConfig)) throw Error('Facebook Login configuration ID must be numeric');
  const facebookPageAccount = env.CUTLINE_FACEBOOK_IG_ACCOUNT_ID || '';
  if (facebookPageAccount && !/^\d+$/.test(facebookPageAccount)) throw Error('Instagram account ID must be numeric');
  return {id,secret,provider,facebookLoginConfig,facebookPageAccount,origin:url.origin,key,redirectUri:`${url.origin}/api/instagram/callback`};
}
export function cookieValue(req,name){
  const header=req.headers.cookie||'';
  for(const item of header.split(';')){const [key,...rest]=item.trim().split('=');if(key===name)return rest.join('=')}
  return null;
}
export function stateCookie(req){return cookieValue(req,STATE_COOKIE)}
export function sessionCookie(req){return cookieValue(req,SESSION_COOKIE)}
export function randomState(){return randomBytes(32).toString('base64url')}
export function equalState(left,right){
  if(typeof left!=='string'||typeof right!=='string'||left.length!==right.length||left.length>100)return false;
  const leftBytes=Buffer.from(left),rightBytes=Buffer.from(right);
  return leftBytes.length===rightBytes.length&&timingSafeEqual(leftBytes,rightBytes);
}
function cookie(name,value,maxAge){return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`}
export const makeStateCookie=value=>cookie(STATE_COOKIE,value,600);
export const clearStateCookie=()=>cookie(STATE_COOKIE,'',0);
export const makeSessionCookie=(value,maxAge)=>cookie(SESSION_COOKIE,value,maxAge);
export const clearSessionCookie=()=>cookie(SESSION_COOKIE,'',0);
export function seal(value,key){
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
  const body=Buffer.concat([cipher.update(JSON.stringify(value),'utf8'),cipher.final()]);
  const output=Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64url');
  if(output.length>COOKIE_LIMIT)throw Error('Session is too large for a cookie');
  return output;
}
export function unseal(value,key){
  try{if(!value||value.length>COOKIE_LIMIT)return null;const data=Buffer.from(value,'base64url');if(data.length<29)return null;
    const decipher=createDecipheriv('aes-256-gcm',key,data.subarray(0,12));decipher.setAuthTag(data.subarray(12,28));
    const parsed=JSON.parse(Buffer.concat([decipher.update(data.subarray(28)),decipher.final()]).toString('utf8'));
    return parsed&&typeof parsed==='object'?parsed:null;
  }catch{return null}
}
export const PUBLISH_SCOPE = 'instagram_business_content_publish';
export const INSIGHTS_SCOPE = 'instagram_business_manage_insights';

export const publishScope = provider => provider === 'facebook' ? FACEBOOK_PUBLISH : PUBLISH_SCOPE;
export const insightsScope = provider => provider === 'facebook' ? FACEBOOK_INSIGHTS : INSIGHTS_SCOPE;

export function authorizeUrl(config,state){
  const facebook = config.provider === 'facebook';
  const url=new URL(facebook ? 'https://www.facebook.com/' + facebookGraphVersion() + '/dialog/oauth'
    : 'https://www.instagram.com/oauth/authorize');
  url.searchParams.set('client_id',config.id);url.searchParams.set('redirect_uri',config.redirectUri);
  url.searchParams.set('response_type','code');url.searchParams.set('scope',(facebook ? FACEBOOK_SCOPES : ['instagram_business_basic', PUBLISH_SCOPE, INSIGHTS_SCOPE]).join(','));url.searchParams.set('state',state);
  if (facebook && config.facebookLoginConfig) {
    url.searchParams.set('config_id',config.facebookLoginConfig);
    url.searchParams.set('override_default_response_type','true');
  }
  return url.href;
}
export function respond(res,status,body,headers={}){res.writeHead(status,{'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff',...headers});res.end(JSON.stringify(body))}
export function redirect(res,url,cookies=[]){res.writeHead(303,{'Location':url,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','Set-Cookie':cookies});res.end()}
export function postFromSameOrigin(req,config){
  if(req.method!=='POST')return false;
  const origin=req.headers.origin;
  return origin===config.origin;
}
export async function getJson(url,options={}){
  const response=await fetch(url,{...options,signal:AbortSignal.timeout(10000),cache:'no-store'});
  if(!response.ok)throw Error(`Instagram returned HTTP ${response.status}`);
  return response.json();
}
export function validSession(req,config){
  const raw=sessionCookie(req);if(!raw)return null;
  const session=unseal(raw,config.key);
  if(!session||(session.provider || 'instagram') !== config.provider||!session.token||!session.userId||!session.username||!Number.isFinite(session.expiresAt)||session.expiresAt<=Date.now())return null;
  return session;
}
export function isPublicHttpsUrl(value){
  try{
    const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password)return false;
    const host=url.hostname.toLowerCase();
    if(host==='localhost'||host.endsWith('.local')||host.endsWith('.localhost')||host==='[::1]')return false;
    if(/^(\d+\.){3}\d+$/.test(host)){
      const [a,b]=host.split('.').map(Number);
      if(a===10||a===127||a===0||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&b===168))return false;
    }
    return true;
  }catch{return false}
}
export async function readJsonBody(req,maxBytes=16384){
  if (req.body != null) {
    const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(body) > maxBytes) throw Error('Request body too large');
    return typeof req.body === 'string' ? JSON.parse(body) : req.body;
  }
  const chunks=[];let total=0;
  for await(const chunk of req){
    total+=chunk.length;
    if(total>maxBytes)throw Error('Request body too large');
    chunks.push(chunk);
  }
  if(!chunks.length)return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export const SESSION_AGE=60*24*60*60;
export const ONE_HOUR=HOUR;

export async function exchangeInstagramCode(config, code) {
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
  return {
    token:long.access_token, permissions, expiry:Number(long.expires_in),
    userId:String(user.user_id), username:String(user.username),
  };
}
