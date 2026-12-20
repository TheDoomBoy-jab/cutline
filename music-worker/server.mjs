import {createServer} from 'node:http';
import {mkdir, mkdtemp, rm, stat, readFile, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright-core';
import {searchInput, searchUrl, parseTracks, sourceUrl, clipSeconds, ffmpegArgs, newTicket, clipLifetimeMs, fastCatalogSearch, fastDeezerFullSearch, findFastPreviewUrl, isAllowedPreviewUrl, resolvePrepareItem, waitForTrackAudio, DOWNLOAD_BUTTON, lucidaPageNote, fallbackServices, pickMatchingTrack} from './lib.mjs';
import {browserMode, openRemotePage, waitForLucida, waitForTrackResults} from './browser.mjs';
import {createWorkQueue} from './queue.mjs';

const secret = process.env.CUTLINE_MUSIC_WORKER_TOKEN || '';
if (secret.length < 32) throw Error('Set CUTLINE_MUSIC_WORKER_TOKEN to at least 32 random characters.');
const origin = process.env.CUTLINE_MUSIC_ALLOWED_ORIGIN || 'http://localhost:8088';
const publicUrl = new URL(process.env.CUTLINE_MUSIC_PUBLIC_URL || 'http://127.0.0.1:8094');
const port = Number(process.env.PORT || 8094);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT.');
const profile = resolve(process.env.CUTLINE_MUSIC_PROFILE || './music-worker-profile');
const temp = resolve(process.env.CUTLINE_MUSIC_TEMP || join(tmpdir(),'cutline-music'));
const browserConfig = browserMode();
if (browserConfig.mode === 'local') await mkdir(profile,{recursive:true,mode:0o700});
await mkdir(temp,{recursive:true,mode:0o700});
const context = browserConfig.mode === 'local' ? await chromium.launchPersistentContext(profile, {
  ...(process.env.CUTLINE_MUSIC_CHROME_PATH
    ? {executablePath:process.env.CUTLINE_MUSIC_CHROME_PATH}
    : {channel:process.env.CUTLINE_MUSIC_CHROME_CHANNEL || 'chrome'}),
  headless:process.env.CUTLINE_MUSIC_HEADLESS === '1',
  acceptDownloads:true,
}) : null;
const verificationPage=context ? (context.pages()[0] || await context.newPage()) : null;
verificationPage?.goto('https://lucida.to/',{waitUntil:'domcontentloaded',timeout:25000}).catch(()=>{});
const found = new Map();
const clips = new Map();
const jobs = new Map();
const browserQueue=createWorkQueue(browserConfig.mode==='brightdata'?2:1);

function json(res,status,data) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(data));
}
async function body(req) {
  let text='';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 8192) throw Error('Request is too large.');
  }
  return JSON.parse(text || '{}');
}
async function withPage(task, signal = null) {
  if (signal?.aborted) throw Error('Search cancelled.');
  return browserQueue.run(async()=>{
    if (signal?.aborted) throw Error('Search cancelled.');
    let page, remote;
    const onAbort = () => { page?.close().catch(()=>{}); remote?.close().catch(()=>{}); };
    signal?.addEventListener('abort', onAbort, {once: true});
    try {
      if (browserConfig.mode === 'brightdata') {
        remote=await openRemotePage(browserConfig.endpoint, signal);
        page=remote.page;
      } else page=await context.newPage();
      if (signal?.aborted) throw Error('Search cancelled.');
      return await task(page);
    } finally {
      signal?.removeEventListener('abort', onAbort);
      await page?.close().catch(()=>{});
      await remote?.close().catch(()=>{});
    }
  });
}
async function downloadPreviewToFile(previewUrl, destPath) {
  if (!isAllowedPreviewUrl(previewUrl)) throw Error('Unsupported preview audio source.');
  const res = await fetch(previewUrl, {redirect: 'error', signal: AbortSignal.timeout(10000)});
  if (!res.ok) throw Error('Preview audio unavailable.');
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (!bytes.length || bytes.length > 25_000_000) throw Error('Invalid preview audio size.');
  await writeFile(destPath, bytes);
}

