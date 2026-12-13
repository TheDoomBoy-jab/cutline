// One place for the server's AI provider settings. Every value can be overridden
// in the deployment environment; the defaults only apply when nothing is set.
const DEFAULTS = Object.freeze({
  geminiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  chatModel: 'gemini-3.5-flash-lite',
  chatFallbackModel: 'gemini-3-flash-preview',
  sttModel: 'gemini-3.5-flash-lite',
  timeoutMs: 45000,
});

const text = value => (typeof value === 'string' && value.trim()) || '';

export function aiConfig(env = process.env) {
  const base = (text(env.CUTLINE_GEMINI_BASE_URL) || DEFAULTS.geminiBaseUrl).replace(/\/+$/, '');
  const chatModel = text(env.CUTLINE_CHAT_MODEL) || DEFAULTS.chatModel;
  const fallback = text(env.CUTLINE_CHAT_FALLBACK_MODEL) || DEFAULTS.chatFallbackModel;
  const timeout = Number(env.CUTLINE_AI_TIMEOUT_MS);
  return {
    geminiKey: text(env.GEMINI_API_KEY),
    creatorKey: text(env.CUTLINE_CREATOR_GEMINI_API_KEY),
    creatorModel: text(env.CUTLINE_CREATOR_AI_MODEL),
    chatModel,
    chatFallbackModel: fallback === chatModel ? '' : fallback,
    sttModel: text(env.CUTLINE_STT_MODEL) || DEFAULTS.sttModel,
    chatCompletionsUrl: `${base}/openai/chat/completions`,
    generateContentUrl: model => `${base}/models/${encodeURIComponent(model)}:generateContent`,
    timeoutMs: Number.isFinite(timeout) && timeout >= 5000 ? timeout : DEFAULTS.timeoutMs,
  };
}
