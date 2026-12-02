import {reelStore} from '../_lib/reel-store.js';
import {directConnection} from '../_lib/instagram-connections.js';
import {configFromEnv, validSession, respond, getJson, seal, unseal, readJsonBody, postFromSameOrigin, insightsScope} from '../_lib/instagram.js';

const metrics = {views:'media_views',reach:'media_reach',saved:'media_saved',shares:'media_shares',likes:'media_like_count',comments:'media_comments_count'};
const watchMetrics = {ig_reels_avg_watch_time:'media_reel_avg_watch_time',ig_reels_video_view_total_time:'media_reel_total_watch_time'};
const cleanUrl = value => typeof value === 'string' && /^https:\/\/(www\.)?instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(value) ? value : '';
export default async function handler(req,res) {
  if (!['GET','POST'].includes(req.method)) return respond(res,405,{error:'Method not allowed.'},{Allow:'GET, POST'});
  try {
    const params = new URL(req.url || '/', 'https://cutline.invalid').searchParams;
    const action = params.get('action');
    const accountId = params.get('account');
    const direct = action === 'connections' || accountId !== null;
    const native = direct ? await directConnection(req,res,{action,accountId}) : null;
    if (direct && !native?.session) return;
    const config = native?.config || configFromEnv();
    if (!config) return respond(res,503,{error:'Instagram sign-in is awaiting Meta app setup.'});
    const session = native?.session || validSession(req,config);
    if (!session) return respond(res,401,{error:'Reconnect Instagram to load your Reels.'});
    const ticketOwner = native?.ticketOwner || session.userId;
    const version = process.env.CUTLINE_INSTAGRAM_GRAPH_VERSION || 'v27.0';
    if (!/^v\d+\.0$/.test(version)) throw Error('Invalid API version');
    const host = config.provider === 'facebook' ? 'graph.facebook.com' : 'graph.instagram.com';
    const graph = (path,query) => getJson('https://' + host + '/' + version + '/' + path + '?' + new URLSearchParams(query), {
      headers:{Authorization:'Bearer ' + session.token}, redirect:'error',
    });
    if (req.method === 'GET') {
      const cursor = params.get('after') || '';
      if (cursor.length > 2048 || !/^[\w=+/-]*$/.test(cursor)) return respond(res,400,{error:'Invalid page cursor.'});
      const page = await graph(encodeURIComponent(session.userId) + '/media', {
        fields:'id,caption,media_product_type,permalink,timestamp',limit:'24',...(cursor ? {after:cursor} : {}),
      });
      const jobs = native ? await reelStore().recent(session.userId).catch(()=>[]) : [];
      const published = new Set(jobs.map(job=>job.mediaId).filter(Boolean));
      const reels = (page.data || []).filter(item => item.media_product_type === 'REELS' && /^\d+$/.test(item.id)).map(item => ({
        ...(published.has(item.id) ? {uploadedByCutline:true} : {}),
        mediaId:item.id,accountId:session.userId,username:session.username,caption:String(item.caption || '').slice(0,2200),permalink:cleanUrl(item.permalink),
        publishedDate:String(item.timestamp || '').slice(0,10),
        ticket:seal({purpose:'reel-insights',owner:ticketOwner,mediaId:item.id,expiresAt:session.expiresAt},config.key),
      }));
      return respond(res,200,{reels,after:page.paging?.next ? page.paging?.cursors?.after || null : null});
    }
    if (!postFromSameOrigin(req,config)) return respond(res,403,{error:'Request not allowed.'});
    if (!session.permissions?.includes(insightsScope(config.provider))) return respond(res,403,{error:'Reconnect Instagram and allow access to insights.'});
    const body = await readJsonBody(req,60000);
    if (!Array.isArray(body.tickets) || !body.tickets.length || body.tickets.length > 12) return respond(res,400,{error:'Choose between 1 and 12 Reels per batch.'});
    const claims = body.tickets.map(ticket => typeof ticket === 'string' ? unseal(ticket,config.key) : null);
    if (claims.some(item => !item || item.purpose !== 'reel-insights' || item.owner !== ticketOwner || !/^\d+$/.test(item.mediaId) || !(item.expiresAt > Date.now()))) {
      return respond(res,403,{error:'Reload your Reel list before refreshing insights.'});
    }
    const ids = [...new Set(claims.map(item => item.mediaId))];
    const reports = [];
    for (let offset=0;offset<ids.length;offset+=3) {
      reports.push(...await Promise.all(ids.slice(offset,offset+3).map(async mediaId => {
        try {
          const core = Object.keys(metrics).join(',');
          const definitions = native ? {...metrics,...watchMetrics} : metrics;
          const query = metric => graph(mediaId + '/insights',{metric,period:'lifetime'});
          const data = native ? await query(Object.keys(definitions).join(',')).catch(()=>query(core)) : await query(core);
          const values = {};
          for (const row of data.data || []) {
            const value = row.total_value?.value ?? row.values?.[0]?.value;
            if (Object.hasOwn(definitions,row.name) && Number.isFinite(value) && value >= 0) values[definitions[row.name]] = value;
          }
          return {mediaId,status:Object.keys(values).length ? 'ready' : 'pending',metrics:values,fetchedAt:new Date().toISOString()};
        } catch { return {mediaId,status:'error',error:'Insights unavailable. Retry or reconnect Instagram.'}; }
      })));
    }
    return respond(res,200,{reports});
  } catch { return respond(res,502,{error:'Instagram could not return your Reels. Try again or reconnect your account.'}); }
}
