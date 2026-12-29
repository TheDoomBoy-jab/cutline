// For the brand's own assistant on this page. Never shared with another site.
import {averages, loadDesk, suggestedDeadline} from './desk.js';

export function registerActions(actions) {
  actions.register({
    name: 'get_desk_summary',
    description: 'Read this desk: how many Reels it holds, the average share of viewers still watching at 3 seconds, 10 seconds and the end, the deadline those numbers suggest, and the rules. Figures are approximate.',
    effect: 'read',
    inputSchema: {type: 'object', properties: {}, additionalProperties: false},
    execute: () => {
      const desk = loadDesk();
      return {sample_desk: desk.sample, reel_count: desk.reels.length, average_percent_still_watching: averages(desk.reels), suggested_product_deadline_seconds: suggestedDeadline(desk.reels), rules: desk.rules};
    },
  });
}
