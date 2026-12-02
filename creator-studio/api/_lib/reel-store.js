import {getJson} from './instagram.js';

const PREFIX = 'cutline:reel:v1:';
const DUE = PREFIX + 'due';
const RETENTION = 90 * 86400;
const GRANT_LIFETIME = 4 * 86400;
const jobKey = id => PREFIX + 'job:' + id;
const accountKey = id => PREFIX + 'account:' + id;
const grantKey = id => PREFIX + 'grant:' + id;

const INSERT = `
if redis.call('GET', KEYS[4]) == 'revoked' then return -1 end
local existing = redis.call('GET', KEYS[1]) or ''
if existing ~= ARGV[8] then return 0 end
redis.call('SET', KEYS[4], ARGV[6], 'EX', ARGV[7])
redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2])
redis.call('ZADD', KEYS[2], ARGV[3], ARGV[4])
redis.call('ZADD', KEYS[3], ARGV[5], ARGV[4])
redis.call('ZREMRANGEBYRANK', KEYS[3], 0, -1001)
redis.call('EXPIRE', KEYS[3], ARGV[2])
return 1
`;
const UPDATE = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'KEEPTTL')
if ARGV[3] == '' then redis.call('ZREM', KEYS[2], ARGV[4])
else redis.call('ZADD', KEYS[2], ARGV[3], ARGV[4]) end
return 1
`;

export function reelStore(env = process.env) {
  const {UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token} = env;
  if (!url || !token) return null;
  if (new URL(url).protocol !== 'https:') throw Error('Redis URL must use HTTPS');
  async function run(...command) {
    const reply = await getJson(url, {
      method: 'POST',
      headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'},
      redirect: 'error',
      body: JSON.stringify(command),
    });
    if (reply.error || !Object.hasOwn(reply, 'result')) throw Error('Reel store unavailable');
    return reply.result;
  }
  const decode = raw => raw ? {raw, job: JSON.parse(raw)} : null;
  const instagramKey = owner => PREFIX + 'instagram-accounts:' + owner;
  return {
    async listInstagram(owner) {
      return run('HVALS', instagramKey(owner));
    },
    async getInstagram(owner, accountId) {
      return run('HGET', instagramKey(owner), accountId);
    },
    async saveInstagram(owner, accountId, encrypted) {
      return run('EVAL', `if redis.call('HEXISTS', KEYS[1], ARGV[1]) == 0
        and redis.call('HLEN', KEYS[1]) >= 12 then return 0 end
        redis.call('HSET', KEYS[1], ARGV[1], ARGV[2])
        return 1`, 1, instagramKey(owner), accountId, encrypted);
    },
    async removeInstagram(owner, accountId) {
      return run('HDEL', instagramKey(owner), accountId);
    },
    async insert(job, encryptedGrant, now, previous = null) {
      return run('EVAL', INSERT, 4, jobKey(job.id), DUE, accountKey(job.owner), grantKey(job.grantId),
        JSON.stringify(job), RETENTION, job.dueAt, job.id, now, encryptedGrant, GRANT_LIFETIME, previous?.raw ?? '');
    },
    async get(id) { return decode(await run('GET', jobKey(id))); },
    async update(record, job) {
      return Boolean(await run('EVAL', UPDATE, 2, jobKey(job.id), DUE,
        record.raw, JSON.stringify(job), job.dueAt ?? '', job.id));
    },
    async healthy() { return Boolean(await run('GET', PREFIX + 'worker-heartbeat')); },
    heartbeat() { return run('SET', PREFIX + 'worker-heartbeat', 'ok', 'EX', 360); },
    grant(id) { return run('GET', grantKey(id)); },
    revoke(id, seconds) { return run('SET', grantKey(id), 'revoked', 'EX', Math.max(seconds, GRANT_LIFETIME)); },
    async due(now, limit = 12) {
      const ids = await run('ZRANGEBYSCORE', DUE, '-inf', now, 'LIMIT', 0, limit);
      if (!ids.length) return [];
      const rows = await run('MGET', ...ids.map(jobKey));
      const expired = ids.filter((id, i) => !rows[i]);
      if (expired.length) await run('ZREM', DUE, ...expired);
      return rows.map(decode).filter(Boolean);
    },
    async recent(owner) {
      const ids = await run('ZREVRANGE', accountKey(owner), 0, 99);
      if (!ids.length) return [];
      return (await run('MGET', ...ids.map(jobKey))).map(decode).filter(Boolean).map(record => record.job);
    },
  };
}
