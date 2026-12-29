// Asks Brand Desk, a separate site a brand runs, to review the edit before it is
// posted. Cutline sends a cut sheet (timings and captions of the edited video, never
// the video). The brand answers with notes or an approval in its own window. The
// sheet and the notes travel as private context, so no AI model reads them.
import {cutId, MAX_LINES, pack, readCutSheet, readReply, unpack} from './brand-protocol.js';
import {editedTimeFromSource, retainedSegments, sourceTimeFromEdited} from './cut-plan.js';
import {addReceipt} from './receipts.js';
import {DeadlineClock} from './runtime/runner.js';

const round2 = value => Math.round(value * 100) / 100;
const secs = value => `${Number(value.toFixed(1))} s`;
const inKept = (time, segments) => segments.some(s => time >= s.start && time < s.end);

/** The edited video as the brand will see it: cut time removed, speed applied. */
export function sheetFromEdit({duration, cuts = [], cues = [], speed = 1, productAt = null}) {
  const segments = retainedSegments(duration, cuts);
  const at = time => editedTimeFromSource(time, segments, speed);
  const length = at(duration);
  const lines = cues.map(cue => ({start: round2(at(cue.start)), end: round2(Math.min(at(cue.end), length)), text: cue.text}))
    .filter(line => line.end - line.start >= 0.05 && String(line.text || '').trim());
  if (lines.length > MAX_LINES) throw Error(`Brand Desk reads up to ${MAX_LINES} caption lines at a time.`);
  // A product moment that was cut out is no longer in the video.
  const product = productAt !== null && inKept(productAt, segments) ? round2(at(productAt)) : null;
  return readCutSheet({version: 1, duration_seconds: round2(length), product_at: product, lines});
}

/** Edited-time spans back to spans in the original video, for the editor's cut list. */
export function toSourceCuts(spans, {duration, cuts = [], speed = 1}) {
  const segments = retainedSegments(duration, cuts);
  return spans.map(([from, to]) => ({start: from <= 0 ? 0 : sourceTimeFromEdited(from, segments, speed), end: sourceTimeFromEdited(to, segments, speed)}));
}

/** Stretches with no caption, longest first. `to` limits the search. */
function gaps(sheet, to = sheet.duration_seconds) {
  const out = [];
  let from = 0;
  for (const line of [...sheet.lines, {start: sheet.duration_seconds, end: sheet.duration_seconds}]) {
    const start = from ? from + 0.1 : 0, end = Math.min(line.start, to) - 0.1;
    if (end - start >= 0.4) out.push([start, end]);
    from = Math.max(from, line.end);
  }
  return sheet.lines.length ? out.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])) : [];
}
const takeUntil = (spans, needed) => {
  const taken = [];
  let left = needed;
  for (const [from, to] of spans) {
    if (left <= 0.001) break;
    const size = Math.min(to - from, left);
    taken.push([from, from + size]);
    left -= size;
  }
  return {spans: taken, left: Math.max(0, round2(left))};
};

