import {createServer} from 'node:http';
import {mkdir, readFile, readdir, rm} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {Kafka} from 'kafkajs';
import {openJobs} from './store.mjs';
import {createBatchHandler, filePath} from './http.mjs';
import {reviewStoredVideo} from './media.mjs';
import {MAX_FILE_BYTES} from '../creator-studio/batch-review.js';

function limit(name, fallback, max) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isSafeInteger(value) || value < 1 || value > max) throw Error('Invalid ' + name);
  return value;
}
const token = process.env.CUTLINE_BATCH_TOKEN;
if (!token || token.length < 32) throw Error('Set CUTLINE_BATCH_TOKEN to a random value of at least 32 characters.');
const port = limit('PORT', 8092, 65535);
const concurrency = limit('CUTLINE_BATCH_CONCURRENCY', 2, 8);
const limits = {maxBytes: MAX_FILE_BYTES, uploads: limit('CUTLINE_BATCH_UPLOADS', 4, 12),
  pending: limit('CUTLINE_BATCH_BACKLOG', 16, 100)};
const root = resolve(process.env.CUTLINE_BATCH_DIR ?? './batch-data');
const topicPrefix = process.env.CUTLINE_KAFKA_TOPIC ?? 'cutline.media.review.v1';
if (!/^[a-zA-Z0-9._-]{1,150}$/.test(topicPrefix)) throw Error('Invalid CUTLINE_KAFKA_TOPIC prefix');
await mkdir(root, {recursive: true, mode: 0o700});
const jobs = openJobs(join(root, 'jobs.sqlite'));
const topic = topicPrefix + '.' + jobs.instanceId;
const kafka = new Kafka({clientId: 'cutline-review', brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
  retry: {initialRetryTime: 300, retries: 12}});
const admin = kafka.admin();
await admin.connect();
try {
  await admin.createTopics({topics: [{topic, numPartitions: Math.max(4, concurrency), replicationFactor: 1}]});
} finally {
  await admin.disconnect();
}

const remove = file => rm(file, {force: true}).catch(() => console.error('Could not clean staged media'));
for (const name of await readdir(root)) {
  if (!/^[a-f0-9-]{36}\.video$/.test(name)) continue;
  if (jobs.get(name.slice(0, -6))?.state !== 'queued') await remove(join(root, name));
}
jobs.redispatchOnStartup();

const producer = kafka.producer({allowAutoTopicCreation: false});
const consumer = kafka.consumer({groupId: topic + '.workers', allowAutoTopicCreation: false});
await producer.connect();
await consumer.connect();
await consumer.subscribe({topic, fromBeginning: true});

const active = new Map();
let stopping = false;
let dispatching;
function dispatch() {
  if (stopping || dispatching) return;
  dispatching = (async () => {
    const waiting = jobs.pending();
    if (!waiting.length) return;
    await producer.send({topic, acks: -1, messages: waiting.map(({id}) => ({key: id, value: id}))});
    for (const {id} of waiting) jobs.sent(id);
  })().catch(() => console.error('Kafka unavailable. Pending uploads will be retried.'))
    .finally(() => {dispatching = undefined;});
}
async function processJob(entry) {
  const file = filePath(root, entry.id);
  let result = null;
  let error = null;
  try {
    result = await reviewStoredVideo(file, entry);
  } catch {
    error = 'Could not decode this file. Use an MP4, MOV, or WebM clip up to 3 minutes and 4K.';
  }
  // Leave the file for replay if the durable status update itself fails.
  jobs.finish(entry.id, result, error);
  await remove(file);
}

await consumer.run({partitionsConsumedConcurrently: concurrency, eachMessage: async ({message, heartbeat}) => {
  const id = message.value?.toString();
  if (!id || !/^[a-f0-9-]{36}$/.test(id)) return;
  const entry = jobs.get(id);
  if (entry?.state !== 'queued') return;
  if (!active.has(id)) active.set(id, processJob(entry).finally(() => active.delete(id)));
  const timer = setInterval(() => heartbeat().catch(() => {}), 3000);
  try { await active.get(id); }
  finally { clearInterval(timer); }
}});

const assets = new Map(await Promise.all([
  ['/', 'text/html', './upload.html'],
  ['/upload-page.mjs', 'text/javascript', './upload-page.mjs'],
  ['/batch-queue.mjs', 'text/javascript', '../creator-studio/batch-queue.js'],
].map(async ([path, type, source]) => [path, {type, body: await readFile(new URL(source, import.meta.url))}])));
const api = createBatchHandler({jobs, root, token, limits, active, notify: dispatch});
const server = createServer({requestTimeout: 125000, headersTimeout: 15000}, (req, res) => {
  const asset = req.method === 'GET' && assets.get(req.url);
  if (!asset) return api(req, res);
  res.writeHead(200, {'Content-Type': asset.type + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'self'; style-src 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; form-action 'none'"});
  res.end(asset.body);
});
const timer = setInterval(dispatch, 3000);
dispatch();
server.listen(port, process.env.CUTLINE_BATCH_HOST ?? '127.0.0.1', () => console.log('Cutline batch service listening on port ' + port));

async function shutdown() {
  if (stopping) return;
  stopping = true;
  clearInterval(timer);
  const closed = new Promise(resolve => server.close(resolve));
  await consumer.disconnect();
  await Promise.allSettled([...active.values(), dispatching, closed]);
  await producer.disconnect();
  jobs.close();
}
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => shutdown().catch(() => {process.exitCode = 1;}));
