# Cutline implementation status — 2026-12-06

This is a delivery ledger, not a promise of reach or a competition result.

## Implemented in checkpoint 1 & 2

- IndexedDB draft recovery for edits, captions, framing, speed, music File, song offset, mix levels and protected phrases. Legacy localStorage drafts still restore.
- Undoable caption review and short source-line playback.
- Evidence-based opening suggestions preserve body edits and respect protected speech. No arbitrary opening trim when measurements are missing.
- Export SHA-256 receipts attach to a selected saved version only when its settings still match.
- Named device-local versions, apply with undo, deletion confirmation, creator-reported results at a stated measurement age, portable JSON experiment history.
- Private consented viewer tests (`viewer-tests-core.js`, `viewer-tests-ui.js`, `viewer-test.html`, `api/_lib/viewer-tests.js`, `supabase/migrations/002_viewer_tests.sql`): randomized balanced assignment, explicit creator share approval required before creating/uploading clips, one-time invite tokens with playback-measured 3s hold/completion, Wilson 95% CI results with explicit `"Inconclusive"` and `"Insufficient sample"` states, and `"Apply version (Undoable)"`. Remote cross-device hosting activates when Supabase `002_viewer_tests.sql` + `CUTLINE_SUPABASE_SERVICE_ROLE_KEY` are configured; same-browser blind invite preview works out of the box.
- Automatic published Reel reconciliation & CSV import (`published-links.js`): links published Cutline Reels to exported saved versions, imports CSV results while keeping missing metrics as `null` instead of `0`, and warns on measurement-age mismatches.
- Device-local reusable creator presets & consented reach study (`reach-study.js`, `learning-ui.js`): saves/applies local presets without cross-creator training, freezes consented baseline/target lift plans, and enforces a minimum `>= 12` post gate with Wilson uncertainty before summarizing empirical lift.

## External infra & longitudinal validation still required

- Run `supabase/migrations/002_viewer_tests.sql`, then `202612220001_viewer_tests_server_only.sql`, and set `CUTLINE_SUPABASE_SERVICE_ROLE_KEY` (plus private `cutline-viewer-tests` storage bucket) in Vercel for multi-device remote viewer links.
- Longitudinal reach validation (`>= 12` real Cutline vs usual workflow posts over elapsed 7-day posting periods) requires real creator postings over time and cannot be synthesized.