/** What Cutline can do about one note, or null when only the creator can. Changes nothing. */
export function fixForNote(note, sheet) {
  if (note.kind === 'product_by' && sheet.product_at > note.seconds) {
    const needed = round2(sheet.product_at - note.seconds);
    const quiet = takeUntil(gaps(sheet, sheet.product_at), needed);
    if (!quiet.left) return {label: `Trim ${secs(needed)} without captions before the product`, spans: quiet.spans, drops: []};
    // Not enough quiet time: open later, at the end of whichever line that lands in.
    const line = sheet.lines.find(l => l.start < needed && l.end > needed);
    const start = Math.min(sheet.product_at, line ? line.end : needed);
    return {label: `Start the video at ${secs(start)}`, spans: [[0, start]], drops: sheet.lines.filter(l => l.start < start - 0.01).map(l => l.text)};
  }
  if (note.kind === 'first_line_by' && sheet.lines[0]?.start > note.seconds) {
    const start = sheet.lines[0].start - note.seconds;
    if (sheet.product_at !== null && sheet.product_at < start) return null;
    return {label: `Trim the first ${secs(start)}`, spans: [[0, start]], drops: []};
  }
  if (note.kind === 'max_length' && sheet.duration_seconds > note.seconds) {
    const quiet = takeUntil(gaps(sheet), round2(sheet.duration_seconds - note.seconds));
    if (!quiet.spans.length) return null;
    const removed = quiet.spans.reduce((sum, [a, b]) => sum + b - a, 0);
    return {label: `Trim ${secs(removed)} without captions${quiet.left ? `, ${secs(quiet.left)} still to go` : ''}`, spans: quiet.spans, drops: []};
  }
  if (note.kind === 'avoid_phrase') {
    const said = sheet.lines.slice(note.line, note.line_to + 1);
    return {label: said.length === 1 ? 'Cut that line' : 'Cut those lines', spans: [[said[0].start, said.at(-1).end]], drops: said.map(l => l.text)};
  }
  return null;
}

/** Where a note stands in the edit as it is now: already met, and what could still fix it. */
export function noteProgress(note, reviewed, now) {
  const by = value => value <= note.seconds + 0.05;
  if (note.kind === 'product_by') return {met: now.product_at !== null && by(now.product_at), fix: fixForNote(note, now)};
  if (note.kind === 'first_line_by') return {met: !now.lines.length || by(now.lines[0].start), fix: fixForNote(note, now)};
  if (note.kind === 'max_length') return {met: by(now.duration_seconds), fix: fixForNote(note, now)};
  if (note.kind !== 'avoid_phrase') return {met: false, fix: null};
  // Earlier trims move lines, so find the same words again. The nth copy stays the nth.
  const said = reviewed.lines.slice(note.line, note.line_to + 1).map(l => l.text);
  const places = sheet => sheet.lines.map((_, i) => i).filter(i => said.every((text, k) => sheet.lines[i + k]?.text === text));
  const before = places(reviewed), after = places(now), nth = before.indexOf(note.line);
  if (after.length < before.length) return after.length === 0 ? {met: true, fix: null} : {met: false, fix: fixForNote({...note, line: after[Math.min(nth, after.length - 1)], line_to: after[Math.min(nth, after.length - 1)] + said.length - 1}, now)};
  return {met: false, fix: fixForNote({...note, line: after[nth], line_to: after[nth] + said.length - 1}, now)};
}

/** The only text the partner's AI agent gets. The sheet itself is attached beside it. */
export const requestText = sheet => `Please review cut ${cutId(sheet)}.`;

/** Accepts a request only when it names the cut on the page right now. */
export function validateBrandRequest(text, sheet) {
  if (!sheet) return null;
  let request = text;
  try { const parsed = JSON.parse(text); if (typeof parsed?.request === 'string' && Object.keys(parsed).length === 1) request = parsed.request; } catch {}
  return request === requestText(sheet) ? {task: 'review_cut', cut_id: cutId(sheet), cut_sheet: sheet} : null;
}

let editSource = () => null, connection = null, showReply = () => {};
/** The current cut sheet, or null when no analysed video is open. */
export function currentCutSheet() { try { return editSource(); } catch { return null; } }
export function connectBrandDesk(engine, networkUrl) {
  connection = {engine, networkUrl, turn: null, arrived: null};
  // Remember which message asked, so its 90 seconds can stop while a person reviews.
  const ask = engine.requestConsent.bind(engine), host = new URL(networkUrl).host;
  engine.requestConsent = (info, composition) => {
    if (info.peerOrigin === host) connection.turn = composition;
    return ask(info, composition);
  };
  // Show the answer as soon as the brand's window sends it. The runtime makes one more
  // AI request before it returns, and the answer must survive that request failing.
  const base = new URL('./', networkUrl).href.replace(/\/$/, ''), actions = engine.actions;
  if (!actions) return;
  const register = actions.register.bind(actions);
  actions.register = (scope, definition, execute = definition.execute) => register(scope, definition, scope.base !== base || definition.name !== 'review_cut' ? execute : async (args, context) => {
    connection.arrived = null;
    const returned = await execute(args, context);
    try {
      const sheet = context.slyData.cut_sheet, reply = readReply(returned.sly_data.brand_reply, sheet);
      connection.arrived = reply;
      showReply(reply, sheet);
    } catch {} // No usable answer. The caller reports why.
    return returned;
  });
}

