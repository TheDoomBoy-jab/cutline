import handleCreatorAi from './_lib/creator-ai.js';
import {respond, readJsonBody, postFromSameOrigin} from './_lib/instagram.js';
import {openVault, vaultConfig, VaultError} from './_lib/vault.js';
import handleMusic from './_lib/music.js';
import handleViewerTests from './_lib/viewer-tests.js';
import spotifyLookup from './_lib/spotify.js';
import {aiConfig} from './_lib/ai-config.js';
import {quota, QUOTA_MESSAGES} from './_lib/ai-quota.js';
import handleDriveList from './_lib/drive.js';
import handleFinished from './_lib/work-counter.js';

const CHAT_MAX_TOKENS = 8192;

// A refused free call. The agent runtime shows a text/plain reply to a
// publisher-funded router as written, so streaming (runtime) calls get plain
// text; the site's own JSON callers get {error:{message}}.
function refuse(res, verdict, wantsText) {
  const message = QUOTA_MESSAGES[verdict.reason] || QUOTA_MESSAGES.busy;
  const headers = {'Retry-After': String(verdict.retryAfter || 60), 'Cache-Control': 'no-store'};
  if (wantsText) {
    res.writeHead(429, {...headers, 'Content-Type': 'text/plain; charset=utf-8'});
    return res.end(message);
  }
  return respond(res, 429, {error: {message, code: `quota_${verdict.reason}`}}, headers);
}

function sameOriginChat(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || (host?.startsWith('localhost') || host?.startsWith('127.0.0.1') ? 'http' : 'https');
  return Boolean(host) && postFromSameOrigin(req, {origin: `${proto}://${host}`});
}

async function handleChat(req, res, body) {
  if (!sameOriginChat(req)) {
    return respond(res, 403, {error: {message: 'Cross-origin chat requests are not allowed.'}});
  }
  let account = null;
  if (req.headers.authorization?.startsWith('Vault ')) {
    try { account = (await openVault(req)).owner; }
    catch (error) {
      return respond(res, error instanceof VaultError ? error.status : 401, {
        error: {message: error?.message || 'Sign in to use Cutline AI.'},
      });
    }
  }
  const ai = aiConfig();
  const geminiKey = ai.geminiKey;
  if (!geminiKey) {
    return respond(res, 503, {
      error: {message: 'Server AI chat is not configured yet. Add GEMINI_API_KEY in Vercel or paste your own key in AI model settings.'},
    });
  }
  if (!Array.isArray(body?.messages) || !body.messages.length || body.messages.length > 40) {
    return respond(res, 400, {error: {message: 'Provide between 1 and 40 chat messages.'}});
  }
  const verdict = await quota.take(req, {account});
  if (!verdict.ok) return refuse(res, verdict, Boolean(body.stream));
  const requested = Number(body.max_tokens ?? body.max_completion_tokens);
  const maxTokens = Number.isInteger(requested) && requested > 0 ? Math.min(requested, CHAT_MAX_TOKENS) : CHAT_MAX_TOKENS;
  const primaryModel = ai.chatModel;
  const fallbackModel = ai.chatFallbackModel;
  const buildBody = model => {
    const payload = {
      model,
      messages: body.messages,
      stream: Boolean(body.stream),
      max_tokens: maxTokens,
    };
    if (Array.isArray(body.tools) && body.tools.length) {
      payload.tools = body.tools;
      payload.tool_choice = body.tool_choice || 'auto';
    }
    return payload;
  };
  let streaming = false;
  try {
    let payload = buildBody(primaryModel);
    let upstream = await fetch(ai.chatCompletionsUrl, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: `Bearer ${geminiKey}`},
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(ai.timeoutMs),
    });
    if ((upstream.status === 404 || upstream.status === 503) && fallbackModel) {
      payload = buildBody(fallbackModel);
      upstream = await fetch(ai.chatCompletionsUrl, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: `Bearer ${geminiKey}`},
        body: JSON.stringify(payload),
        redirect: 'error',
        signal: AbortSignal.timeout(ai.timeoutMs),
      });
    }
    // The key's own quota in Google Cloud is the hard cap: when Google refuses,
    // tell the visitor the free allowance is used up. Other provider errors are
    // summarised rather than forwarded, so their details stay on the server.
    if (upstream.status === 429) return refuse(res, {reason: 'global', retryAfter: 3600}, payload.stream);
    if (!upstream.ok) {
      console.warn('server chat: provider answered', upstream.status, (await upstream.text().catch(() => '')).slice(0, 300));
      const message = 'Cutline’s free AI could not answer just now. Try again shortly, or add your own key in ⚙ AI model settings.';
      if (payload.stream) {
        res.writeHead(502, {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store'});
        return res.end(message);
      }
      return respond(res, 502, {error: {message}});
    }
    const contentType = upstream.headers.get('content-type') || (payload.stream ? 'text/event-stream' : 'application/json');
    streaming = true;
    res.writeHead(upstream.status, {'Content-Type': contentType, 'Cache-Control': 'no-store'});
    if (upstream.body) {
      for await (const chunk of upstream.body) res.write(chunk);
    } else {
      res.write(await upstream.text());
    }
    return res.end();
  } catch {
    // The answer already started, so a second set of headers would crash. Drop the
    // connection instead: the browser then sees a failed answer, not a finished one.
    if (streaming) return res.destroy ? res.destroy() : res.end();
    return respond(res, 502, {error: {message: 'Could not reach the AI chat provider. Try again shortly.'}});
  }
}