async function search(input, signal = null) {
  const {query, service} = searchInput(input);
  if (service === 'deezer' && input.fullTrack) {
    const deezerFull = await fastDeezerFullSearch(query);
    if (deezerFull.length) {
      for (const track of deezerFull) found.set(track.id, {...track, expires: Date.now() + clipLifetimeMs});
      return {tracks: deezerFull.map(({id, title, artist}) => ({id, title, artist, previewOnly: false}))};
    }
  }
  const targetUrl = searchUrl(input);
  const fastPromise = input.fullTrack ? Promise.resolve([]) : fastCatalogSearch(query).catch(() => []);
  const lucidaPromise = withPage(async page => {
    await page.goto(targetUrl,{waitUntil:'domcontentloaded',timeout:browserConfig.mode==='brightdata'?25000:15000});
    if (signal?.aborted) throw Error('Search cancelled.');
    await waitForLucida(page,browserConfig.mode);
    if (signal?.aborted) throw Error('Search cancelled.');
    await waitForTrackResults(page);
    const rows=await page.locator('a[href^="/?url="]').evaluateAll(anchors=>anchors.map(a=>({
      url:new URL(a.getAttribute('href'),location.origin).searchParams.get('url'),
      title:a.querySelector('h1')?.textContent || '',
      artist:a.querySelector('h2')?.textContent || a.parentElement?.querySelector('h2')?.textContent || '',
    })));
    return parseTracks(rows);
  }, signal);

  const fastTracks = await fastPromise;
  let tracks = [];
  if (fastTracks.length) {
    // Keep search under 5s across all platforms: use Lucida only if it responds within 3.5s
    const winner = await Promise.race([
      lucidaPromise.then(t => (t.length ? t : null)).catch(() => null),
      new Promise(resolve => setTimeout(() => resolve(null), 3500)),
    ]);
    tracks = winner || fastTracks;
  } else {
    tracks = await lucidaPromise;
  }
  for (const track of tracks) found.set(track.id,{...track,expires:Date.now()+clipLifetimeMs});
  return {tracks:tracks.map(({id,title,artist,previewUrl})=>({id,title,artist,previewOnly:Boolean(previewUrl)}))};
}
function transcode(input,output,duration,fullTrack=false) {
  return new Promise((resolve,reject)=>{
    const proc=spawn('ffmpeg',ffmpegArgs(input,output,duration,fullTrack),{stdio:['ignore','ignore','pipe']});
    let error='';
    proc.stderr.on('data',chunk=>{error=(error+chunk).slice(-1000);});
    const timer=setTimeout(()=>proc.kill('SIGKILL'),45000);
    proc.on('error',reject);
    proc.on('close',code=>{clearTimeout(timer);code===0?resolve():reject(Error('Audio conversion failed. '+error));});
  });
}
// Open a track on Lucida and wait for its download button. Lucida fetches the
// track's details after the page loads, which can take well over 10 s through a
// remote browser, and shows an error instead of the button when its source
// can't serve the track. Throws with Lucida's own message in that case.
async function openLucidaTrack(page, trackUrl, fullTrack) {
  await page.goto('https://lucida.to/?url='+encodeURIComponent(trackUrl),{waitUntil:'domcontentloaded',timeout:browserConfig.mode==='brightdata'?45000:25000});
  await waitForLucida(page,browserConfig.mode);
  const button = page.getByRole('button',{name:DOWNLOAD_BUTTON}).first();
  try {
    await button.waitFor({state:'visible',timeout:fullTrack?35000:15000});
    return button;
  } catch {
    const text = await page.evaluate(() => document.body?.innerText || '').catch(() => '');
    const note = lucidaPageNote(text);
    throw Error(`Lucida did not offer a download for this track${note ? ` (it said: "${note}")` : ''}. Try another music source or upload your audio.`);
  }
}
async function findOnLucida(page, service, item) {
  const query = `${item.title} ${item.artist || ''}`.trim().slice(0, 100);
  await page.goto(searchUrl({query, service}),{waitUntil:'domcontentloaded',timeout:browserConfig.mode==='brightdata'?45000:25000});
  await waitForLucida(page,browserConfig.mode);
  await waitForTrackResults(page, 15000);
  const rows=await page.locator('a[href^="/?url="]').evaluateAll(anchors=>anchors.map(a=>({
    url:new URL(a.getAttribute('href'),location.origin).searchParams.get('url'),
    title:a.querySelector('h1')?.textContent || '',
    artist:a.querySelector('h2')?.textContent || a.parentElement?.querySelector('h2')?.textContent || '',
  })));
  return pickMatchingTrack(rows, item);
}
async function prepare(input, signal = null, onStage = () => {}) {
  const item = resolvePrepareItem(found, input);
  if (input.fullTrack && item.previewUrl) throw Error("This source only provides a preview. Search full songs or upload your audio.");
  const requestedDuration=clipSeconds(input.duration);
  const duration=Math.min(180, Math.max(requestedDuration + 30, 60));
  const dir=await mkdtemp(join(temp,'clip-'));
  const original=join(dir,'source');
  let previewOnly=Boolean(item.previewUrl);
  try {
    if (item.previewUrl) {
      onStage('downloading');
      await downloadPreviewToFile(item.previewUrl, original);
    } else {
      try {
        onStage('connecting');
        await withPage(async page=>{
          const url=sourceUrl(item.url);
          onStage('loading');
          let downloadButton;
          try {
            downloadButton = await openLucidaTrack(page, url, input.fullTrack === true);
          } catch (firstError) {
            // Lucida's sources go down one at a time (often Deezer). For full songs,
            // look the same song up on other Lucida sources before giving up.
            if (!input.fullTrack || !item.title) throw firstError;
            downloadButton = null;
            onStage('retrying');
            for (const service of fallbackServices(url)) {
              if (signal?.aborted) break;
              const alt = await findOnLucida(page, service, item).catch(() => null);
              if (!alt) continue;
              downloadButton = await openLucidaTrack(page, alt, true).catch(() => null);
              if (downloadButton) break;
            }
            if (!downloadButton) throw firstError;
          }
          // Largest audio response seen after the download click. Responses from
          // before the click (page previews, ads) are ignored.
          let capturedAudio = null;
          let armed = false;
          let resolveCaptured = null;
          const minAudioBytes = input.fullTrack ? 600_000 : 30_000;
          const capturedPromise = new Promise(resolve => { resolveCaptured = resolve; });
          const onResponse = async (res) => {
            try {
              if (!armed || res.status() !== 200) return;
              if (input.fullTrack && isAllowedPreviewUrl(res.url())) return;
              const headers = res.headers();
              if (headers['content-range']) return;
              const ct = (headers['content-type'] || '').toLowerCase();
              if (ct.startsWith('audio/') || ct.includes('octet-stream')) {
                const buf = await res.body();
                if (buf && buf.length >= minAudioBytes && (!capturedAudio || buf.length > capturedAudio.length)) {
                  capturedAudio = buf;
                  resolveCaptured?.({kind: 'response'});
                }
              }
            } catch {}
          };
          page.on('response', onResponse);
          onStage('downloading');
          const downloadPromise = page.waitForEvent('download',{timeout:input.fullTrack?60000:12000})
            .then(transfer => (transfer ? {kind: 'download', transfer} : null))
            .catch(() => null);
          try {
            armed = true;
            await downloadButton.click({timeout:10000});
            const outcome = await waitForTrackAudio({download: downloadPromise, captured: capturedPromise, fullTrack: input.fullTrack === true});
            if (outcome?.kind === 'response' && capturedAudio) {
              await writeFile(original, capturedAudio);
              return;
            }
            if (!outcome?.transfer) {
              if (capturedAudio) {
                await writeFile(original, capturedAudio);
                return;
              }
              throw Error('Lucida did not deliver this track. Try another source or upload an audio file.');
            }
            try { await outcome.transfer.saveAs(original); }
            catch {
              if (capturedAudio) {
                await writeFile(original, capturedAudio);
                return;
              }
              throw Error('Bright Data opened the track, but its remote browser did not transfer the download to Cutline.');
            }
          } finally {
            page.off('response', onResponse);
            resolveCaptured?.(null);
          }
        }, signal);
      } catch (lucidaErr) {
        if(input.fullTrack) throw lucidaErr;
        const fallbackPreview = await findFastPreviewUrl(item.title, item.artist).catch(() => null);
        if (!fallbackPreview) throw lucidaErr;
        await downloadPreviewToFile(fallbackPreview, original);
        previewOnly=true;
      }
    }
    if ((await stat(original)).size>100_000_000) throw Error('Source track is too large.');
    onStage('converting');
    const output=join(dir,'music.mp3');
    await transcode(original,output,duration,input.fullTrack===true);
    const size=(await stat(output)).size;
    if (!size || size>(input.fullTrack?25_000_000:5_000_000)) throw Error('Converted track is too large.');
    await rm(original,{force:true});
    const ticket=newTicket();
    clips.set(ticket,{file:output,dir,expires:Date.now()+clipLifetimeMs});
    found.delete(item.id);
    return {downloadUrl:new URL('/clips/'+ticket,publicUrl).href,expiresAt:Date.now()+clipLifetimeMs,bytes:size,
      title:item.title,artist:item.artist,previewOnly};
  } catch(error) { await rm(dir,{recursive:true,force:true}); throw error; }
}
function startPrepare(input) {
  resolvePrepareItem(found, input);
  clipSeconds(input.duration);
  const jobId=randomUUID();
  const controller=new AbortController();
  const timeoutMs=input.fullTrack?210000:60000;
  const timer=setTimeout(()=>controller.abort(Error('Music preparation timed out. Try another source or upload your audio.')),timeoutMs);
  const job={state:'preparing',kind:'prepare',stage:'connecting',controller,expires:Date.now()+10*60*1000};
  jobs.set(jobId,job);
  const setStage=stage=>{
    if(controller.signal.aborted) return;
    const current=jobs.get(jobId);
    if(current && current.state==='preparing') current.stage=stage;
  };
  prepare(input, controller.signal, setStage).then(result=>{
    clearTimeout(timer);
    if(controller.signal.aborted) return;
    jobs.set(jobId,{state:'ready',kind:'prepare',...result,expires:Date.now()+clipLifetimeMs});
  }).catch(error=>{
    clearTimeout(timer);
    if(controller.signal.aborted) {
      jobs.set(jobId,{state:'failed',kind:'prepare',error:controller.signal.reason?.message || 'Preparation cancelled.',expires:Date.now()+60*1000});
      return;
    }
    jobs.set(jobId,{state:'failed',kind:'prepare',error:error?.message || 'Could not prepare track.',expires:Date.now()+clipLifetimeMs});
  });
  return {jobId};
}
function startSearch(input) {
  searchUrl(input);
  const jobId=randomUUID();
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(Error('Music search timed out. Try Deezer (fastest) or Short previews (<1s, instant).')),26000);
  jobs.set(jobId,{state:'searching',kind:'search',controller,expires:Date.now()+10*60*1000});
  search(input, controller.signal).then(result=>{
    clearTimeout(timer);
    if(controller.signal.aborted) return;
    jobs.set(jobId,{state:'ready',kind:'search',...result,expires:Date.now()+clipLifetimeMs});
  }).catch(error=>{
    clearTimeout(timer);
    if(controller.signal.aborted) {
      jobs.set(jobId,{state:'failed',kind:'search',error:controller.signal.reason?.message || 'Search cancelled.',expires:Date.now()+60*1000});
      return;
    }
    jobs.set(jobId,{state:'failed',kind:'search',error:error?.message || 'Music search failed.',expires:Date.now()+clipLifetimeMs});
  });
  return {jobId};
}

