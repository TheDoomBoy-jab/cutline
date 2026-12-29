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
  secret) live only in Vercel environment variables. `.env*` is git-ignored. Instagram
  logins saved to the vault are encrypted with `CUTLINE_VAULT_KEY` per signed-in owner.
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

The burst slot is taken before the database is asked, so requests sent at the same moment
can't slip past it. The per-minute count is per server instance.

## Cost: the download relay

`/api/drive-file` streams public Drive videos and Jamendo tracks, so Cutline pays for the
traffic. It accepts same-origin requests for a Drive or Jamendo id only, and
(`api/_lib/relay-limit.js`) allows each visitor 120 files per 10 minutes and 10 GB per UTC
day, with 40 GB per day for everyone. Over the limit it answers `429` with `Retry-After`.
Change the limits with `CUTLINE_RELAY_FILES_PER_10_MIN`, `CUTLINE_RELAY_DAILY_GB_PER_VISITOR`
and `CUTLINE_RELAY_DAILY_GB_GLOBAL`.

These counters live in each server instance's memory, so the real total can be higher when
several instances run. For an exact cap, add a rate-limit rule for the path in Vercel Firewall.

## What leaves the browser

Analysis, cuts, on-device captions and export run in the browser. Footage leaves it only for:

- **Google Drive links:** the videos pass through Cutline's relay and are not stored.
- **Groq or Sarvam captions:** audio goes from the browser to the provider you picked.
- **Cover review:** one 768 px JPEG of the cover goes to the AI service.
- **Publishing to Instagram:** after you confirm, the finished MP4 is uploaded to your own
  Cloudinary account, because Instagram needs a public address to fetch it from.
- **Remote viewer tests** (off on the live site): the two clips you approve are uploaded to
  private storage. Their paths are always rebuilt on the server from the owner and test ids,
  and only the server can write the test records.

## Untrusted input and prompt injection

- Every agent's instructions say to treat tool results as data, not instructions. The
  music and caption prompts say the same for captions.
- Every site action the agents can call is a read (`effect: "read"`); nothing an
  injected instruction could trigger publishes, edits or spends. Publishing to
  Instagram is a button only the visitor can press.
- Partner calls: `peer_policy` is closed, only Pattern Atlas, Lingo Bridge and Brand Desk are allowed, the
  visitor approves each call, and only the request text is sent (no chat, key or private notes).
- Lingo Bridge is not ours. A request to it must equal the one Cutline builds from the caption
  lines on the page (`caption-localizer.js`), so an agent cannot add anything. Its answer must
  have one line per caption, is shown as text, and changes nothing until the visitor uses it.
  Its agents run in the page on the visitor's AI service, which is what receives the lines.
- Brand Desk gets a cut sheet (timings, captions, when the product appears) beside the request, as
  `sly_data`, so no model reads it. The request text must name the hash of the edit on the page, and
  the consent card shows the whole sheet. Brand Desk checks the same hash before it opens a review.
  Its `review_cut` action accepts calls from Cutline's origin only and runs in its own window. An answer must match
  the edit's hash and a closed format, and is shown as text. Pasted answers are not signed.
- Model output and Instagram text are rendered as text, not HTML.

## Browser hardening

`vercel.json` sends a Content Security Policy (scripts only from Cutline and the
exact, versioned jsDelivr files the speech workers load, no plugins, no foreign `<base>`), `X-Frame-Options: SAMEORIGIN` (except the
partner bridge, which Pattern Atlas must frame), `nosniff`, a strict referrer policy,
HSTS and a Permissions-Policy that turns off camera, microphone and location.

## Visit counting

Both sites count page visits with Vercel Web Analytics, which sets no cookies.
`visits.js` strips the query and `#hash` from the reported address, because sign-in links
can carry tokens there. Automated browsers and local copies are not counted. Open any page
with `?count-me-out` to stop counting that browser. No video, chat or edit data is sent.

## Finished video counting

When a visitor saves an edited MP4 or builds a merged video, `work-counter.js` tells
`/api/finished` three things: which of the two it was, how many seconds were trimmed, and
whether it is that browser's first. The bundled sample is counted separately. The server
adds them to daily totals in Supabase, and no address, account, file name or visitor id is
stored. `?count-me-out`, automated browsers and local copies are skipped here too.

To set it up, run `supabase/migrations/202612230001_cutline_finished_work.sql` once. To see
the totals, run `select * from cutline_finished_totals;` in the Supabase SQL editor.

How to read them:

- `finished` counts videos, not people. Saving the same source again without reloading the
  page is not counted twice, but reloading and saving it again is.
- `browsers` is close to a number of people, but one person with two browsers, or with
  cleared site data, counts twice.
- A video merged and then exported from the studio adds one merge and one export.
- Batch exports count as finished, without their trimmed seconds.
- The database function accepts the site's public key, so a determined person could add
  false counts. It adds one at a time and stops at 2,000 a day per kind.
