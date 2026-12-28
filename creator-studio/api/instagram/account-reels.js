import {reelStore} from '../_lib/reel-store.js';
import {handleConnections, openConnection, respondError} from '../_lib/instagram-connections.js';
import {allows, configFromEnv, postFromSameOrigin, readJsonBody, respond, seal, unseal} from '../_lib/instagram.js';
import {graphClient} from '../_lib/reel-workflow.js';

const core = {views:'media_views',reach:'media_reach',saved:'media_saved',shares:'media_shares',likes:'media_like_count',comments:'media_comments_count'};
const watch = {ig_reels_avg_watch_time:'media_reel_avg_watch_time',ig_reels_video_view_total_time:'media_reel_total_watch_time'};
const skip = {reels_skip_rate:'media_reel_skip_rate'};
// Meta refuses the whole request when one metric is missing for a Reel, so ask for less each time.
const attempts = [{...core,...watch,...skip}, {...core,...watch}, core];
const PAGE_SIZE = 50;
const cleanUrl = value => typeof value === 'string' && /^https:\/\/(www\.)?instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(value) ? value : '';
const cleanImage = value => typeof value === 'string' && value.startsWith('https://') && value.length <= 2000 ? value : '';
const counted = value => Number.isFinite(value) && value >= 0;

function reelFrom(item, connection, published) {
  const metrics = {
    ...(counted(item.like_count) ? {media_like_count:item.like_count} : {}),
    ...(counted(item.comments_count) ? {media_comments_count:item.comments_count} : {}),
  };
  return {
    ...(published.has(item.id) ? {uploadedByCutline:true} : {}),
    mediaId:item.id, accountId:connection.accountId, username:connection.username,
    caption:String(item.caption || '').slice(0,2200), permalink:cleanUrl(item.permalink), thumbnailUrl:cleanImage(item.thumbnail_url),
    publishedDate:String(item.timestamp || '').slice(0,10),
    ...(Object.keys(metrics).length ? {metrics} : {}),
  };
}

async function readInsights(graph, mediaId) {
  let data, names;
  for (const wanted of attempts) {
    try {
      data = await graph(mediaId + '/insights?' + new URLSearchParams({metric:Object.keys(wanted).join(','),period:'lifetime'}));
      names = wanted;
      break;
    } catch {}
  }
  if (!data) return {mediaId,status:'error',error:'Insights unavailable. Retry or reconnect Instagram.'};
  const metrics = {};
  for (const row of data.data || []) {
    const value = row.total_value?.value ?? row.values?.[0]?.value;
    if (!Object.hasOwn(names,row.name) || !counted(value)) continue;
    // Cutline stores the skip rate as a share from 0 to 1; Meta describes it as a percentage.
    metrics[names[row.name]] = row.name === 'reels_skip_rate' && value > 1 ? value / 100 : value;
  }
  return {mediaId,status:Object.keys(metrics).length ? 'ready' : 'pending',metrics,fetchedAt:new Date().toISOString()};
}

export default async function handler(req,res) {
  if (!['GET','POST'].includes(req.method)) return respond(res,405,{error:'Method not allowed.'},{Allow:'GET, POST'});
  const params = new URL(req.url || '/', 'https://cutline.invalid').searchParams;
  if (params.get('action') === 'connections') return handleConnections(req,res);
  try {
    const config = configFromEnv();
    if (!config) return respond(res,503,{error:'Instagram login is awaiting Meta app setup.'});
    const connection = await openConnection(req,config,params.get('account'));
    const ticketOwner = connection.owner + ':' + connection.accountId;
    const graph = graphClient(connection.token,config.version,config.provider);
    if (req.method === 'GET') {
      const cursor = params.get('after') || '';
      if (cursor.length > 2048 || !/^[\w=+/-]*$/.test(cursor)) return respond(res,400,{error:'Invalid page cursor.'});
      const page = await graph(connection.accountId + '/media?' + new URLSearchParams({
        fields:'id,caption,media_product_type,permalink,thumbnail_url,timestamp,like_count,comments_count',
        limit:String(PAGE_SIZE),...(cursor ? {after:cursor} : {}),
      }));
      const jobs = await reelStore()?.recent(connection.accountId).catch(()=>[]) ?? [];
      const published = new Set(jobs.map(job=>job.mediaId).filter(Boolean));
      const reels = (page.data || []).filter(item => item.media_product_type === 'REELS' && /^\d+$/.test(item.id)).map(item => ({
        ...reelFrom(item,connection,published),
        ticket:seal({purpose:'reel-insights',owner:ticketOwner,mediaId:item.id,expiresAt:connection.expiresAt},config.key),
      }));
      return respond(res,200,{reels,after:page.paging?.next ? page.paging?.cursors?.after || null : null});
    }
    if (!postFromSameOrigin(req,config)) return respond(res,403,{error:'Request not allowed.'});
    if (!allows(connection,'insights')) return respond(res,403,{error:'Reconnect Instagram and allow access to insights.'});
    const body = await readJsonBody(req,60000);
    if (!Array.isArray(body.tickets) || !body.tickets.length || body.tickets.length > 12) return respond(res,400,{error:'Choose between 1 and 12 Reels per batch.'});
    const claims = body.tickets.map(ticket => typeof ticket === 'string' ? unseal(ticket,config.key) : null);
    if (claims.some(item => !item || item.purpose !== 'reel-insights' || item.owner !== ticketOwner || !/^\d+$/.test(item.mediaId) || !(item.expiresAt > Date.now()))) {
      return respond(res,403,{error:'Reload your Reel list before refreshing insights.'});
    }
    const ids = [...new Set(claims.map(item => item.mediaId))];
    const reports = [];
    for (let offset=0;offset<ids.length;offset+=3) {
      reports.push(...await Promise.all(ids.slice(offset,offset+3).map(id => readInsights(graph,id))));
    }
    return respond(res,200,{reports});
  } catch (error) { return respondError(res,error,'Instagram could not return your Reels. Try again or reconnect your account.'); }
}
