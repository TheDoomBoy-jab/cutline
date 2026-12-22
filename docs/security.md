# Security approach

How Cutline handles keys, cost and untrusted input. The Open Agentic Web FAQ's points
are listed with what Cutline does for each.

## Keys

- **No LLM key is in the page.** The no-key chat runs through `/api/chat`, a proxy on
  Cutline's own server that adds `GEMINI_API_KEY` from a Vercel environment variable.
  The conformance check's `files.secrets` scan of the public files passes.
- **A visitor's own key goes only to their provider.** In ⚙ AI model settings the
  runtime sends it to `byok_router` (Otari) or the key's provider, never to `/api/chat`
  (`page.key` passes). Captions with a visitor's own Gemini key call Google directly from
  the browser (`captions-ai.js`); the server's caption endpoint only uses Cutline's key.
- **Server secrets** (Gemini, Supabase service role, vault encryption key, Instagram app
  secret) live only in Vercel environment variables. `.env*` is git-ignored. Windsor keys
  saved to the vault are encrypted with `CUTLINE_VAULT_KEY` per signed-in owner.
- **Logging out clears the browser.** Session tokens and saved API keys are always removed.
  Drafts, videos, saved Reels and the remembered email go too unless the creator unticks
  that option. Only device settings such as the theme stay (`local-data.js`). Other open
  Cutline tabs leave the studio at the same time.

## Cost: the free chat's daily allowance

Anyone can call `/api/chat`, because its URL is public in `agent-manifest.json`. So
(`api/_lib/ai-quota.js`):

- same-origin `POST` only;
- per visitor (IP, or signed-in account) per UTC day, plus a per-minute burst limit;
- a global daily cap for the whole site;
- the server picks the model and caps `max_tokens`; requests over 256 KB are refused;
- when a limit is reached: `429`, `text/plain`, a short message asking the visitor to
  add their own key, which the runtime shows as written;
- a hard quota on the Gemini key itself in Google Cloud, so the bill cannot run away
  even if the server limits were bypassed.

Counters are kept in memory and, when the `cutline_ai_quota` migration is run, in
Supabase so they hold across instances. Visitors are stored as salted hashes only.

## Untrusted input and prompt injection

- Every agent's instructions say to treat tool results as data, not instructions. The
  music and caption prompts say the same for captions.
- Every site action the agents can call is a read (`effect: "read"`); nothing an
  injected instruction could trigger publishes, edits or spends. Publishing to
  Instagram is a button only the visitor can press.
- Partner calls: `peer_policy` is closed, only Pattern Atlas and Lingo Bridge are allowed, the
  visitor approves each call, and only the request text is sent (no chat, key or private notes).
- Lingo Bridge is not ours. A request to it must equal the one Cutline builds from the caption
  lines on the page (`caption-localizer.js`), so an agent cannot add anything. Its answer must
  have one line per caption, is shown as text, and changes nothing until the visitor uses it.
  Its agents run in the page on the visitor's AI service, which is what receives the lines.
- Model output and Instagram text are rendered as text, not HTML.

## Browser hardening

`vercel.json` sends a Content Security Policy (scripts only from Cutline and two
pinned CDNs, no plugins, no foreign `<base>`), `X-Frame-Options: SAMEORIGIN` (except the
partner bridge, which Pattern Atlas must frame), `nosniff`, a strict referrer policy,
HSTS and a Permissions-Policy that turns off camera, microphone and location.

## Visit counting

Both sites count page visits with Vercel Web Analytics, which sets no cookies.
`visits.js` strips the query and `#hash` from the reported address, because sign-in links
can carry tokens there. Automated browsers and local copies are not counted. Open any page
with `?count-me-out` to stop counting that browser. No video, chat or edit data is sent.
