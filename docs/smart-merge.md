# Smart merge: raw clips to one take

In the studio, choose **Many raw clips → one take** at the top (or open `/?guest#merge`). It turns a folder of raw clips (the usual UGC hand-off: a Drive folder of takes) into one tight video, with a reason for every cut.

## Where it lives

- **Studio:** the "What are you starting with?" switch (`studio-modes.js`) shows the merger panel. **Open merged video in the studio** renders the merge and hands the file to the normal studio flow (timeline review, trims, music, captions, export) through the `cutline-load-video` event.
- **Agents:** `studio_director` lists `website_get_smart_merge_results` (read-only). It returns counts, timings, cut kinds and delivery labels, with no transcript text, and the director suggests the merger when a visitor has several takes to combine.
- **Stand-alone:** `/merge.html` mounts the same module (`smart-merge.js`) and downloads the MP4.
- **More tools:** a mode is a `data-start-mode` button plus a `data-start-panel` section and a mount function in `studio-modes.js`. Captions has a reserved, hidden slot (`#studio-captions`).

## Flow

1. **Bring the clips.** Pick a folder or files, drop them, or paste links: a public Google Drive folder, Drive file links, or direct `.mp4/.mov` URLs. Clips are ordered by file name with numeric sorting (`IMG_0002` before `IMG_0010`), and can be reordered.
2. **Listen on the device.** Each clip's audio is decoded to 16 kHz mono and transcribed with Whisper base (`onnx-community/whisper-base_timestamped`, word timestamps) in a Web Worker (`word-transcribe-worker.js`). Words with no sound under them are dropped (Whisper invents words over silence), and word edges are snapped to where the loudness envelope shows sound.
3. **Plan** (`take-plan.js`, pure and Node-tested):
   - **Repeated lines.** Lines (split on pauses over 0.55 s or sentence ends) that share most of their words in order, across all clips, are grouped as retakes. The kept take is the most complete one with the steadiest delivery cues; ties go to the later take. Short lines need a closer match, so "first line here" and "second line here" are not treated as retakes.
   - **False starts and restarts.** A short line restarted by the next one, or a phrase said twice in a row inside a line ("so today I so today I want…").
   - **Stutters and fillers.** "I I", and standalone "um/uh/erm".
   - **Dead air.** Lead-in, tail, and pauses longer than 0.5 s are tightened, keeping 0.18 s of breathing room around each line.
   - Clips with no speech fall back to removing quiet stretches; clips with no audio are kept whole.
4. **Review.** Every line shows whether it is kept, why it was cut, and its delivery cues. Untick or tick any line or small cut. The merged preview plays the kept parts in order.
5. **Export.** FFmpeg.wasm renders each clip's kept parts to the same size (1080×1920 or 1920×1080 by majority orientation), 30 fps, 48 kHz stereo AAC with 20 ms audio fades at each cut, then joins the parts without re-encoding. An edit list (`cutline-smart-merge/v1` JSON) can be downloaded too.

## Editor pass and word safety

- **Editor pass (on by default, can be turned off).** After the clips are transcribed on the device, Cutline's AI (Gemini, through Cutline's server and its daily allowance) reads every line of every clip in order, like a human editor. It returns only *whole lines* to remove: `repeat` (keeps one take and names it), `false-start`, `flub` (names the better take) and `out-of-place` ("wait, is it recording?", talking off camera, words the speech model invented over silence). Only the words are sent, never audio or video.
- Its reply is checked in `merge-editor.js` before it is used: unknown kinds are ignored, a repeat or flub must point at a take that stays, and a reply that would remove more than 60% of the lines is thrown away. If the pass fails, is over the allowance or is switched off, the built-in rules decide, and the status line says so. Each cut it makes is labelled "Editor:" in the review list, and every line can still be ticked back in.
- **No word in a kept line is cut.** Every kept word is protected with 0.08 s before and 0.14 s after, cut points move to the quietest moment in the pause next to them, and silent gaps under 0.3 s are left in. The merger keeps words even when they are spoken quietly (captions still drop words with no sound under them; the merger only marks them).

## File formats

MP4, MOV (including iPhone HEVC), M4V, WebM, MKV and 3GP. If the browser can't show a clip's picture (it reports a 0×0 frame) or can't decode its audio, the built-in FFmpeg.wasm converter (about 30 MB, loaded once) extracts 16 kHz mono audio for the speech model and makes a small H.264 copy for the preview. Export always encodes from the original file, applying its rotation. Tested in Chrome with an iPhone-style HEVC .mov rotated 90°, a ProRes .mov with PCM audio, an H.264 .mkv with Opus and a VP9 .webm.

## Delivery cues (what they are and aren't)

The score (0–100, labelled steady / some hesitation / hesitant) counts filler words, pauses inside a line, pace against the same speaker's median, volume against their median, and trailing off at the end of a line. These are audio measurements used to choose between takes of the same line. They can't tell how confident someone feels, and a unique line is never cut for a low score.

## Google Drive links

- The folder must be shared as **Anyone with the link**.
- `GET /api/drive-folder?folder=<id or link>` (a `vault` action) reads Drive's embedded folder view and returns only file names and ids: videos only, one level of subfolders, at most 60 files. It refuses cross-site requests and allows 30 lookups per address per 10 minutes.
- The videos then stream to the browser through Cutline's `/api/drive-file` relay, which stores and logs nothing. To keep footage off Cutline's server entirely, download the folder and choose it from your device.
- The relay allows 120 files per visitor per 10 minutes and 10 GB per visitor per day, with a 40 GB daily cap per server instance ([details](security.md#cost-the-download-relay)).
- The embedded folder view is not an official Drive API and could change. If it does, people can still download the folder and pick it from their device.

## Known limits

- Whisper tends to tidy speech: a quick restart can come back as one stretched word, so it can't be cut. Lines with a word longer than about 0.95 s are flagged "listen to this line" instead of guessed at.
- Everything runs in the browser, so very large folders are slow. Each clip is loaded into the encoder one at a time; files above 1.5 GB are refused.
- The speech model (about 80 MB) downloads once on first use.
