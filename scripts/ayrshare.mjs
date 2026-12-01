import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

async function main(){
  const [media, captionPath, action]=process.argv.slice(2);
  if(!media || !captionPath || (action && action!=='--submit'))throw Error('Usage: npm run instagram:draft -- HTTPS_MP4_URL post.txt [--submit]');
  const url=new URL(media);
  if(url.protocol!=='https:'||url.username||url.password)throw Error('Provide a direct HTTPS link to the exported MP4.');
  const post=(await readFile(captionPath,'utf8')).trim();
  const body={platforms:['instagram'],mediaUrls:[url.href],post,requiresApproval:true,instagramOptions:{shareReelsFeed:true}};
  if(!action){console.log('Preview only. Instagram Reel awaiting approval.\n'+post);return;}
  const key=process.env.AYRSHARE_API_KEY;
  if(!key)throw Error('Set AYRSHARE_API_KEY locally before submitting.');
  const headers={'Content-Type':'application/json',Authorization:'Bearer '+key};
  if(process.env.AYRSHARE_PROFILE_KEY)headers['Profile-Key']=process.env.AYRSHARE_PROFILE_KEY;
  body.idempotencyKey=createHash('sha256').update(JSON.stringify(body)).digest('hex');
  const response=await fetch('https://api.ayrshare.com/api/post',{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
  const result=await response.json();
  if(!response.ok||result.status==='error')throw Error('Ayrshare did not accept this draft. Check your account, media URL and approval workflow.');
  console.log('Ayrshare response:',result.status,result.id??'');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
