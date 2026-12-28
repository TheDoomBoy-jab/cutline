import {completeLogin} from '../_lib/instagram-connections.js';
import {respond} from '../_lib/instagram.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return respond(res, 405, {error:'method_not_allowed'}, {Allow:'GET'});
  return completeLogin(req, res);
}
