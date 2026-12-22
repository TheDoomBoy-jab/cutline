// What Cutline shares with every other agent site: one read that computes from
// the caller's own numbers. The studio's other tools read this visitor's video,
// notes or Instagram results, so they are never registered here.
import {suggestTrimsAction} from '../line-trims.js';

export function registerActions(actions) {
  actions.register(suggestTrimsAction({availability: 'bridge', callerOrigins: ['*']}));
}
