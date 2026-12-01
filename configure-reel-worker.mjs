import {createHash} from 'node:crypto';

const {CUTLINE_PUBLIC_ORIGIN, CRON_SECRET, QSTASH_TOKEN} = process.env;
if (!CUTLINE_PUBLIC_ORIGIN || !CRON_SECRET || !QSTASH_TOKEN) {
  throw Error('Set CUTLINE_PUBLIC_ORIGIN, CRON_SECRET, and QSTASH_TOKEN in the environment.');
}
const origin = new URL(CUTLINE_PUBLIC_ORIGIN);
if (origin.protocol !== 'https:' || origin.href !== origin.origin + '/') throw Error('Provide a plain HTTPS origin.');
const destination = origin.origin + '/api/instagram/worker';
const scheduleId = 'cutline-reels-' + createHash('sha256').update(destination).digest('hex').slice(0, 16);
const request = {headers: {Authorization: 'Bearer ' + CRON_SECRET}, redirect: 'error', signal: AbortSignal.timeout(30000)};
const ready = await fetch(destination, request);
if (!ready.ok) throw Error('Deployed worker check failed with HTTP ' + ready.status + '. Verify its configuration before scheduling.');

const response = await fetch('https://qstash.upstash.io/v2/schedules/' + destination, {
  method: 'POST',
  redirect: 'error',
  signal: AbortSignal.timeout(15000),
  headers: {
    Authorization: 'Bearer ' + QSTASH_TOKEN,
    'Upstash-Cron': '*/2 * * * *',
    'Upstash-Schedule-Id': scheduleId,
    'Upstash-Method': 'GET',
    'Upstash-Timeout': '55s',
    'Upstash-Forward-Authorization': request.headers.Authorization,
    'Upstash-Redact-Fields': 'header[Authorization]',
  },
});
if (!response.ok) throw Error('Scheduler setup failed with HTTP ' + response.status + '. Check the QStash dashboard.');
const data = await response.json();
if (data.scheduleId !== scheduleId) throw Error('Unexpected schedule ID returned from QStash.');
console.log('Scheduled worker:', data.scheduleId);
