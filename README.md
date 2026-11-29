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

The local Cutline network can ask Pattern Atlas across origins after a consent card. The outbound request is checked against four short fields: `niche`, `duration_seconds`, `goal`, and `desired_arc`; other payloads are declined. The local partner URL must be replaced with the deployed HTTPS origin before publishing. A full privacy receipt and the specialist network remain to build. Until a live BYOK call is tested, do not claim end-to-end interoperation is complete.

Build checks from the repository root:

`node ../agentic-web/skills/agentify-website/scripts/build_network.mjs creator-studio/cutline_studio.hocon --manifest creator-studio/agent-manifest.json --check`

`node ../agentic-web/skills/agentify-website/scripts/build_network.mjs pattern-atlas/pattern_atlas.hocon --manifest pattern-atlas/agent-manifest.json --check`

## Guardrails

Measurements are heuristics, not retention predictions. Safe zones are adjustable previews, not official Instagram specifications. Sample footage and artwork must be original or properly licensed.

## Repository

This project is intentionally separate from the Cognizant reference repository. Its source can later incorporate the reference browser runtime and generated network artifacts under the relevant license.
