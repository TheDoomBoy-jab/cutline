# Cutline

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

The director delegates to four specialists. Format Architect can ask Pattern Atlas after a consent dialog showing the entire request. Only configured public categories and a duration are accepted; requests containing other fields are blocked. Session receipts record decisions without storing rejected payloads. Edit `creator-studio/config.json`, run `npm run configure`, then build both networks below. Use `CUTLINE_PEER_URL` to supply the deployed HTTPS network URL. Model/provider settings also have environment overrides. See `V1-STATUS.md` for remaining verification and implementation boundaries.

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

This only sets up account connection. Cutline does **not** publish, host private video, schedule 24-hour Insights collection, or refresh tokens yet. Publishing will require a separately reviewed action, public media storage for Meta ingestion, and durable account storage for scheduled work. For accounts you do not own or manage, Meta requires Advanced Access/App Review.

Official reference: [Business Login for Instagram](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login) and [Instagram app setup](https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app).
