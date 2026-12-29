// What Brand Desk shares with Cutline: one review, answered by a person at the brand.
// It counts as a write, so the runtime opens it in this site's own window. The cut
// sheet and the notes travel as private context (sly_data), so no AI model reads them.
import {readCutSheet, cutId} from '../brand-protocol.js';
import {loadDesk, logAnswer} from '../desk.js';
import {el, mountReview} from '../review.js';

export const CALLERS = ['https://creator-studio-pi-three.vercel.app'];

async function review(args, {callerOrigin, slyData}) {
  let sheet;
  try { sheet = readCutSheet(slyData?.cut_sheet); } catch (error) { return {ok: false, reason: error.message}; }
  if (args.cut_id !== cutId(sheet)) return {ok: false, reason: 'The cut sheet does not match the cut id in the request.'};
  const style = el('link');
  style.rel = 'stylesheet';
  style.href = new URL('../desk.css', import.meta.url).href;
  // Wait for the styles, so the review never shows as plain text first.
  await new Promise(ready => { style.onload = style.onerror = ready; setTimeout(ready, 3000); document.head.append(style); });
  document.title = 'Review a cut | Brand Desk';
  document.body.className = 'desk-window';
  const top = el('header', 'top'), main = el('main');
  top.append(el('span', 'name', 'Brand Desk'));
  document.body.append(top, main);
  const caller = new URL(callerOrigin).host;
  return new Promise(resolve => mountReview(main, {sheet, desk: loadDesk(), caller, onAnswer: reply => {
    if (!reply) return resolve({ok: false, reason: 'The brand closed the review without answering.'});
    logAnswer(caller, reply);
    resolve({ok: true, decision: reply.decision, note_count: reply.notes.length, sly_data: {brand_reply: reply}});
  }}));
}

export function registerActions(actions) {
  actions.register({
    name: 'review_cut',
    description: 'Ask the brand to review one cut. Pass the cut id from the request. The cut sheet itself is attached privately, so never ask for it. A window opens on Brand Desk, where a person checks the cut and sends notes or approves it. Returns the decision and how many notes there are; the notes go to the creator privately.',
    effect: 'write',
    availability: 'bridge',
    callerOrigins: CALLERS,
    confirmsInWindow: true,
    slyData: {reads: ['cut_sheet'], writes: ['brand_reply']},
    inputSchema: {
      type: 'object',
      properties: {cut_id: {type: 'string', minLength: 16, maxLength: 16, description: 'The 16-character cut id in the request.'}},
      required: ['cut_id'],
      additionalProperties: false,
    },
    execute: review,
  });
}
