import {pack, readCutSheet, unpack} from './brand-protocol.js';
import {averages, cleanDesk, loadDesk, loadLog, logAnswer, MAX_REELS, resetDesk, saveDesk, suggestedDeadline} from './desk.js';
import {audienceStrip, el, mountReview} from './review.js';
import {SAMPLE_CUT} from './sample-cut.js';

const $ = selector => document.querySelector(selector);
let desk = loadDesk();

const FIELDS = [['at3', '3 s'], ['at10', '10 s'], ['end', 'the end']];
function drawNumbers() {
  const average = averages(desk.reels), deadline = suggestedDeadline(desk.reels);
  $('#numbers-line').textContent = average
    ? `Across ${desk.reels.length} ${desk.reels.length === 1 ? 'Reel' : 'Reels'}, about ${average.at3}% of viewers were still watching at 3 seconds and ${average.at10}% at 10 seconds.`
    : 'Add your Reel numbers to see when your viewers leave.';
  $('#audience').replaceChildren(audienceStrip(desk));
  $('#sample-line').textContent = desk.sample
    ? 'This is a public sample. The numbers are real ones from a brand we don’t name, read by eye from Instagram’s charts, so they are approximate. The rules are made up. Anything you type replaces the sample and is saved only in this browser.'
    : 'Saved only in this browser. Creators never see these numbers.';
  $('#suggestion').textContent = !average ? '' : deadline
    ? `Your numbers suggest ${deadline} seconds: the last point we have where at least a third of viewers are still there.`
    : 'By 3 seconds, fewer than a third of your viewers are left. Ask for the product as early as you can.';
}
function drawReels() {
  $('#reels').replaceChildren(...desk.reels.map((reel, i) => {
    const row = el('tr'), name = el('input'), cell = el('td'), drop = el('button', 'quiet', 'Remove'), last = el('td');
    name.type = 'text'; name.value = reel.name; name.maxLength = 40; name.setAttribute('aria-label', `Name of Reel ${i + 1}`);
    name.onchange = () => { desk.reels[i].name = name.value; change(); };
    cell.append(name); row.append(cell);
    for (const [key, label] of FIELDS) {
      const input = el('input'), box = el('td');
      Object.assign(input, {type: 'number', min: 0, max: 100, step: 0.1, value: reel[key]});
      input.setAttribute('aria-label', `${reel.name}, percent still watching at ${label}`);
      input.onchange = () => { desk.reels[i][key] = input.value; change(); };
      box.append(input, ' %'); row.append(box);
    }
    drop.type = 'button'; drop.setAttribute('aria-label', `Remove ${reel.name}`);
    drop.onclick = () => { desk.reels.splice(i, 1); change(); drawReels(); };
    last.append(drop); row.append(last);
    return row;
  }));
  $('#add-reel').disabled = desk.reels.length >= MAX_REELS;
}
const TIMED = [['product_by', '#product-on', '#product-by'], ['first_line_by', '#words-on', '#words-by'], ['max_length', '#length-on', '#length-max']];
function drawRules() {
  for (const [key, on, value] of TIMED) { $(on).checked = desk.rules[key].on; $(value).value = desk.rules[key].seconds; }
  $('#avoid').value = desk.rules.avoid.join('\n');
}
function change() {
  desk = cleanDesk({...desk, sample: false});
  $('#saved').textContent = saveDesk(desk) ? 'Saved in this browser.' : 'This browser does not allow saving, so your changes last until you close the page.';
  drawNumbers();
}
for (const [key, on, value] of TIMED) $(on).onchange = $(value).onchange = () => { desk.rules[key] = {on: $(on).checked, seconds: $(value).value}; change(); drawRules(); };
$('#avoid').onchange = () => { desk.rules.avoid = $('#avoid').value.split('\n'); change(); drawRules(); };
$('#add-reel').onclick = () => { desk.reels.push({name: `Reel ${desk.reels.length + 1}`, at3: 0, at10: 0, end: 0}); change(); drawReels(); };
$('#reset').onclick = () => { desk = resetDesk(); draw(); $('#saved').textContent = 'This is the sample desk again.'; };

function drawAnswers() {
  const log = loadLog();
  if (!log.length) return $('#answers').replaceChildren();
  const list = el('ul', 'answers');
  list.append(...log.map(entry => {
    const item = el('li'), what = entry.decision === 'approved' ? 'Approved' : `${Number(entry.notes)} ${entry.notes === 1 ? 'note' : 'notes'} sent`;
    item.append(el('strong', entry.decision === 'approved' ? 'ok' : '', what), ` for cut ${String(entry.cut_id).slice(0, 6)}, ${new Date(entry.at).toLocaleString()}`);
    return item;
  }));
  $('#answers').replaceChildren(el('h3', '', 'Your answers so far'), list);
}
function draw() { drawNumbers(); drawReels(); drawRules(); drawAnswers(); }

// A cut that came as a link. The part after # never reaches a server.
function openCut(code, caller) {
  let sheet;
  try { sheet = readCutSheet(typeof code === 'string' ? unpack(code) : code); } catch (error) { $('#link-status').textContent = error.message; return; }
  $('#link-status').textContent = '';
  const stage = $('#review-stage');
  $('#desk').hidden = true; stage.hidden = false;
  scrollTo(0, 0);
  const close = () => { history.replaceState(null, '', location.pathname); stage.hidden = true; stage.replaceChildren(); $('#desk').hidden = false; drawAnswers(); };
  mountReview(stage, {sheet, desk, caller, onAnswer: reply => {
    if (!reply) return close();
    logAnswer(caller, reply);
    const heading = el('h1', '', reply.decision === 'approved' ? 'You approved this cut' : 'Your notes are ready to send');
    const label = el('label', 'answer', 'Your answer'), box = el('textarea'), copy = el('button', '', 'Copy answer'), back = el('button', 'quiet', 'Back to the desk'), status = el('p'), buttons = el('div', 'buttons');
    heading.tabIndex = -1; box.readOnly = true; box.rows = 4; box.value = pack(reply); status.setAttribute('role', 'status');
    copy.type = back.type = 'button';
    copy.onclick = async () => { try { await navigator.clipboard.writeText(box.value); status.textContent = 'Copied.'; } catch { box.select(); status.textContent = 'Press Ctrl or Cmd and C to copy it.'; } };
    back.onclick = close;
    label.append(box); buttons.append(copy, back);
    stage.replaceChildren(heading, el('p', 'lede', 'Send this text to the creator. They paste it into Cutline to see your answer. It holds only your answer, not your numbers.'), label, buttons, status);
    heading.focus();
  }});
}
const codeIn = value => /#cut=([\w-]+)/.exec(value)?.[1] || value.trim();
$('#open-link').onsubmit = event => { event.preventDefault(); openCut(codeIn($('#link').value), 'a link the creator sent'); };
$('#try-sample').onclick = () => openCut(SAMPLE_CUT, 'our made-up sample cut');
const fromHash = () => { if (location.hash.startsWith('#cut=')) openCut(codeIn(location.hash), 'a link the creator sent'); };
addEventListener('hashchange', fromHash);
addEventListener('storage', () => { desk = loadDesk(); draw(); });
draw();
fromHash();
