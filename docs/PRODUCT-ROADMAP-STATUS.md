# Cutline implementation status — 2026-12-06

This is a delivery ledger, not a promise of reach or a competition result.

## Implemented in this checkpoint

- IndexedDB draft recovery for edits, captions, framing, speed, music File, song offset, mix levels and protected phrases. Legacy localStorage drafts still restore.
- Undoable caption review and short source-line playback.
- Evidence-based opening suggestions preserve body edits and respect protected speech. No arbitrary opening trim when measurements are missing.
- Export SHA-256 receipts attach to a selected saved version only when its settings still match.
- Named device-local versions, apply with undo, deletion confirmation, creator-reported results at a stated measurement age, portable JSON experiment history.
- Export snapshots mutable settings before asynchronous encoding; audio mix uses the chosen gain rather than an unexplained amplification factor. Voice volume also applies without background music.

## Next delivery gates (not implemented by this checkpoint)

1. Private, consented remote viewer tests: authenticated invitations, private video storage, randomized stable allocation, watch-event validation, duplicate protection, deletion and revocation. No uploads without the creator selecting the footage and explicitly approving sharing.
2. Results UI: uncertainty intervals, predeclared sample target, inconclusive outcomes, matched-age comparison, and applying a tested version. Human preferences must not be labelled Instagram retention predictions.
3. Automatically associate published media with the originating version; import CSV results and reconcile platform metrics without converting missing fields to zero.
4. Reusable creator presets and evidence-linked recommendations. Do not train on another creator's private data without opt-in.
5. Reach study: recruit consenting creators, freeze an evaluation plan, collect representative outcomes, hold out creators and time periods, audit uncertainty and calibration. This needs real participants and elapsed posting time. It cannot be completed by generating sample data.

## Remaining foundation work

- Brand-logo recovery is not included in saved drafts yet.
- Camera export still approximates easing using sampled crop segments.
- No end-to-end export validation against the user's actual Reel was performed in this checkpoint.
- Local versions require reopening the original source video and are not cloud-synced.
- New controls are vanilla JavaScript, consistent with the current editor; no claim of a React/Framer Motion rewrite.
