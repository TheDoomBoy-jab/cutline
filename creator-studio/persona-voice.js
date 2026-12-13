// Streams a short, in-character reaction from a simulated viewer using the
// site's publisher-funded chat endpoint. The persona's facts come from the
// simulation and the measured findings; the model only gives them a voice.
import {getAgentTimelineState} from './app.js';

const CHAT_URL = '/api/chat/chat/completions';

export async function streamChat(messages, onDelta, {signal} = {}) {
  const response = await fetch(CHAT_URL, {
    method: 'POST', signal,
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({messages, stream: true}),
  });
  if (!response.ok || !response.body) throw Error(`Chat unavailable (${response.status})`);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '', text = '';
  for (;;) {
    const {value, done} = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, {stream: true});
    let cut;
    while ((cut = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, cut).trim();
      buffer = buffer.slice(cut + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') return text;
      try {
        const delta = JSON.parse(data).choices?.[0]?.delta?.content;
        if (delta) { text += delta; onDelta(text); }
      } catch {}
    }
  }
  return text;
}

let active;
export async function voicePersona(persona, output) {
  active?.abort();
  const controller = new AbortController();
  active = controller;
  const timeline = getAgentTimelineState();
  const facts = {
    persona: {name: persona.name, role: persona.role, watched: persona.listening, reaction: persona.reaction, why: persona.why},
    video: {
      seconds: Math.round(timeline.durationSeconds || 0),
      findings: (timeline.findings || []).slice(0, 5).map(f => `${f.at.toFixed(1)}s ${f.title}`),
      pacing: timeline.pacingStyle?.label || timeline.pacingStyle || null,
    },
  };
  output.hidden = false;
  output.classList.add('is-streaming');
  output.textContent = '';
  try {
    await streamChat([
      {role: 'system', content: 'You voice one simulated viewer in a creator tool. Speak in first person, at most two short sentences, plain text. Use only the facts given. Do not invent numbers, brands or events. End with one concrete edit that would keep you watching.'},
      {role: 'user', content: JSON.stringify(facts)},
    ], text => { if (active === controller) output.textContent = text; }, {signal: controller.signal});
  } catch (error) {
    if (error.name !== 'AbortError' && active === controller) output.hidden = true;
  } finally {
    if (active === controller) output.classList.remove('is-streaming');
  }
}