const cleanup=setInterval(()=>{
  const now=Date.now();
  for(const [id,item] of found) if(item.expires<now) found.delete(id);
  for(const [ticket,item] of clips) if(item.expires<now) {clips.delete(ticket);rm(item.dir,{recursive:true,force:true}).catch(()=>{});}
  for(const [id,item] of jobs) if(item.expires<now) jobs.delete(id);
},60000);
const server=createServer(async(req,res)=>{
  const reqOrigin=req.headers.origin;
  if(reqOrigin && reqOrigin!==origin) return json(res,403,{error:'Origin not allowed.'});
  if(reqOrigin) {
    res.setHeader('Access-Control-Allow-Origin',origin);
    res.setHeader('Vary','Origin');
    res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
  }
  if(req.method==='OPTIONS') {res.writeHead(204);return res.end();}
  try {
    if(req.method==='GET' && /^\/clips\/[A-Za-z0-9_-]{43}$/.test(req.url || '')) {
      const ticket=req.url.slice(7);
      const clip=clips.get(ticket);
      if(!clip || clip.expires<Date.now()) return json(res,404,{error:'Clip expired.'});
      const bytes=await readFile(clip.file);
      clips.delete(ticket);
      res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':bytes.length,'Cache-Control':'no-store',
        'Content-Disposition':'attachment; filename="cutline-music.mp3"','X-Content-Type-Options':'nosniff'});
      res.end(bytes,()=>rm(clip.dir,{recursive:true,force:true}).catch(()=>{}));
      return;
    }
    if(req.method==='GET' && req.url==='/health') return json(res,200,{alive:true});
    if(req.headers.authorization!==`Bearer ${secret}`) return json(res,401,{error:'Unauthorized.'});
    if(req.method==='GET' && req.url==='/status') {
      const features=['deezer-fast','prepare-url','cancel'];
      if(browserConfig.mode==='brightdata') return json(res,200,{mode:'brightdata',configured:true,features});
      const title=await verificationPage.title().catch(()=> '');
      return json(res,200,{ready:Boolean(title)&&!/(Just a moment|security verification)/i.test(title),
        needsVerification:/(Just a moment|security verification)/i.test(title),features});
    }
    if(req.method==='GET' && /^\/jobs\/[a-f0-9-]{36}$/.test(req.url || '')) {
      const job=jobs.get(req.url.slice(6));
      if(!job || job.expires<Date.now()) return json(res,404,{error:'Music job expired.'});
      const {expires,controller,...publicJob}=job;
      return json(res,200,publicJob);
    }
    if(req.method!=='POST') return json(res,405,{error:'Use POST.'});
    if(req.url==='/search') return json(res,202,startSearch(await body(req)));
    if(req.url==='/prepare') return json(res,202,startPrepare(await body(req)));
    if(/^\/cancel\/[a-f0-9-]{36}$/.test(req.url || '')) {
      const id=req.url.slice(8);
      const job=jobs.get(id);
      job?.controller?.abort(Error(job?.kind==='prepare'?'Preparation cancelled.':'Search cancelled.'));
      if(job && (job.state==='searching' || job.state==='preparing')) {
        jobs.set(id,{state:'failed',kind:job.kind,error:job.kind==='prepare'?'Preparation cancelled.':'Search cancelled.',expires:Date.now()+60*1000});
      }
      return json(res,200,{cancelled:Boolean(job)});
    }
    return json(res,404,{error:'Not found.'});
  } catch(error) {
    const message=error?.message || 'Music worker failed.';
    const status=/busy/i.test(message)?429:/verification/i.test(message)?503:400;
    return json(res,status,{error:message});
  }
});
server.listen(port,process.env.CUTLINE_MUSIC_HOST || '127.0.0.1',()=>console.log('Cutline music worker listening on '+port));
async function shutdown(){clearInterval(cleanup);await new Promise(resolve=>server.close(resolve));await context?.close();}
for(const signal of ['SIGTERM','SIGINT']) process.on(signal,()=>shutdown().catch(()=>{process.exitCode=1;}));
