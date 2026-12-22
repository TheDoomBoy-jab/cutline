// Suggested trims from line timings alone. This is the one Cutline skill other
// agent sites can call (bridge/bridge-actions.js), so it reads no page state and
// takes numbers only: no video, no caption text, nothing about the creator.
import {retainedSegments, suggestAllCuts} from './cut-plan.js';

const round2 = value => Math.round(value * 100) / 100;
export const MAX_SECONDS = 600;
export const MAX_LINES = 300;

/** Spans with no line on screen or spoken, including before the first and after the last. */
export function lineGaps(duration, lines) {
  return retainedSegments(duration, lines.map(line => ({start: line.start, end: line.end, enabled: true})));
}

/** Runs the studio's own cut planner on the gaps between timed lines. */
export function suggestTrims({duration_seconds: duration, lines}) {
  if (!Number.isFinite(duration) || duration <= 0 || duration > MAX_SECONDS) {
    return {ok: false, reason: `duration_seconds must be above 0 and at most ${MAX_SECONDS}.`};
  }
  if (!Array.isArray(lines) || !lines.length || lines.length > MAX_LINES) {
    return {ok: false, reason: `Send 1 to ${MAX_LINES} lines, each with a start and end in seconds.`};
  }
  const bad = lines.findIndex(line => !Number.isFinite(line?.start) || !Number.isFinite(line?.end)
    || line.start < 0 || line.end <= line.start || line.end > duration + 0.05);
  if (bad !== -1) return {ok: false, reason: `Line ${bad + 1} must end after it starts and stay inside the video.`};

  const cuts = suggestAllCuts({silent: lineGaps(duration, lines), duration});
  const trims = cuts.map(cut => ({
    start: cut.start,
    end: cut.end,
    seconds: round2(cut.end - cut.start),
    reason: cut.reason.includes('Opening lead-in') ? 'Nothing is said before the first line' : 'Gap between lines',
  }));
  for (const trim of trims) {
    if (trim.end > Math.max(...lines.map(line => line.end))) trim.reason = 'Nothing is said after the last line';
  }
  const removed = trims.reduce((sum, trim) => sum + trim.end - trim.start, 0);
  return {
    ok: true,
    first_line_at: round2(Math.min(...lines.map(line => line.start))),
    trims,
    seconds_removed: round2(removed),
    seconds_after_trims: round2(duration - removed),
    basis: 'Line timings only. Cutline has not seen or heard the video, so check each gap for a reveal, music or action before cutting. Not a prediction of views.',
  };
}

/** The same definition for the studio page and, with bridge options, for other sites. */
export const suggestTrimsAction = (options = {}) => ({
  name: 'suggest_trims',
  description: 'Suggest where to trim a short video, from its length and the start and end time in seconds of each spoken or caption line. Returns the gaps worth cutting and the new length. Send times only, never the words. Changes nothing.',
  effect: 'read',
  ...options,
  inputSchema: {
    type: 'object',
    properties: {
      duration_seconds: {type: 'number', minimum: 0, maximum: MAX_SECONDS},
      lines: {
        type: 'array',
        minItems: 1,
        maxItems: MAX_LINES,
        items: {
          type: 'object',
          properties: {start: {type: 'number', minimum: 0}, end: {type: 'number', minimum: 0}},
          required: ['start', 'end'],
          additionalProperties: false,
        },
      },
    },
    required: ['duration_seconds', 'lines'],
    additionalProperties: false,
  },
  execute: suggestTrims,
});
