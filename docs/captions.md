# Checked captions

Cutline writes captions on the creator's device and then checks every word against a second listen.
With the default on-device engine, no audio leaves the device: only the optional grammar and sense pass
sends caption text to Cutline's chat endpoint. If you pick Groq or Sarvam instead, the audio goes from your
browser to that service.

## How a caption is made

1. **Whisper writes the words.** `word-transcribe-worker.js` (shared with smart merge) runs
   `onnx-community/whisper-base_timestamped` with transformers.js and returns every word with a start and end time.
2. **A second model listens again.** `omni-worker.js` runs Meta's Omnilingual ASR CTC model. It has no language
   model, so it writes the letters it hears instead of fluent guesses. `transcript.js` → `rematchWords` lines the
   two up letter by letter (edit-distance alignment that also prefers letters heard near the caption word's time)
   and marks each word:
   - `confirmed`: at least 80% of the letters agree,
   - `close`: 50–80% (often a spelling difference such as "wat" for "what"),
   - `disputed`: the second model heard different letters,
   - `unheard`: the second model heard nothing there (a common sign Whisper invented the word).
   Words the second model heard that are missing from the captions (repeats, false starts Whisper smoothed over)
   are listed separately.
3. **Grammar and sense pass (optional).** `caption-check.js` sends only the flagged words, with what the second
   model heard, to Cutline's Gemini chat endpoint. A proposed fix is applied only if it is closer to the heard
   letters than the original word was. Everything else stays a visible suggestion.
4. **The creator listens.** Flagged words are highlighted; clicking a word plays it. Lines are marked reviewed by hand.

The UI states agreement as "Both speech models agree on N of M words" and adds that agreement makes a mistake less
likely, not impossible. It never claims captions are 100% correct.

## Looks

- Clean looks (`caption-styles.js`): drawn on a canvas, the same code for preview and export. Word highlight,
  one word at a time, boxes, serif, glow. "Describe a look" turns plain words into a style (keywords locally,
  Gemini when available, always clamped by `sanitizeStyle`).
- Animated looks (`caption-fancy.js`): pop bounce, neon sweep, slide up, sticker word. Written as `.ass` and drawn
  by libass both in the preview (JASSUB, `vendor/jassub/`) and in the export (FFmpeg.wasm `subtitles` filter) with
  bundled OFL fonts, so the two match.
- Every export's posting pack includes `captions.srt` and `captions.ass` (karaoke timing per word).

## Measured so far

On an 11 s public-domain clip (fixture `tests/fixtures/jfk-two-listens.json`) the second model could not make out the
last phrase of the old recording, so those 10 words are flagged for a listen. That's a false alarm, the safe kind.
On a 14 s modern talk clip in Chrome, 36 of 37 words agreed and the one flagged word ("writes", heard as "rights")
was the only disagreement. These are two clips, not a benchmark.
