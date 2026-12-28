import {randomBytes, createCipheriv, createDecipheriv, timingSafeEqual} from 'node:crypto';

const STATE_COOKIE='__Host-cutline-ig-state';
const SESSION_COOKIE='__Host-cutline-ig-session';
const PENDING_COOKIE='__Host-cutline-ig-pending';
const COOKIE_LIMIT=3900;

export function graphVersion(env=process.env){
  const version=env.CUTLINE_GRAPH_VERSION||'v27.0';
  if(!/^v\d+\.\d+$/.test(version))throw Error('Invalid Graph API version');
  return version;
}
export const graphHost=provider=>provider==='unified'?'graph.facebook.com':'graph.instagram.com';
export function configFromEnv(env=process.env){
  const {CUTLINE_INSTAGRAM_APP_ID:id,CUTLINE_INSTAGRAM_APP_SECRET:secret,CUTLINE_PUBLIC_ORIGIN:origin,CUTLINE_SESSION_KEY:rawKey}=env;
  if(!id||!secret||!origin||!rawKey)return null;
  if(!/^\d+$/.test(id))throw Error('CUTLINE_INSTAGRAM_APP_ID must be numeric');
  const url=new URL(origin);
  if(url.protocol!=='https:'||url.pathname!=='/'||url.search||url.hash||url.username||url.password)throw Error('CUTLINE_PUBLIC_ORIGIN must be an HTTPS origin');
  const key=Buffer.from(rawKey,'base64url');
  if(key.length!==32)throw Error('CUTLINE_SESSION_KEY must be 32 random bytes, base64url encoded');
  // A login configuration means Meta's Unified Login, which works with an Instagram
  // or a Facebook sign-in and is the only setup without a Page that offers songs.
  // Without one, Cutline uses the older Instagram Login, which has no songs.
  const loginConfig=env.CUTLINE_INSTAGRAM_LOGIN_CONFIG_ID||'';
  if(loginConfig&&!/^\d+$/.test(loginConfig))throw Error('CUTLINE_INSTAGRAM_LOGIN_CONFIG_ID must be numeric');
  return {id,secret,provider:loginConfig?'unified':'instagram',loginConfig,version:graphVersion(env),origin:url.origin,key,redirectUri:`${url.origin}/api/instagram/callback`};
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
export const pendingCookie=req=>cookieValue(req,PENDING_COOKIE);
export const makePendingCookie=value=>cookie(PENDING_COOKIE,value,600);
export const clearPendingCookie=()=>cookie(PENDING_COOKIE,'',0);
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
const SCOPES={
  unified:{basic:'instagram_basic',publish:'instagram_content_publish',insights:'instagram_manage_insights'},
  instagram:{basic:'instagram_business_basic',publish:'instagram_business_content_publish',insights:'instagram_business_manage_insights'},
};
export const allows=(connection,ability)=>Boolean(connection?.permissions?.includes(SCOPES[connection.provider]?.[ability]));

// iPads can say they are Macs, and get the computer version of the login.
export const isPhone=req=>req.headers['sec-ch-ua-mobile']==='?1'||/Mobi|Android|iPhone|iPad/i.test(req.headers['user-agent']||'');
export function authorizeUrl(config,state,phone=false){
  const unified=config.provider==='unified';
  const url=new URL(unified?'https://www.facebook.com/'+config.version+'/dialog/oauth':'https://www.instagram.com/oauth/authorize');
  url.searchParams.set('client_id',config.id);url.searchParams.set('redirect_uri',config.redirectUri);
  url.searchParams.set('response_type','code');url.searchParams.set('state',state);
  // Unified Login takes its permissions from the configuration in the Meta dashboard.
  // prompt=login shows both the Instagram and the Facebook option every time.
  if(unified){url.searchParams.set('config_id',config.loginConfig);url.searchParams.set('prompt','login');
    // On a computer Meta opens Instagram in a small window and waits for it. A phone gets no such
    // window, so without this Instagram has nowhere to return to and leaves people on their profile.
    if(phone)url.searchParams.set('display','popup');
  }
  else url.searchParams.set('scope',Object.values(SCOPES.instagram).join(','));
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
  if(!response.ok){
    // Meta's error numbers say what went wrong; its text can repeat what we sent, so leave it out.
    const {error}=await response.json().catch(()=>({}))??{};
    throw Error(`Instagram returned HTTP ${response.status}`+(error?.code?` (code ${Number(error.code)}, subcode ${Number(error.error_subcode)||0})`:''));
  }
  return response.json();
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
export const MAX_ACCOUNTS=12;
const isAccount=account=>/^\d{1,30}$/.test(account?.id??'')&&typeof account.username==='string'&&account.username;

/** Trades a login code for {token, permissions, expiresAt, accounts:[{id,username}]}. */
export async function exchangeCode(config,code){
  const login=await (config.provider==='unified'?exchangeUnified:exchangeInstagram)(config,code);
  const accounts=login.accounts.map(({id,username})=>({id:String(id),username:String(username)})).filter(isAccount);
  return {...login,accounts:accounts.slice(0,MAX_ACCOUNTS)};
}

async function exchangeUnified(config,code){
  const root='https://graph.facebook.com/'+config.version+'/';
  const grant=await getJson(root+'oauth/access_token?'+new URLSearchParams({client_id:config.id,client_secret:config.secret,redirect_uri:config.redirectUri,code}),{redirect:'error'});
  if(!grant?.access_token)throw Error('Meta did not return an access token');
  const token=grant.access_token,options={headers:{Authorization:'Bearer '+token},redirect:'error'};
  const [info,shared]=await Promise.all([
    getJson(root+'debug_token?'+new URLSearchParams({input_token:token,access_token:config.id+'|'+config.secret}),{redirect:'error'}),
    getJson(root+'me/assigned_instagram_accounts?fields=id,username&limit='+MAX_ACCOUNTS,options),
  ]);
  if(!info?.data?.is_valid)throw Error('Meta did not accept the new access token');
  // expires_at is 0 when the login configuration issues tokens that never expire.
  const expires=Number(info.data.expires_at)*1000;
  return {token,permissions:info.data.scopes??[],expiresAt:expires>0?expires:Date.now()+10*365*86400000,accounts:shared.data??[]};
}

async function exchangeInstagram(config,code){
  const body=new URLSearchParams({client_id:config.id,client_secret:config.secret,grant_type:'authorization_code',redirect_uri:config.redirectUri,code});
  const short=await getJson('https://api.instagram.com/oauth/access_token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});
  const grant=Array.isArray(short.data)?short.data[0]:short;
  if(!grant?.access_token)throw Error('No access token returned');
  const long=await getJson('https://graph.instagram.com/access_token?'+new URLSearchParams({grant_type:'ig_exchange_token',client_secret:config.secret,access_token:grant.access_token}),{redirect:'error'});
  const seconds=Number(long?.expires_in);
  if(!long?.access_token||!(seconds>0))throw Error('No long-lived token returned');
  const profile=await getJson('https://graph.instagram.com/'+config.version+'/me?fields=user_id,username',{headers:{Authorization:'Bearer '+long.access_token},redirect:'error'});
  const user=Array.isArray(profile.data)?profile.data[0]:profile;
  const permissions=Array.isArray(grant.permissions)?grant.permissions:String(grant.permissions??'').split(/[\s,]+/).filter(Boolean);
  return {token:long.access_token,permissions,expiresAt:Date.now()+seconds*1000,accounts:[{id:user?.user_id,username:user?.username}]};
}
