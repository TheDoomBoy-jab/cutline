# Setup and operations guide

The operational details that used to live in the README: local development, the Instagram connection, publishing, batch review, the private Reel vault and running the assistant on-device. For the overview, see the [README](../README.md).

A private creator pre-flight studio and an independent Pattern Atlas site for the Open Agentic Web Challenge.

## Product contract

Cutline analyses a short video locally and gives timestamped, explainable findings. Pattern Atlas supplies public narrative structures. The video and unpublished script are never sent to Pattern Atlas. Model-assisted interpretation is optional and must be labeled separately from measured findings.

## First milestone

- Browser-only video loading, frame-change sampling, audio level and silence analysis.
- Time-coded findings, safe-zone and grid-crop previews.
- Local sample project and exportable pre-flight report.
- Pattern Atlas as a standalone public structural-template site.
- Optional local creator-history CSV comparison with a chronological holdout and an abstaining verdict when evidence is thin. It is a similarity baseline, not a reach predictor.

History CSV columns: `date,niche,duration_seconds,reach,followers_at_post,opening_silence_seconds,cuts_per_10_seconds`. `niche` is optional; all other columns are required. Import posts across the performance range, using your own authorized analytics. The CSV stays in page memory and is not included in exported reports.

Run `npm run dev` from this repository and open `http://127.0.0.1:8088/`. In another terminal run `npm run dev:atlas` and open `http://127.0.0.1:8089/`. Both pages now publish an agent manifest, generated network JSON, discovery files, bridge page, and the bundled browser runtime. Their assistants offer visitor-supplied model settings; local analysis and the pattern catalog still work without a key. The assistant sends the user's chat and any site action results it reads to the chosen model provider. The video file itself is not sent by these actions.

The director delegates to four specialists. Format Architect can ask Pattern Atlas after a consent dialog showing the entire request. Only configured public categories and a duration are accepted; requests containing other fields are blocked. Session receipts record decisions without storing rejected payloads. Edit `creator-studio/config.json`, run `npm run configure`, then build both networks below. Use `CUTLINE_PEER_URL` to supply the deployed HTTPS network URL. Model/provider settings also have environment overrides. See `docs/V1-STATUS.md` for remaining verification and implementation boundaries.

Build checks from the repository root:

`node ../agentic-web/skills/agentify-website/scripts/build_network.mjs creator-studio/cutline_studio.hocon --manifest creator-studio/agent-manifest.json --check`

`node ../agentic-web/skills/agentify-website/scripts/build_network.mjs pattern-atlas/pattern_atlas.hocon --manifest pattern-atlas/agent-manifest.json --check`

## Guardrails

Measurements are heuristics, not retention predictions. Safe zones are adjustable previews, not official Instagram specifications. Sample footage and artwork must be original or properly licensed.

## Repository

This project is intentionally separate from the Cognizant reference repository. Its source can later incorporate the reference browser runtime and generated network artifacts under the relevant license.

## Optional Instagram connection setup

Deploy `creator-studio` as a **Vercel project root** so its `api/instagram/*` serverless routes are available at the same origin as the site. The local static development server does not run these API routes.

1. Create a **Business** type Meta app and add **Instagram → API setup with Instagram login**. In **Set up Instagram business login → Business login settings**, use the **Instagram App ID** and **Instagram App Secret** (these can differ from the general Meta app credentials). Add your Instagram Professional account as a tester while the app is in development mode.
2. Set these Vercel environment variables for the creator-studio project: `CUTLINE_INSTAGRAM_APP_ID`, `CUTLINE_INSTAGRAM_APP_SECRET`, `CUTLINE_PUBLIC_ORIGIN` (exact HTTPS origin, without trailing slash or path), and `CUTLINE_SESSION_KEY` (32 random bytes encoded as base64url; see `creator-studio/.env.example`). Set secrets in Vercel settings, never in `config.json` or the browser. Redeploy after setting them.
3. Add `https://YOUR-CUTLINE-DOMAIN/api/instagram/callback` to **OAuth redirect URIs** in the same Instagram Business login settings. The domain must match `CUTLINE_PUBLIC_ORIGIN` exactly, including any `www`. A Vercel preview URL needs its own redirect entry and environment configuration.
4. Open the deployed Cutline site and use **Connect Instagram**. The server exchanges the code for a long-lived token, stores it in an encrypted HttpOnly cookie, and shows the connected username. **Disconnect** removes that browser's cookie. The token expires after the Meta lifetime; reconnect when prompted.

