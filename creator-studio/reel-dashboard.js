import {compareReels, engagement, metricNumber, topicSuggestion, trendMetrics} from './reel-metrics.js';
import {readAccountKeys,writeAccountKeys} from './account-cache.js';

const byId = id => document.getElementById(id);
const advice = byId('reel-next-actions');
const historySelect = byId('reel-history-metric');
const historyChart = byId('reel-history-chart');
const historyDetails = byId('reel-history-data');
const benchmark = byId('reel-benchmark-form');
const benchmarkStatus = byId('reel-benchmark-status');
const benchmarkResults = byId('reel-benchmark-results');
const format = new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
const percent = new Intl.NumberFormat(undefined,{style:'percent',maximumFractionDigits:1});
const dates = new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const formatMetric = (field,value) => {
  if (metricNumber(value) === null) return 'Unavailable';
  if (field.endsWith('_watch_time')) {
    const seconds = value / 1000;
    if (field === 'media_reel_total_watch_time' && seconds >= 60) {
      return format.format(seconds / 60) + ' min';
    }
    return format.format(seconds) + ' s';
  }
  if (field.endsWith('_skip_rate')) return percent.format(value);
  return format.format(value);
};

function node(tag, text) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  return el;
}

for (const [field,label] of trendMetrics) historySelect.add(new Option(label,field));

let selectedId;
let activeOwner = 'local';
document.addEventListener('cutline-vault-change', ({detail}) => {
  activeOwner = detail?.owner || 'local';
  const cachedKey = readAccountKeys(activeOwner).socialkitKey || '';
  if (!benchmark.elements.searchKey.value && cachedKey) benchmark.elements.searchKey.value = cachedKey;
});
let latest;
let history = [];
let lookup;

function renderHistory() {
  const field = historySelect.value;
  const points = history.filter(point => metricNumber(point.metrics[field]) !== null);
  historyDetails.hidden = !points.length;
  historyChart.replaceChildren();
  if (points.length < 2) {
    historyChart.append(node('p', points.length
      ? 'First snapshot saved. The chart appears after the next 15-minute capture window.'
      : 'No snapshots are available for this metric yet.'));
  } else {
    const ns = 'http://www.w3.org/2000/svg';
    function draw(tag, attributes, text) {
      const el = document.createElementNS(ns,tag);
      for (const [key,value] of Object.entries(attributes)) el.setAttribute(key,String(value));
      if (text !== undefined) el.textContent = text;
      return el;
    }
    const label = historySelect.selectedOptions[0].text;
    const svg = draw('svg',{viewBox:'0 0 640 215',role:'img','aria-label': label + ' over time. Recorded numbers below.'});
    const start = Date.parse(points[0].fetchedAt);
    const end = Date.parse(points.at(-1).fetchedAt);
    const max = Math.max(1,...points.map(point => point.metrics[field]));
    svg.append(draw('line',{x1:83,x2:615,y1:170,y2:170,stroke:'currentColor',opacity:.4}));
    svg.append(draw('text',{x:75,y:32,'text-anchor':'end',fill:'currentColor'},formatMetric(field,max)));
    svg.append(draw('text',{x:75,y:174,'text-anchor':'end',fill:'currentColor'},'0'));
    const plotted = points.map(point => [
      83 + 532 * (Date.parse(point.fetchedAt) - start) / (end - start),
      170 - 140 * point.metrics[field] / max,
    ]);
    svg.append(draw('polyline',{points:plotted.map(pair => pair.join(',')).join(' '),fill:'none',stroke:'#7852af','stroke-width':3}));
    for (const [x,y] of plotted) svg.append(draw('circle',{cx:x,cy:y,r:2.5,fill:'#7852af'}));
    svg.append(draw('text',{x:83,y:200,fill:'currentColor'},dates.format(start)));
    svg.append(draw('text',{x:615,y:200,'text-anchor':'end',fill:'currentColor'},dates.format(end)));
    historyChart.append(svg);
  }
  const detail = historyDetails.querySelector('div');
  detail.replaceChildren();
  if (!points.length || !historyDetails.open) return;
  const table = node('table');
  const head = node('tr');
  head.append(node('th','Recorded'),node('th',historySelect.selectedOptions[0].text));
  table.createTHead().append(head);
  const body = table.createTBody();
  for (const point of points.slice().reverse()) {
    const row = body.insertRow();
    row.append(node('td',dates.format(Date.parse(point.fetchedAt))),node('td',formatMetric(field,point.metrics[field])));
  }
  detail.append(table);
}
historySelect.addEventListener('change',renderHistory);
historyDetails.addEventListener('toggle',renderHistory);

export function resetDashboard() {
  selectedId = undefined;
  latest = undefined;
  history = [];
  lookup?.abort();
  lookup = undefined;
  const savedSearchKey = benchmark.elements.searchKey.value;
  benchmark.reset();
  benchmark.elements.searchKey.value = savedSearchKey || readAccountKeys(activeOwner).socialkitKey || '';
  benchmark.querySelector('button').disabled = false;
  benchmarkStatus.textContent = '';
  benchmarkResults.replaceChildren();
  renderHistory();
}