/** For the brand_liaison agent: attaches the sheet privately and gives the text to send. */
export function brandRequestForAgent() {
  let sheet;
  try { sheet = editSource(); } catch (error) { return {ok: false, reason: error.message}; }
  if (!sheet) return {ok: false, reason: 'Load and review a video first.'};
  return {ok: true, request: requestText(sheet), sly_data: {cut_sheet: sheet}};
}
/** For the brand_liaison agent: checks the private answer and shows it beside the edit. */
export function brandReplyForAgent({slyData} = {}) {
  const sheet = currentCutSheet();
  if (!slyData?.brand_reply || !sheet) return {ok: false, reason: 'Brand Desk did not send an answer.'};
  try {
    const reply = readReply(slyData.brand_reply, sheet);
    showReply(reply, sheet);
    return {ok: true, decision: reply.decision, note_count: reply.notes.length, where: 'Check it with the brand, under Review your cuts'};
  } catch (error) { return {ok: false, reason: error.message}; }
}

/** Runs one approved review. Returns null when the creator declines. */
export async function askBrandDesk(sheet, {seconds = 90} = {}) {
  if (!connection) throw Error('The assistant is still loading. Try again in a moment.');
  const {engine, networkUrl} = connection;
  if (typeof engine.onConsent !== 'function') throw Error('The approval card is unavailable, so nothing was sent.');
  if (!engine.top) await engine.loadTop();
  const text = requestText(sheet);
  const composition = {remoteCalls: 0, peerCalls: new Map(), maxRemoteCalls: 1, maxCallsPerPeer: 1, agentCalls: 0, maxAgentCalls: 4, deadline: Date.now() + seconds * 1000};
  composition.clock = new DeadlineClock(composition);
  connection.arrived = null;
  try {
    const decision = await engine.requestConsent({kind: 'network', peerLabel: 'Brand Desk', peerOrigin: new URL(networkUrl).host, requestText: text}, composition);
    if (decision !== 'allow' && decision !== 'always') return null;
    // resolveRemote applies the manifest's closed allowed_peers policy before any contact.
    const session = await engine.resolveRemote(networkUrl, [], undefined, engine.top.manifest);
    const {result, slyData} = await session.invoke({user_message: {text}, sly_data: {cut_sheet: sheet}}, {composition});
    if (!slyData?.brand_reply) throw Error(`The brand did not answer. ${String(result?.text || '').slice(0, 200)}`.trim());
    return readReply(slyData.brand_reply, sheet);
  } catch (error) {
    if (connection.arrived?.cut_id === cutId(sheet)) return connection.arrived;
    throw error;
  } finally { composition.clock.end(); }
}

/** Opens Brand Desk's window, with the message's clock stopped until it closes. */
export function openBrandWindow(request) {
  return new Promise((resolve, reject) => {
    connection.engine.askVisitor(async () => {
      try {
        const popup = await promptForWindow(request);
        resolve(popup);
        while (!popup.closed) await new Promise(next => setTimeout(next, 200));
      } catch (error) { reject(error); }
    }, connection.turn);
  });
}

