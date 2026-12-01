import { effectiveModel } from "./model.js";

const DEEP_REQUEST = /\b(compare|decide|strategy|campaign|tradeoff|why|plan|rewrite|improve|analy[sz]e)\b/i;

export function routeModel({ override, agentModel, networkModel, routing, agentName, requestText, routerBaseUrl }) {
  const selected = effectiveModel(override, agentModel, networkModel);
  if (override || !routing?.enabled) return { model: selected, tier: "selected" };
  const host = (() => {
    try { return new URL(routerBaseUrl).host; } catch { return ""; }
  })();
  if (!routing.router_hosts?.includes(host)) return { model: selected, tier: "selected" };

  const specialistTier = routing.agents?.[agentName];
  const tier = specialistTier || (DEEP_REQUEST.test(requestText) || requestText.length > 420 ? "deep" : "balanced");
  return { model: routing.models?.[tier] || selected, tier };
}
