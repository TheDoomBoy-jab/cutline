import {openAccount} from './instagram-connections.js';
import {VaultError} from './vault.js';
import {respond,readJsonBody,postFromSameOrigin} from './instagram.js';
import {aiConfig} from './ai-config.js';

export function createCreatorAiHandler({authenticate=openAccount,request=(...a)=>fetch(...a),env=process.env,now=Date.now}={}) {
  const usage=new Map();
  return async(req,res)=>{
    const ai=aiConfig(env),key=ai.creatorKey,model=ai.creatorModel;
    if(req.method==='GET')return respond(res,200,{configured:Boolean(key&&model),model:model||null});
    if(req.method!=='POST')return respond(res,405,{error:'Use POST.'});
    const host=req.headers['x-forwarded-host']||req.headers.host;
    const proto=req.headers['x-forwarded-proto']||(host?.startsWith('localhost')?'http':'https');
    if(!host||!postFromSameOrigin(req,{origin:`${proto}://${host}`}))return respond(res,403,{error:'Cross-origin AI requests are not allowed.'});
    let slot;
    try {
      const account=await authenticate(req);
      if(!key||!model)return respond(res,503,{error:'Cutline AI is awaiting configuration.'});
      const body=await readJsonBody(req,262144);
      if(!Array.isArray(body.messages)||!body.messages.length||body.messages.length>8||body.messages.some(m=>!['system','user'].includes(m?.role)))return respond(res,400,{error:'Invalid AI request.'});
      const time=now();
      for(const [id,value] of usage)if(time-value.start>=60000&&!value.active)usage.delete(id);
      slot=usage.get(account.owner);
      if(!slot){if(usage.size>=2000)return respond(res,503,{error:'AI is busy. Please retry shortly.'});slot={start:time,count:0,active:0};usage.set(account.owner,slot);}
      if(slot.active>=2||slot.count>=12)return respond(res,429,{error:'Please wait a minute before requesting more AI suggestions.'});
      slot.count++;slot.active++;
      try {
        const upstream=await request(ai.chatCompletionsUrl,{
          method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},redirect:'error',signal:AbortSignal.timeout(ai.timeoutMs),
          body:JSON.stringify({model,messages:body.messages,stream:false,max_tokens:4096,response_format:{type:'json_object'}})});
        if(!upstream.ok)return respond(res,upstream.status===429?429:502,{error:upstream.status===429?'Gemini is busy or its quota is exhausted. Try again shortly.':'Gemini could not complete this request. Please retry.'});
        const data=await upstream.json(),content=data.choices?.[0]?.message?.content;
        if(typeof content!=='string'||!content.trim())throw Error('Empty response');
        return respond(res,200,{content,model});
      }finally{slot.active--;}
    }catch(error){return respond(res,error instanceof VaultError?error.status:502,{error:error instanceof VaultError?error.message:'AI suggestions could not finish. Please retry.'});}
  };
}
export default createCreatorAiHandler();
