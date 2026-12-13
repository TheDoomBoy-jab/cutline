import test from 'node:test';
import assert from 'node:assert/strict';
import {aiConfig} from '../creator-studio/api/_lib/ai-config.js';

test('AI settings come from the environment with safe defaults', () => {
  const d = aiConfig({});
  assert.equal(d.geminiKey, '');
  assert.match(d.chatCompletionsUrl, /\/openai\/chat\/completions$/);
  assert.ok(d.chatModel && d.chatFallbackModel && d.chatModel !== d.chatFallbackModel);
  const c = aiConfig({GEMINI_API_KEY: ' k ', CUTLINE_CHAT_MODEL: 'm1', CUTLINE_CHAT_FALLBACK_MODEL: 'm1',
    CUTLINE_GEMINI_BASE_URL: 'https://proxy.example/v1/', CUTLINE_AI_TIMEOUT_MS: '9000'});
  assert.equal(c.geminiKey, 'k');
  assert.equal(c.chatFallbackModel, '', 'no fallback when it equals the primary model');
  assert.equal(c.chatCompletionsUrl, 'https://proxy.example/v1/openai/chat/completions');
  assert.equal(c.generateContentUrl('a b'), 'https://proxy.example/v1/models/a%20b:generateContent');
  assert.equal(c.timeoutMs, 9000);
  assert.equal(aiConfig({CUTLINE_AI_TIMEOUT_MS: '5'}).timeoutMs, 45000);
});
