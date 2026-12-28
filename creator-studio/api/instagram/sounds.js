import {openConnection, respondError} from '../_lib/instagram-connections.js';
import {findInstagramAudio} from '../_lib/instagram-audio.js';
import {allows, configFromEnv, respond} from '../_lib/instagram.js';
import {graphClient} from '../_lib/reel-workflow.js';

// Searches the songs and original sounds Instagram lets other apps attach to a Reel.
// With no query Instagram returns what is trending.
export default async function handler(req, res) {
  if (req.method !== 'GET') return respond(res, 405, {error:'Use GET.'}, {Allow:'GET'});
  try {
    const config = configFromEnv();
    if (!config) return respond(res, 503, {error:'Instagram login is awaiting Meta app setup.'});
    if (config.provider !== 'unified') return respond(res, 503, {error:'Instagram songs need the newer Instagram login, which is not set up here.'});
    const params = new URL(req.url || '/', config.origin).searchParams;
    const connection = await openConnection(req, config, params.get('account'));
    if (!allows(connection, 'publish')) return respond(res, 403, {error:'Reconnect Instagram and allow posting to use its songs.'});
    const type = params.get('type') || 'music';
    const query = (params.get('query') || '').trim();
    if (!['music','original_sound'].includes(type) || query.length > 200) {
      return respond(res, 400, {error:'Choose a sound type and enter up to 200 characters.'});
    }
    const graph = graphClient(connection.token, config.version, config.provider);
    return respond(res, 200, {tracks:await findInstagramAudio(graph, connection.accountId, type, query)});
  } catch (error) {
    return respondError(res, error, 'Instagram could not load songs. Try again shortly.');
  }
}
