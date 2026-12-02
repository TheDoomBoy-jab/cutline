export const FACEBOOK_PUBLISH = 'instagram_content_publish';
export const FACEBOOK_INSIGHTS = 'instagram_manage_insights';
export const FACEBOOK_SCOPES = ['pages_show_list', 'pages_read_engagement', 'instagram_basic', FACEBOOK_PUBLISH, FACEBOOK_INSIGHTS];

export function facebookGraphVersion() {
  const version = process.env.CUTLINE_GRAPH_VERSION || 'v27.0';
  if (!/^v\d+\.\d+$/.test(version)) throw Error('Invalid Graph API version');
  return version;
}

export async function exchangeFacebookCode(config, code, getJson) {
  const root = 'https://graph.facebook.com/' + facebookGraphVersion() + '/';
  const tokenUrl = root + 'oauth/access_token';
  const exchange = params => getJson(tokenUrl + '?' + new URLSearchParams(params), {redirect:'error'});
  const credentials = {client_id:config.id, client_secret:config.secret};
  const short = await exchange({...credentials, redirect_uri:config.redirectUri, code});
  if (!short?.access_token) throw Error('Meta did not return an access token');
  const long = await exchange({...credentials, grant_type:'fb_exchange_token', fb_exchange_token:short.access_token});
  const expiry = Number(long?.expires_in);
  if (!long?.access_token || !Number.isFinite(expiry) || expiry <= 0) throw Error('Meta did not return a valid session');
  const options = {headers:{Authorization:'Bearer ' + long.access_token}, redirect:'error'};
  const params = new URLSearchParams({fields:'instagram_business_account{id,username}', limit:'100'});
  const [pages,grants] = await Promise.all([
    getJson(root + 'me/accounts?' + params, options),
    getJson(root + 'me/permissions', options),
  ]);
  const accounts = new Map((pages.data ?? []).map(page => page?.instagram_business_account)
    .filter(profile => /^\d+$/.test(profile?.id ?? '') && profile.username)
    .map(profile => [profile.id, profile]));
  const user = config.facebookPageAccount ? accounts.get(config.facebookPageAccount) :
    accounts.size === 1 && !pages.paging?.next ? accounts.values().next().value : null;
  if (!user) return null;
  return {
    userId:user.id, username:String(user.username), token:long.access_token, expiry,
    permissions:(grants.data ?? []).filter(row => row.status === 'granted' && FACEBOOK_SCOPES.includes(row.permission))
      .map(row => row.permission),
  };
}

export function audioConfiguration(input) {
  if (!/^[0-9]{1,30}$/.test(input?.id ?? '') || typeof input.id !== 'string') return null;
  const {musicVolume, videoVolume} = input;
  if (!Number.isInteger(musicVolume) || musicVolume < 1 || musicVolume > 100 ||
      !Number.isInteger(videoVolume) || videoVolume < 1 || videoVolume > 100) return null;
  return {audio_id:input.id, audio_volume:musicVolume, video_volume:videoVolume};
}

export async function findInstagramAudio(graph, userId, type, query) {
  const params = new URLSearchParams({user_id:userId, audio_type:type, ...(query ? {search_query:query} : {})});
  const result = await graph('ig_audio?' + params);
  if (!Array.isArray(result?.audio)) throw Error('Invalid Instagram audio response');
  const tracks = new Map();
  for (const track of result.audio) {
    const id = track?.audio_id;
    if (typeof id !== 'string' || !/^\d{1,30}$/.test(id) || !track.title) continue;
    const preview = URL.canParse(track.on_platform_audio_preview_link) ? new URL(track.on_platform_audio_preview_link) : null;
    tracks.set(id, {
      id, title:String(track.title).slice(0,160),
      artist:String(track.display_artist || track.ig_username || '').slice(0,100),
      preview:preview?.protocol === 'https:' && ['www.instagram.com','instagram.com'].includes(preview.hostname) &&
        !preview.username && !preview.password ? preview.href : null,
    });
    if (tracks.size === 20) break;
  }
  return [...tracks.values()];
}
