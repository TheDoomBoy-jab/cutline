# Smart merge: raw clips to one take

`creator-studio/merge.html` turns a folder of raw clips (the usual UGC hand-off: a Drive folder of takes) into one tight video, with a reason for every cut.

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

## Delivery cues (what they are and aren't)

The score (0–100, labelled steady / some hesitation / hesitant) counts filler words, pauses inside a line, pace against the same speaker's median, volume against their median, and trailing off at the end of a line. These are audio measurements used to choose between takes of the same line. They can't tell how confident someone feels, and a unique line is never cut for a low score.

## Google Drive links

- The folder must be shared as **Anyone with the link**.
- `GET /api/drive-folder?folder=<id or link>` (a `vault` action) reads Drive's embedded folder view and returns only file names and ids: videos only, one level of subfolders, at most 60 files. It refuses cross-site requests and allows 30 lookups per address per 10 minutes.
- The browser downloads each video straight from `drive.usercontent.google.com`, which sends `Access-Control-Allow-Origin: *`. Footage never passes through Cutline's server.
- The embedded folder view is not an official Drive API and could change. If it does, people can still download the folder and pick it from their device.

## Known limits

- Whisper tends to tidy speech: a quick restart can come back as one stretched word, so it can't be cut. Lines with a word longer than about 0.95 s are flagged "listen to this line" instead of guessed at.
- Everything runs in the browser, so very large folders are slow. Each clip is loaded into the encoder one at a time; files above 1.5 GB are refused.
- The speech model (about 80 MB) downloads once on first use.
