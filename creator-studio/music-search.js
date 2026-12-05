const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));

export async function waitForMusicSearch({jobId,auth,request=fetch,delay=pause,now=Date.now,onProgress=()=>{},
  intervalMs=2500,timeoutMs=180000}) {
  const deadline=now()+timeoutMs;
  let transientFailures=0;
  while(now()<deadline) {
    await delay(intervalMs);
    onProgress(Math.max(0,timeoutMs-(deadline-now())));
    try {
      const response=await request('/api/music',{method:'POST',headers:{'Content-Type':'application/json',Authorization:auth},
        body:JSON.stringify({action:'status',jobId}),signal:AbortSignal.timeout(12000)});
      const data=await response.json();
      if(!response.ok) {
        if(response.status===429 || response.status>=500) throw Error(data.error || 'Music search is temporarily unavailable.');
        throw Object.assign(Error(data.error || 'Music search failed.'),{permanent:true});
      }
      transientFailures=0;
      if(data.state==='failed') throw Object.assign(Error(data.error || 'Music search failed.'),{permanent:true});
      if(data.state==='ready' && data.kind==='search') return data;
      if(data.state!=='searching') throw Object.assign(Error('Music search returned an unexpected result.'),{permanent:true});
    } catch(error) {
      if(error.permanent) throw error;
      if(++transientFailures>=3) throw Error('Music search lost its connection. Please try again.');
    }
  }
  throw Error('Music search is taking too long. Try another source or upload audio.');
}