### Enable Reel publishing and scheduled Insights

1. Add a dedicated [Upstash Redis database](https://upstash.com/docs/redis/features/restapi) and set `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and a random `CRON_SECRET` in Vercel. Use an origin accessible to Meta and the scheduler. Redeploy after setting the variables.
2. From the repository root, set `CUTLINE_PUBLIC_ORIGIN`, the same `CRON_SECRET`, and your Upstash `QSTASH_TOKEN` in your shell. Run `node configure-reel-worker.mjs`. It checks the deployed worker and creates or updates a schedule for that origin every two minutes. This sends scheduled requests to Vercel and consumes [QStash messages](https://upstash.com/pricing/qstash). An existing scheduler can instead issue `GET /api/instagram/worker` with `Authorization: Bearer <CRON_SECRET>` every two minutes.
3. Reconnect Instagram and grant publishing and, if you want outcome tracking, `instagram_business_manage_insights`. Use a test Professional account for the first live approval.
4. Paste the direct HTTPS URL to a video you control. To track the edit, first export it from Cutline and attest that the URL serves that exact MP4. Cutline keeps the export hash and edit segments, but does not upload the file or verify the bytes served by that URL. Review the destination account, full caption, feed visibility, and tracking before approving.

The worker resumes the original Instagram container. Identical account, URL, caption, and feed choices reuse the same submission while its 90-day record is retained. If a job failed before Cutline requested publication, review and approve it again to retry. If Meta never confirms publication, check Instagram before trying another post. Disconnect cancels the grant used by this browser's background jobs. A request already sent to Meta may still finish.

For opted-in Reels, the worker captures follower count at publication and starts requesting media Insights after 24 hours. Meta can delay metrics. Cutline records the actual observation time, admits only 24–26 hour observations with a usable baseline to the Instagram learning cohort, and shows any later observation separately. Open the connected studio or click Refresh results to sync collected outcomes into the browser ledger. The ledger compares those outcomes separately from manual CSV data. It makes advisory recommendations and supports rollback.

Official reference: [Business Login for Instagram](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login), [Media Insights](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights), and [QStash scheduling](https://upstash.com/docs/qstash/api-reference/schedules/create-a-schedule).

## Batch review and Reel library

Choose **Library → Choose videos → Review batch**. Cutline accepts up to 50 clips per batch, up to 250 MB and three minutes each, and processes at most two at once on the device. Each report includes the verdict, timestamped findings, and measured pacing. Reports live in IndexedDB and can be searched, removed, downloaded as JSON, or restored via the library import. You can also import a completed Kafka job response into the same library. The original files stay available to the editor for the most recent batch in the current tab. After reload, choose the original file again to edit it. Export the reports you want to keep independently of browser storage.

### Optional Kafka service for concurrent uploads

The self-hosted service accepts multiple uploads through an authenticated HTTP API, writes each video to its staging volume, and saves a job in a SQLite outbox. It sends job IDs through Apache Kafka and runs independent FFmpeg analyses across partitions. Identical file contents reuse the same job. The service saves completed reports in its catalog and removes the staging video. A restart re-enqueues unfinished jobs.

From the repository root, with Docker Compose available:

```sh
export CUTLINE_BATCH_TOKEN="$(openssl rand -hex 32)"
docker compose -f batch-service/compose.yaml up --build -d
curl -H "Authorization: Bearer $CUTLINE_BATCH_TOKEN" \
  -H "X-File-Name: example.mp4" --data-binary @example.mp4 \
  http://127.0.0.1:8092/v1/jobs
```

Open [the local bulk upload page](http://127.0.0.1:8092/) and enter the batch API token to upload several files and download finished reports. The page keeps the token only in memory. For automation, use `GET /v1/jobs` to page through the catalog and `GET /v1/jobs/<id>` to retrieve a report. Pass the returned `next` cursor as `?before=<cursor>` for older jobs. The API requires the same token on each request. Uploads require a known content length. By default the service admits four simultaneous uploads and 16 total unfinished jobs, processes two partitions concurrently, and responds with 429 when full. The Docker stack binds the API to loopback and keeps the Kafka broker internal. It is a single host deployment. For a shared production service, put it behind HTTPS and per-user authorization, replace the shared disk and SQLite with private object storage and a shared database, and deploy a replicated authenticated Kafka cluster. The Vercel browser app uses local analysis and does not send footage to this service.

Once Meta access is available, an optional importer can page through the connected professional account’s own media, select Reels, and enqueue new media IDs. It should store its progress per account and deduplicate by account plus media ID and analyzer version. Connect and grant permission before scheduling that import. Account-wide imports are deferred with the rest of the Meta setup.

### Finish a Reel

Review a clip, adjust the trims and open **Captions & posting pack**. English transcription downloads Whisper on first use and processes audio in a browser worker. You can also enter timed captions manually. Remember a logo and caption color for future clips. Save your edit before closing the tab, then reopen the same source file to restore it. An export checkpoints the edit before encoding. The ZIP includes an MP4, PNG cover, retimed SRT and post text.

**Make posting packs** in Reel Library processes the chosen clips sequentially, using each saved edit and the remembered brand. **Review an exported MP4 with someone** creates feedback links tied to the exported file's SHA-256 fingerprint. Share the MP4 separately. Anyone with the link can read or change its feedback. The approval records an editorial opinion.

### Optional Instagram approval queue

For an operator with an Instagram account already linked in Ayrshare, host the final MP4 at a URL accessible to Ayrshare. Preview the caption and destination with the command below. Set AYRSHARE_API_KEY in the local shell, optionally AYRSHARE_PROFILE_KEY for a specific client, and append --submit to send the draft to Ayrshare for approval. After a timeout, check the provider dashboard before retrying.

    npm run instagram:draft -- https://media.example.com/edited.mp4 post.txt

### Private Reel vault

Apply `supabase/migrations/202612010001_cutline_vault.sql` to the selected
Supabase project. Enable Google and/or GitHub in Supabase Auth and use the
project's `/auth/v1/callback` URL when configuring the provider. Set the
Cutline production domain as the Site URL when the project is dedicated to
Cutline. Add the production root and its `/#live-insights` URL to the Supabase
redirect allowlist.

Set `CUTLINE_SUPABASE_URL`, `CUTLINE_SUPABASE_PUBLISHABLE_KEY` and
`CUTLINE_VAULT_KEY` in the deployment environment and redeploy. Generate
the vault key with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
Keep the encryption key stable so existing Windsor credentials remain usable.

Sign in, then use **Save Windsor connection** once. The server encrypts your
Windsor key. Supabase stores Reel records and the browser keeps an IndexedDB
cache scoped to your account. Use **Set up two-factor authentication** to
enroll an authenticator app. Once enrolled, the database requires an
MFA-verified session to unlock your vault. The production studio opens after
sign-in. The static loopback development server can still open the editor
without configuring Supabase.

The insights view displays Windsor's available engagement and watch metrics.
It records one snapshot per 15-minute window in the account's browser cache
while the Reel is being tracked. The latest result syncs to the vault, and
the historical chart uses the snapshots captured on that device. Signing out
clears the device cache. To compare public Reels, use a topic or hashtag and
a [SocialKit access key](https://docs.socialkit.dev/api-reference/instagram-reels-search-api).
Only the term and the key are sent to the public search provider.

### Run the assistant on this device

Install [Ollama](https://ollama.com/download) on the device running Cutline.
For the deployed studio, start Ollama with this site's origin allowed:

```sh
OLLAMA_NO_CLOUD=1 OLLAMA_ORIGINS=https://creator-studio-pi-three.vercel.app ollama serve
```

In a second terminal run `ollama pull qwen3:4b`. Then open **AI model settings → Use Ollama on this device**.
The router and model come from `localModel` in `creator-studio/config.json`.
This uses local inference without a provider API key. The browser runtime is the unmodified
agentic-web copy, so every agent uses the one model you choose.