export function renderDashboard(report, snapshots = []) {
  if (selectedId !== report.mediaId) {
    resetDashboard();
    selectedId = report.mediaId;
  }
  latest = report;
  history = snapshots;
  if (!benchmark.elements.query.value && !benchmark.elements.query.matches(':focus')) {
    benchmark.elements.query.value = topicSuggestion(report.caption);
  }
  const metrics = report.metrics;
  const skip = metricNumber(metrics.media_reel_skip_rate);
  const watch = metricNumber(metrics.media_reel_avg_watch_time);
  const messages = [];
  if (skip !== null) messages.push(formatMetric('media_reel_skip_rate',skip) +
    ' skipped in the first three seconds. Try opening with the result, then compare the skip rate at the same time after posting.');
  else if (watch !== null) messages.push('Viewers watched for ' +
    formatMetric('media_reel_avg_watch_time',watch) + ' on average. Try moving one payoff earlier and compare watch time on the next Reel.');
  else messages.push('Try showing the result in your opening shot. Compare the next Reel at the same time after posting.');
  if (metrics.media_reach > 0 && Number.isFinite(metrics.media_saved) && Number.isFinite(metrics.media_shares)) {
    messages.push(format.format((metrics.media_saved + metrics.media_shares) * 1000 / metrics.media_reach) +
      ' saves and shares combined per 1,000 accounts reached. If saves are your goal, try giving viewers a short checklist they can come back to.');
  }
  advice.replaceChildren(...messages.map(text => node('li',text)));
  const watchList = node('ul');
  for (const [field,label] of trendMetrics.slice(-3)) watchList.append(node('li',label + ' · ' + formatMetric(field,metrics[field])));
  byId('reel-watch-stats').replaceChildren(watchList);
  const chart = byId('reel-engagement-chart');
  chart.replaceChildren();
  const max = Math.max(1,...engagement.map(([field]) => metrics[field] ?? 0));
  for (const [field,label] of engagement) {
    const row = node('div');
    row.className = 'reel-engagement-row';
    const meter = node('meter');
    meter.max = max;
    meter.value = metrics[field] ?? 0;
    meter.setAttribute('aria-label',label);
    meter.hidden = metricNumber(metrics[field]) === null;
    row.append(node('span',label),meter,node('span',formatMetric(field,metrics[field])));
    chart.append(row);
  }
  renderHistory();
}

export function bindBenchmark(getAuth) {
  benchmark.addEventListener('submit', async event => {
    event.preventDefault();
    if (!latest || lookup) return;
    const controller = new AbortController();
    lookup = controller;
    const button = event.submitter;
    const {query,searchKey} = benchmark.elements;
    const topic = query.value.trim();
    const credential = searchKey.value.trim();
    if (credential) writeAccountKeys(activeOwner, {socialkitKey: credential});
    button.disabled = true;
    benchmarkResults.replaceChildren();
    benchmarkStatus.textContent = 'Searching public Reels…';
    try {
      const authorization = await getAuth();
      const response = await fetch('/api/instagram/public-reels',{
        method:'POST', signal:controller.signal,
        headers:{'Content-Type':'application/json', Authorization:authorization},
        body:JSON.stringify({query:topic,searchKey:credential}),
      });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) throw Error(data.error || 'Public Reel search failed.');
      const reels = compareReels(data.reels,latest);
      benchmarkStatus.textContent = reels.length ? 'Public results for “' + topic + '”.' : 'No public matches in this sample. Try another hashtag.';
      if (!reels.length) return;
      const list = node('ul');
      const maxViews = Math.max(1,latest.metrics.media_views ?? 0,...reels.map(reel => reel.views ?? 0));
      const ownViews = metricNumber(latest.metrics.media_views);
      const scale = node('p',ownViews === null ? 'Your Reel’s view count is unavailable.' :
        'Your Reel at comparison time · ' + format.format(ownViews) + ' views');
      list.className = 'reel-benchmark-cards';
      for (const reel of reels) {
        const li = node('li');
        const link = node('a',reel.username ? '@' + reel.username : 'Open public Reel');
        link.href = reel.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const age = reel.timestamp ? new Date(reel.timestamp * 1000).toLocaleDateString() : 'Date unavailable';
        const count = reel.views === null ? 'Views unavailable' : format.format(reel.views) + ' views';
        const multiple = reel.viewMultiple === null ? '' : ' · ' + format.format(reel.viewMultiple) + '× your Reel’s views';
        li.append(link,node('p',age + ' · ' + count + multiple));
        if (reel.views !== null) {
          const bar = node('meter');
          bar.max = maxViews;
          bar.value = reel.views;
          bar.setAttribute('aria-label',count);
          li.append(bar);
        }
        if (reel.duration) li.append(node('p',format.format(reel.duration) + ' s long'));
        if (reel.caption) li.append(node('p',reel.caption));
        list.append(li);
      }
      benchmarkResults.append(node('p','Check which examples match your topic. Compare their opening shot, first line and time to payoff. View totals reflect posts of different ages and audiences.'),scale,list);
    } catch (error) {
      if (!controller.signal.aborted) benchmarkStatus.textContent = error.message;
    } finally {
      if (lookup === controller) {
        lookup = undefined;
        button.disabled = false;
      }
    }
  });
}
