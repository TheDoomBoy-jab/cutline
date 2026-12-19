# V1 implementation status

> **Historical snapshot.** This page describes the first version and is kept for reference. Both sites have since been deployed, and the no-key chat now runs through Cutline's server proxy. For current status see the README's [Status (honest)](../README.md#-status-honest) section.

Four stages: timeline (including optional history), Format DNA, canon, cover lab.

Implemented: local media analysis, history comparison, private project choice persistence, report download, browser runtime, director plus four specialist definitions, public Pattern Atlas read bridge, complete peer payload review, per-request allow/decline receipts, deployment configuration generator.

The local catalog contains curated examples, not scraped benchmarks. Sample metrics are explicitly illustrative. The model interprets real tool measurements; it does not predict virality.

## Deployment configuration

Edit `creator-studio/config.json` for allowed public categories, duration limit, peer URL, provider endpoint and model. Run `npm run configure`, then run the upstream network builder for each site (commands in README). `CUTLINE_PEER_URL`, `CUTLINE_PROVIDER_URL`, and `CUTLINE_MODEL` override deployment settings during configure. Keys belong only in the browser settings.

Deploy the `pattern-atlas` and `creator-studio` directories as separate static site roots. Generated `vercel.json` files provide discovery CORS headers and sandbox worker policy. Configure the real Atlas HTTPS network URL before publishing. Do not deploy localhost peer configuration.

## Verification still required

- A real model key must be supplied by the visitor in the browser to verify specialist delegation and successful/declined peer requests end to end.
- Deployment requires hosting access and a selected domain. (Done since: both sites are live on Vercel.)
- Cover specialist reads current image dimensions, title statistics and crop guide settings. Image recognition and OCR are not implemented.
- Canon specialist can read current notes only when the visitor enables the sharing checkbox; otherwise the action omits notes.
- Current report is a downloadable snapshot, not an immutable publication or locked collaboration manifest.
- Source runtime tools and the development server still come from the sibling reference repository. Vendor those build scripts or add a pinned dependency before distributing the repository alone.

These are material boundaries, not completed production capabilities.