/** Asks before the window opens. The click lets the browser open it. */
function promptForWindow({url, origin, brand, signal}) {
  return new Promise((resolve, reject) => {
    const stopped = () => Error('You closed the brand’s window before it opened.');
    if (signal?.aborted) return reject(stopped());
    const dialog = Object.assign(document.createElement('dialog'), {className: 'partner-card'}), heading = document.createElement('h2'), text = document.createElement('p');
    const open = document.createElement('button'), cancel = document.createElement('button');
    heading.textContent = `${brand || 'Brand Desk'} is ready to review`;
    heading.id = `brand-window-${crypto.randomUUID()}`;
    dialog.setAttribute('aria-labelledby', heading.id);
    text.textContent = `The review opens on ${new URL(origin).host}. Whoever answers for the brand does it there, within three minutes.`;
    open.textContent = 'Open Brand Desk'; cancel.textContent = 'Cancel';
    open.type = cancel.type = 'button'; open.className = 'primary';
    const close = () => { dialog.close(); dialog.remove(); signal?.removeEventListener('abort', stop); };
    const stop = () => { close(); reject(stopped()); };
    open.onclick = () => {
      const popup = window.open(url, '_blank', 'popup,width=820,height=860');
      if (!popup) { text.textContent = 'Your browser blocked the window. Allow pop-ups for this page, then try again.'; return; }
      close(); resolve(popup);
    };
    cancel.onclick = stop;
    dialog.addEventListener('cancel', event => { event.preventDefault(); stop(); });
    signal?.addEventListener('abort', stop, {once: true});
    dialog.append(heading, text, open, cancel);
    document.body.append(dialog);
    dialog.showModal();
  });
}

/**
 * The panel under Review your cuts. `edit` gives {duration, cuts, cues, speed} or null,
 * `playhead` the original video's time, and `applyCuts` adds undoable cuts.
 */
