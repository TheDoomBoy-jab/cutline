import test from "node:test";
import assert from "node:assert/strict";
import { routeModel } from "../creator-studio/runtime/model-orchestrator.js";
import { readFile } from "node:fs/promises";

const base = {
  networkModel: "default/model",
  routerBaseUrl: "https://ai-gateway.vercel.sh/v1",
  routing: {
    enabled: true,
    router_hosts: ["ai-gateway.vercel.sh"],
    models: { fast: "fast/model", balanced: "balanced/model", deep: "deep/model" },
    agents: { lore_keeper: "fast" },
  },
};

test("routes specialists and complex requests through configured model tiers", () => {
  assert.deepEqual(routeModel({...base, agentName:"lore_keeper", requestText:"Find a callback"}), {model:"fast/model",tier:"fast"});
  assert.deepEqual(routeModel({...base, agentName:"studio_director", requestText:"Compare these strategies and explain the tradeoff"}), {model:"deep/model",tier:"deep"});
  assert.deepEqual(routeModel({...base, agentName:"studio_director", requestText:"Summarize this"}), {model:"balanced/model",tier:"balanced"});
});

test("keeps an explicit user model and does not route unsupported providers", () => {
  assert.deepEqual(routeModel({...base, override:"my/model", requestText:"Analyze everything"}), {model:"my/model",tier:"selected"});
  assert.deepEqual(routeModel({...base, routerBaseUrl:"https://api.openai.com/v1", requestText:"Analyze everything"}), {model:"default/model",tier:"selected"});
});

test("published Cutline tiers route a local Ollama comparison without a model override", async () => {
  const network = JSON.parse(await readFile(new URL("../creator-studio/cutline_studio.network.json", import.meta.url)));
  assert.deepEqual(network.model_routing.models, {
    fast: "qwen3:1.7b",
    balanced: "qwen3:4b",
    deep: "qwen3:8b",
  });
  assert.deepEqual(routeModel({
    routing: network.model_routing, routerBaseUrl: "http://127.0.0.1:11434/v1",
    agentName: "studio_director", requestText: "Compare two openings",
  }), {model:"qwen3:8b",tier:"deep"});
});