async function handleTranscribe(req, res, body) {
  if (!sameOriginChat(req)) {
    return respond(res, 403, {error: {message: 'Cross-origin transcription requests are not allowed.'}});
  }
  const ai = aiConfig();
  // Server key only: a visitor's own key is never sent here. With their own key the
  // browser calls Gemini directly (captions-ai.js).
  const geminiKey = ai.geminiKey;
  if (!geminiKey) {
    return respond(res, 503, {
      error: {message: 'Google Gemini STT is not configured yet. Falling back to open-source multilingual Whisper.'},
    });
  }
  const audioBase64 = typeof body?.audioBase64 === 'string' ? body.audioBase64.trim() : '';
  const mimeType = typeof body?.mimeType === 'string' && body.mimeType.startsWith('audio/') ? body.mimeType : 'audio/wav';
  if (!audioBase64 || audioBase64.length > 18_000_000) {
    return respond(res, 400, {error: {message: 'Provide a valid audio payload under 13 MB.'}});
  }
  // Server captions cost more than a chat turn, so each one counts as 5.
  const verdict = await quota.take(req, {cost: 5});
  if (!verdict.ok) return refuse(res, verdict, false);
  const model = ai.sttModel;
  const duration = Number.isFinite(Number(body?.duration)) ? Number(body.duration) : 60;
  try {
    const upstream = await fetch(ai.generateContentUrl(model), {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'x-goog-api-key': geminiKey},
      body: JSON.stringify({
        contents: [{
          parts: [
            {
              text: `Transcribe this ${duration.toFixed(1)}s audio verbatim with exact timestamps. Preserve the exact spoken language(s) (e.g. Hindi/Hinglish in natural Romanized script, English, Spanish, etc.) — never translate or invent words. Omit silent or music-only parts. Split into punchy 3-6 word caption cues. Respond ONLY with valid JSON: {"language":"detected","cues":[{"start":0.0,"end":2.4,"text":"..."}]}`,
            },
            {inlineData: {mimeType, data: audioBase64}},
          ],
        }],
        generationConfig: {temperature: 0, responseMimeType: 'application/json'},
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(ai.timeoutMs),
    });
    if (!upstream.ok) {
      return respond(res, upstream.status, {error: {message: 'Google Gemini STT request failed.'}});
    }
    const data = await upstream.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return respond(res, 502, {error: {message: 'Invalid transcription format from Gemini.'}});
    const parsed = JSON.parse(jsonMatch[0]);
    return respond(res, 200, {
      provider: 'google-gemini',
      language: parsed.language || 'auto',
      cues: Array.isArray(parsed.cues) ? parsed.cues : [],
    });
  } catch {
    return respond(res, 502, {error: {message: 'Could not reach Google Gemini STT.'}});
  }
}

export default async function handler(req, res) {
  const action = new URL(req.url || '/', 'http://localhost').searchParams.get('action');
  if (action === 'creator-ai') return handleCreatorAi(req,res);
  if (action === 'music') return handleMusic(req, res);
  if (action === 'viewer-test') return handleViewerTests(req, res);
  if (action === 'drive-folder') return handleDriveList(req, res);
  if (action === 'finished') return handleFinished(req, res);
  if (req.method === 'GET') {
    if (action === 'spotify') return spotifyLookup(req, res);
    if (action === 'chat') {
      const ai = aiConfig();
      return respond(res, 200, {configured: Boolean(ai.geminiKey), model: ai.chatModel});
    }
    const config = vaultConfig();
    if (!config) return respond(res, 200, {configured:false});
    try {
      const settings = await fetch(config.url + '/auth/v1/settings', {
        headers:{apikey:config.publishableKey}, redirect:'error', signal:AbortSignal.timeout(5000),
      });
      if (!settings.ok) throw Error('Auth settings unavailable');
      const {external,disable_signup} = await settings.json();
      const providers = ['google', 'github'].filter(provider => external?.[provider] === true);
      return respond(
        res,
        200,
        providers.length
          ? {url:config.url, publishableKey:config.publishableKey, providers, allowSignup:disable_signup!==true}
          : {configured:false},
        providers.length ? {'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'} : {},
      );
    } catch {
      return respond(res, 503, {error:'Could not check vault sign-in.'});
    }
  }
  if (req.method !== 'POST') return respond(res, 405, {error:'Use GET or POST.'}, {Allow:'GET, POST'});
  let body;
  try { body = await readJsonBody(req, action === 'chat' ? 262144 : 16384); }
  catch { return respond(res, 400, {error:'Invalid vault request.'}); }
  if (action === 'chat') return handleChat(req, res, body);
  if (action === 'transcribe') return handleTranscribe(req, res, body);
  try {
    const vault = await openVault(req);
    if (body?.action === 'status') return respond(res, 200, {connected:Boolean(await vault.getKey())});
    if (body?.action === 'disconnect') {
      await vault.clearKey();
      return respond(res, 200, {connected:false});
    }
    if (body?.action !== 'connect' || typeof body.key !== 'string' || !/^[\x21-\x7e]{8,256}$/.test(body.key)) {
      return respond(res, 400, {error:'Enter a Windsor API key.'});
    }
    const url = new URL('https://connectors.windsor.ai/instagram');
    url.search = new URLSearchParams({api_key:body.key, fields:'account_name', date_preset:'last_1dT'}).toString();
    const check = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(12000)});
    if ([401,403].includes(check.status)) return respond(res, 403, {error:'Windsor denied access. Check your API key and Instagram connection.'});
    if (!check.ok || !Array.isArray((await check.json()).data)) return respond(res, 502, {error:'Could not verify your Windsor connection.'});
    await vault.setKey(body.key);
    return respond(res, 200, {connected:true});
  } catch (error) {
    return respond(res, error instanceof VaultError ? error.status : 502, {
      error:error instanceof VaultError ? error.message : 'Vault temporarily unavailable.',
    });
  }
}