export function mountBrandCheck(host, {edit, playhead, applyCuts, networkUrl}) {
  const el = (tag, className = '', text) => Object.assign(document.createElement(tag), {className, ...(text === undefined ? {} : {textContent: text})});
  const button = (className, text) => Object.assign(el('button', className, text), {type: 'button'});
  const deskUrl = new URL('/', networkUrl).href;
  let productAt = null, marked = false, source = null, answer = null;
  const intro = el('p');
  const desk = Object.assign(el('a', '', 'Brand Desk'), {href: deskUrl, target: '_blank', rel: 'noopener noreferrer'});
  intro.append('Making this for a brand? ', desk, ' is a separate site where the brand keeps its own Reel numbers and rules. It gets your timings and captions, never your video. You get its notes, never its numbers. If the brand is with you, open the review here. If not, send them a link. No brand yet? The review opens with a sample desk.');
  const product = el('div', 'edit-actions'), mark = button('button brand-product', 'Product appears where paused'), productText = el('span', 'small');
  product.append(mark, productText);
  const actions = el('div', 'edit-actions'), ask = button('button primary brand-ask', 'Open the review here'), link = button('button brand-link', 'Copy a link to send');
  actions.append(ask, link);
  const status = el('p', 'small brand-status');
  status.setAttribute('role', 'status');
  const result = el('div', 'brand-result');
  const paste = el('details', 'brand-paste'), pasteLabel = el('label', '', 'Answer from the brand '), pasteBox = el('textarea'), pasteUse = button('button', 'Show the answer');
  pasteBox.rows = 3;
  pasteLabel.append(pasteBox);
  paste.append(el('summary', '', 'Got an answer to a link?'), pasteLabel, pasteUse);
  host.replaceChildren(intro, product, actions, status, result, paste);
  const say = text => { status.textContent = text; };

  editSource = () => {
    const now = edit();
    if (!now) return null;
    return sheetFromEdit({...now, productAt: now.source === source ? productAt : null});
  };
  const draw = () => {
    const now = edit();
    if ((now?.source || null) !== source) { source = now?.source || null; productAt = null; marked = false; answer = null; say(''); }
    // The bundled sample knows when its product shows. A moment you mark yourself wins.
    if (now?.product && !marked) productAt = now.product.at;
    ask.disabled = link.disabled = mark.disabled = !now;
    if (!now) productText.textContent = 'Load and review a video first.';
    else if (productAt === null) productText.textContent = 'Pause on the first moment the product shows, then press this.';
    else {
      const sheet = currentCutSheet();
      productText.textContent = sheet && sheet.product_at === null ? 'You have cut the moment you marked. Mark it again.' : `${!marked && now.product ? `This sample’s product, the ${now.product.name},` : 'Product'} appears at ${secs(sheet?.product_at ?? 0)} in your edit.`;
    }
    drawAnswer();
  };
  const drawAnswer = () => {
    result.replaceChildren();
    if (!answer) return;
    const {reply, sheet} = answer, now = currentCutSheet(), current = now && cutId(now) === reply.cut_id;
    if (reply.decision === 'approved') {
      result.append(el('p', current ? 'brand-approved' : 'brand-stale', current
        ? 'The brand approved this exact edit.'
        : 'The brand approved an earlier edit. You have changed it since, so ask again.'));
      return;
    }
    result.append(el('h3', '', `The brand sent ${reply.notes.length} ${reply.notes.length === 1 ? 'note' : 'notes'}`));
    const list = el('ol', 'brand-notes');
    for (const note of reply.notes) {
      const item = el('li', '', note.text), {met, fix} = now ? noteProgress(note, sheet, now) : {met: false, fix: null};
      if (met) item.append(el('p', 'small brand-met', 'Done in your edit.'));
      else if (fix) {
        const apply = button('button', fix.label);
        apply.onclick = () => {
          try {
            applyCuts(toSourceCuts(fix.spans, edit()).map(cut => ({...cut, reason: `Brand note: ${note.text}`})), fix.label);
            say('Trimmed. Play the edited version to check it. Press Undo to go back.');
          } catch (error) { say(error.message); }
          draw();
        };
        item.append(document.createElement('br'), apply);
        if (fix.drops.length) item.append(el('p', 'small', `This also cuts: “${fix.drops.join(' ')}”`));
      } else if (now && note.kind !== 'other') item.append(el('p', 'small', 'This one needs you to change the edit yourself.'));
      list.append(item);
    }
    result.append(list);
    if (now && !current) result.append(el('p', 'small', 'You have changed the edit since these notes. Ask the brand again when you are ready.'));
  };
  showReply = (reply, sheet) => { answer = {reply, sheet}; draw(); host.closest('details')?.setAttribute('open', ''); };

  mark.onclick = () => { productAt = playhead(); marked = true; draw(); };
  ask.onclick = async () => {
    let sheet;
    try { sheet = editSource(); } catch (error) { return say(error.message); }
    if (!sheet) return;
    ask.disabled = true;
    say('Waiting for your OK, then for the brand.');
    try {
      const reply = await askBrandDesk(sheet);
      if (!reply) say('Nothing was sent.');
      else { showReply(reply, sheet); say(''); }
    } catch (error) { say(error?.message || 'Brand Desk did not answer. Your edit is unchanged.'); }
    finally { ask.disabled = !edit(); }
  };
  link.onclick = async () => {
    try {
      const sheet = editSource();
      if (!sheet) return;
      await navigator.clipboard.writeText(`${deskUrl}#cut=${pack(sheet)}`);
      addReceipt({peerOrigin: new URL(networkUrl).host}, {task: 'copied_link', cut_id: cutId(sheet), cut_sheet: sheet}, 'link-copied');
      say(`Copied. The link holds your ${sheet.lines.length} caption lines and timings, so send it only to the brand.`);
      paste.open = true;
    } catch (error) { say(error?.message || 'The link could not be copied.'); }
  };
  pasteUse.onclick = () => {
    try {
      const sheet = editSource();
      if (!sheet) throw Error('Open the video this answer is about first.');
      showReply(readReply(unpack(pasteBox.value), sheet), sheet);
      pasteBox.value = '';
      say('Cutline can’t check who wrote a pasted answer, so make sure it came from the brand.');
    } catch (error) { say(error.message); }
  };
  draw();
  // The editor calls this on every change; one redraw after it settles is enough.
  let waiting = null;
  return {later: () => { clearTimeout(waiting); waiting = setTimeout(draw, 60); }};
}
