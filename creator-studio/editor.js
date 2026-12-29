import {savedAiCompletion} from './saved-ai.js';
import {countFinished} from './work-counter.js';
import {createPreviewVolume,volumeGain,volumePercent} from './preview-volume.js';
import {setupEditVersions} from './edit-versions.js';
import {motionScript} from './ae-motion.js';
import {editedCaptions,png,makePack,captionOverlayList} from './finish.js';
import {suggestAllCuts, applyCutSuggestions, selectQuietCuts, retainedSegments, exportFilter, previewFraming, mergeFoundCuts, vertical916Target, exportAudioFilter, editedTimeFromSource, sourceTimeFromEdited, findProtectedOverlap} from './cut-plan.js';
import {normalizePublishedEdit} from './published-edit.js';
import {summarizeTelemetry} from './analyzer.js';
import {generateHookVariants, applyOpeningVariant} from './hook-variants.js';
import {patterns} from './catalog.js';
import {recommendSongs, buildMusicBrief, extractTrendingSounds} from './music-advisor.js';
import {waitForMusicSearch, waitForMusicPreparation} from './music-search.js';
import {chosenSong, searchSongs, showSongs, songName, songsAvailable} from './instagram-songs.js';
import {searchRoyaltyFree, downloadLibraryTrack} from './music-library.js';
import {readAccountKeys} from './account-cache.js';
import {vault} from './reel-vault.js';
import {verifyCaptionsWithGemini, buildFallbackPostCopy, cleanCaptionWord} from './captions-ai.js';
import {decodeToMono16k, transcribeVerified} from './transcript-client.js';
import {ASR_PROVIDERS} from './cloud-asr.js';
import {wordsToCues, retimeCueWords, checkSummary, describeCheck} from './transcript.js';
import {reviewFlaggedWords} from './caption-check.js';
import {LANGUAGES, REGISTERS, adaptCaptions, setCaptionSource, currentCaptionLines} from './caption-localizer.js';
import {mountBrandCheck} from './brand-check.js';
import {FANCY_LOOKS, FANCY_FONTS, isFancy, fancyAssFile, createFancyPreview} from './caption-fancy.js';
import {CAPTION_PRESETS, sanitizeStyle, styleFromPromptWithAI, captionAt, captionStates, drawCaption, captionStateImage, assFile, cleanPlace} from './caption-styles.js';
import {createEditHistory} from './edit-history.js';
import {saveEditDraft, loadEditDraft, restoreLegacyDraft} from './edit-drafts.js';
import {recommendCameraAnglesWithLlm, sampleCameraTransformAt, upsertCameraAngle} from './camera-plan.js';
import {clampMusicOffset, formatSongTimestamp, computeWaveformBars, musicAudioTrimFilter, musicTimeForEditedReel} from './music-window.js';
import {STUDIO_MUSIC_BEDS, synthesizeStudioBedFile} from './studio-music-beds.js';

const seconds = value => `${(Math.round(value * 10) / 10).toFixed(1)}s`;
// Plain words for the reasons cut-plan.js gives (its own strings stay unchanged for tests and saved drafts).
function friendlyReason(reason = '') {
  const quiet = /quiet pause/i.test(reason), still = /static shot/i.test(reason);
  if (quiet && still) return 'Silent and nothing moves';
  if (quiet) return 'Nobody is talking';
  if (still) return 'Nothing moves on screen';
  if (/opening lead-in/i.test(reason)) return 'Slow start before anything happens';
  if (/tight start|opening silence/i.test(reason)) return 'Silent start';
  if (/first visual change/i.test(reason)) return 'Skipped to the first new shot';
  return reason || 'Suggested cut';
}
function friendlyHook(variant) {
  const at = Number(variant?.cuts?.[0]?.end || 0);
  if (variant?.id === 'tight-start') return {title: 'Skip the silent start', text: `Your first ${seconds(at)} have no sound. Start right when it gets going.`};
  if (variant?.id === 'jump-to-motion') return {title: 'Jump to the first new shot', text: `Start at ${seconds(at)}, where the picture first changes.`};
  return {title: variant?.label || 'New start', text: variant?.description || ''};
}

export function setupEditor(state, video) {
  const root = document.createElement('section');
  root.className = 'editor panel';
  root.innerHTML = `<h2>Review your cuts</h2>
    <p class="review-intro">Watch it, trim the slow parts, then download. Steps 3 and 4 are optional extras.</p>
    <section class="review-step risk-heatmap-wrap" aria-labelledby="review-step-watch">
      <div class="review-step-head"><span class="review-step-num" aria-hidden="true">1</span><div><h3 id="review-step-watch">Watch your video</h3><p class="small">This bar is your whole video. Tap anywhere on it to jump there.</p></div></div>
      <ul class="review-legend small" aria-label="What the colours mean"><li><i class="dot dot-green"></i>Something is happening</li><li><i class="dot dot-amber"></i>Same shot for a while</li><li><i class="dot dot-red"></i>No sound</li></ul>
      <div class="risk-heatmap" role="img" aria-label="Where your video slows down"></div>
      <p class="review-beats-label small muted">Story moments, tap one to jump to it</p>
      <div class="beat-snap-bar" aria-label="Story moments"></div>
      <div class="edit-actions"><button class="button watch-original" type="button">Play original</button><button class="button preview-edit" type="button">Play edited version</button><label class="speed-label">Speed <select class="speed"><option value="0.75">0.75×</option><option value="1" selected>Normal</option><option value="1.1">1.1×</option><option value="1.15">1.15×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label><strong class="edited-duration-badge" aria-live="polite"></strong></div>
      <div class="music-restored-bar" role="status" hidden>
        <span class="music-restored-text"></span>
        <div class="music-restored-actions">
          <button class="button music-restored-play" type="button" hidden>Play song</button>
          <button class="button music-restored-remove" type="button">Remove</button>
        </div>
      </div>
    </section>
    <section class="review-step review-trim" aria-labelledby="review-step-trim">
      <div class="review-step-head"><span class="review-step-num" aria-hidden="true">2</span><div><h3 id="review-step-trim">Trim the slow parts</h3><p class="small">We found moments where nobody talks or nothing moves. Tick the ones you want gone. Some pauses are on purpose, so play each one first.</p></div></div>
      <div class="edit-actions"><button class="button primary apply-all-cuts" type="button">Cut all suggestions</button><button class="button auto-cut">Pick the safe ones and play</button><button class="button undo-edit-inline" type="button" disabled>Undo</button><button class="button redo-edit-inline" type="button" disabled>Redo</button></div>
      <div class="cuts"></div>
      <p class="summary"></p>
      <div class="edit-actions"><button class="button manual-cut">Cut where the video is paused</button><button class="button reset">Put all cuts back</button></div>
      <details class="studio-disclosure review-settings"><summary>Trim settings</summary>
        <label class="small"><input class="protect-captions" type="checkbox" checked> Never cut while someone is speaking</label>
        <label class="small">Words to always keep, separated by commas <input class="keep-phrases" type="text" placeholder="e.g. link in bio, follow for part 2"></label>
        <label>Shortest pause worth cutting (seconds) <input class="minimum" type="number" min=".3" max="30" step=".1" value="1"></label>
        <label>Breathing room kept around each cut (seconds) <input class="padding" type="number" min="0" max="2" step=".05" value=".15"></label>
        <label>Most of the video we may suggest cutting (%) <input class="cut-budget" type="number" min="1" max="50" step="1" value="15"></label>
        <button class="button suggest">Find slow parts again</button>
        <p class="small muted">"Pick the safe ones" only picks pauses that are silent or still, and skips anything you have asked to keep.</p>
      </details>
    </section>
    <section class="review-step hook-variants-wrap" aria-labelledby="review-step-hook">
      <div class="review-step-head"><span class="review-step-num" aria-hidden="true">3</span><div><h3 id="review-step-hook">Start stronger <span class="review-optional">optional</span></h3><p class="small">The first seconds decide if people keep watching. Try a different first moment without redoing your edit.</p></div><button class="button undo-edit-inline" type="button" disabled>Undo</button></div>
      <div class="hook-variants"></div>
    </section>
    <section class="review-step review-extras" aria-labelledby="review-step-extras">
      <div class="review-step-head"><span class="review-step-num" aria-hidden="true">4</span><div><h3 id="review-step-extras">Add extras <span class="review-optional">optional</span></h3><p class="small">Open any of these to add music, zooms or captions.</p></div></div>
    <details class="studio-disclosure music-panel"><summary>🎵 Background music <span class="music-summary-badge" hidden></span></summary>
      <div class="lucida-reference">
        <div class="music-finder-head">
          <h3>Find music for your Reel</h3>
          <p class="small music-finder-sub">Find a song, pick the part you like, and hear it with your Reel. What you can find depends on the music source.</p>
        </div>
        <div class="music-finder-section">
          <div class="music-mood-row">
            <label class="music-field music-field-grow"><span>What should it feel like?</span><input class="music-mood" maxlength="160" placeholder="Optional: nostalgic, playful, tense…"></label>
            <button class="button music-recommend" type="button">Suggest songs for my video</button>
          </div>
          <p class="small music-finder-hint">Cutline’s AI looks at your captions, pace and one frame of the video, then suggests songs you can search for below.</p>
          <div class="music-recommendations" aria-live="polite"></div>
        </div>
        <div class="music-finder-section">
          <div class="music-search-grid">
            <label class="music-field music-field-query"><span class="music-query-label">Song or artist</span><input class="lucida-query" type="search" maxlength="100" placeholder="Search a song or artist"></label>
            <label class="music-field music-field-artist" hidden><span>Artist (optional)</span><input class="music-artist" type="search" maxlength="100" placeholder="Artist name"></label>
            <label class="music-field"><span>Music</span><select class="music-length"><option value="preview">Popular songs · 30-second previews</option><option value="library">Full songs · royalty-free</option><option value="instagram" hidden disabled>Instagram songs · added when you post</option></select></label>
            <div class="music-search-actions">
              <button class="button primary lucida-search" type="button">Find tracks</button>
              <button class="button lucida-cancel" type="button" hidden>Cancel</button>
            </div>
          </div>
          <p class="small lucida-status" role="status">Choose a song to search.</p>
          <div class="lucida-results"></div>
          <p class="small instagram-song-note" role="status" hidden></p>
          <label class="small music-rights-row"><input class="music-rights" type="checkbox"><span>I have the rights to use the selected recording in this Reel.</span></label>
        </div>
        <div class="studio-beds-wrap">
          <span class="small music-beds-label">Or load a royalty-free Cutline Studio bed instantly:</span>
          <div class="studio-beds"></div>
        </div>
      </div>
      <p class="small music-credit" hidden></p>
      <p class="small music-brief">Load a video to get music ideas that match its pace.</p>
      <details class="studio-disclosure"><summary>Choose music in Instagram instead</summary><div class="edit-actions"><button class="button find-ig-music" type="button">Find Instagram sounds</button></div>
      <div class="music-trending-list" role="status"></div>
      <div class="music-handoff" hidden>
        <p>For a song from Instagram’s library, export your edit, open it in the Instagram app and choose <strong>Add audio</strong> before sharing.</p>
        <button class="button music-export" type="button">Go to video export</button>
        <a class="button" href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">Open Instagram</a>
      </div></details>
      <details class="studio-disclosure spotify-reference"><summary>Look up a Spotify song</summary>
        <div class="spotify-lookup-row"><label class="music-field"><span>Spotify track link</span><input class="spotify-url" type="url" inputmode="url" placeholder="https://open.spotify.com/track/…"></label><button class="button spotify-lookup" type="button">Look up song</button></div>
        <p class="small spotify-status" role="status">Spotify is for reference. Add its sound in Instagram or provide a licensed audio file.</p>
        <div class="spotify-result"></div>
      </details>
      <p class="small music-active" role="status">No background track selected.</p>
      <div class="music-window-panel" hidden>
        <div class="music-window-head">
          <strong class="small music-window-title">Song section for your Reel</strong>
          <span class="small music-window-range">0:00 – 0:12</span>
        </div>
        <div class="music-wave-wrap" aria-label="Drag to select which part of the song plays during your Reel">
          <canvas class="music-wave" width="600" height="64"></canvas>
          <div class="music-window-box" aria-hidden="true"></div>
        </div>
        <label class="small">Start song at <input class="music-offset" type="range" min="0" max="0" step="0.1" value="0"></label>
        <p class="small music-window-help">Drag the highlighted section, then preview it with your Reel.</p>
      </div>
      <label>Or use audio from your own MP3, WAV, M4A, or MP4 <input class="music-file" type="file" accept="audio/*,video/mp4,.mp4"></label>
      <label>Music volume <input class="music-volume" type="range" min="0" max="2" step="0.025" value="0.35"><output class="music-volume-out">35%</output></label>
      <p class="small">100% is the original level. Boost up to 200% for quiet recordings; high levels can distort.</p>
      <label>Original video volume <input class="voice-volume" type="range" min="0" max="2" step="0.025" value="1"><output class="voice-volume-out">100%</output></label>
      <div class="edit-actions"><button class="button test-music" type="button" disabled>Preview Reel with music</button><button class="button clear-music" type="button" disabled>Remove music</button><button class="button undo-edit-inline" type="button" disabled>Undo music</button></div>
    </details>
    <details class="studio-disclosure camera-panel"><summary>🎥 Zooms and camera moves</summary>
      <p class="small">Slow zooms keep long talking parts from feeling flat. Let Cutline place them on your key lines, or add your own.</p>
      <div class="edit-actions"><button class="button primary auto-angles" type="button">Add zooms for me</button><button class="button new-angle-playhead" type="button">Add a zoom where the video is paused</button><button class="button clear-angles" type="button">Remove all zooms</button><button class="button undo-edit-inline" type="button" disabled>Undo</button></div>
      <p class="small camera-plan-summary" role="status"></p>
      <div class="camera-timeline-wrap">
        <div class="camera-timeline-head"><strong class="small">Your zooms</strong><span class="small muted camera-timeline-meta">Tap the bar to jump, tap a zoom to change it</span></div>
        <div class="camera-timeline-bar" role="slider" aria-label="Camera spans timeline"><div class="camera-timeline-playhead" aria-hidden="true"></div></div>
      </div>
      <div class="camera-span-editor">
        <div class="camera-span-editor-head"><strong class="small camera-span-editor-title">Add your own zoom</strong><button class="button cam-cancel-edit" type="button" hidden>Start a new zoom</button></div>
        <div class="camera-span-grid">
          <label class="small">Start (s) <div class="camera-inline-field"><input class="cam-start" type="number" min="0" step="0.1" value="0"><button class="button cam-set-start" type="button">Use paused spot</button></div></label>
          <label class="small">Duration (s) <input class="cam-duration" type="number" min="0.4" step="0.1" value="4.0"></label>
          <label class="small">End (s) <div class="camera-inline-field"><input class="cam-end" type="number" min="0.4" step="0.1" value="4.0"><button class="button cam-set-end" type="button">Use paused spot</button></div></label>
        </div>
        <div class="camera-presets"><span class="small muted">How long:</span> <button class="button cam-preset" type="button" data-dur="2.5">Quick (2.5s)</button> <button class="button cam-preset" type="button" data-dur="4.5">Short (4.5s)</button> <button class="button cam-preset" type="button" data-dur="7.5">Medium (7.5s)</button> <button class="button cam-preset" type="button" data-dur="11">Long (11s)</button></div>
        <div class="camera-sliders-grid">
          <label class="small">Zoom <output class="cam-zoom-out">1.12×</output><input class="cam-zoom" type="range" min="1.02" max="1.45" step="0.01" value="1.12"></label>
          <label class="small">Slow push-in <output class="cam-drift-out">+0.015×</output><input class="cam-drift" type="range" min="0" max="0.06" step="0.005" value="0.015"></label>
          <label class="small">Smoothness <output class="cam-ease-out">0.90s</output><input class="cam-ease" type="range" min="0.15" max="2.0" step="0.05" value="0.9"></label>
          <label class="small">Left / right <output class="cam-panx-out">0.00</output><input class="cam-panx" type="range" min="-0.25" max="0.25" step="0.01" value="0"></label>
          <label class="small">Up / down <output class="cam-pany-out">-0.04</output><input class="cam-pany" type="range" min="-0.25" max="0.25" step="0.01" value="-0.035"></label>
          <label class="small">Note <input class="cam-reason" type="text" maxlength="80" placeholder="Optional, e.g. the big reveal"></label>
        </div>
        <div class="edit-actions"><button class="button primary cam-save-span" type="button">Add this zoom</button><button class="button cam-preview-span" type="button">Preview this zoom</button><button class="button cam-center-focus" type="button">Center it</button></div>
      </div>
      <div class="camera-angles-list small muted">No zooms yet. Tap “Add zooms for me” or add your own above.</div>
    </details>
    <details class="studio-disclosure finish"><summary>💬 Captions, logo and post text</summary>
      <p>Cutline writes captions on your device, then listens a second time to double-check every word. Any word it is unsure about is highlighted so you can play it and fix it. Hindi and Hinglish are written in देवनागरी.</p>
      <label class="small">Spoken language <select class="caption-language"><option value="auto">Detect automatically</option><option value="hi">Hindi / Hinglish (captions in देवनागरी)</option><option value="en">English</option></select></label>
      <label class="small">Speech engine <select class="caption-asr-provider">${ASR_PROVIDERS.map(p => `<option value="${p.id}">${p.label}</option>`).join('')}</select></label>
      <label class="small caption-asr-key-wrap" hidden><span class="caption-asr-key-label">API key</span> <input class="caption-asr-key" type="password" autocomplete="off" placeholder="API key"> <button type="button" class="button small caption-asr-key-clear">Clear</button> <span class="small caption-asr-key-saved" role="status"></span> <span class="small muted">Shared with Smart merge and saved only in this browser.</span></label>
      <label class="small caption-second-listen-wrap"><input class="caption-second-listen" type="checkbox"> Double-check every word on-device (optional · ~313 MB model, heavier on CPU/RAM)</label>
      <label class="small"><input class="caption-ai-review" type="checkbox" checked> Let AI fix spelling on highlighted words (only when the fix matches what was said)</label>
      <div class="edit-actions"><button class="button transcribe">Make captions</button><button type="button" class="button stop-captions" hidden>Stop generating</button><button class="button verify-captions" type="button">Check highlighted words again</button><button class="button add-caption">Add a caption where paused</button><button class="button clear-captions" type="button">Clear captions</button><button class="button undo-edit-inline" type="button" disabled>Undo</button></div>
      <p class="small caption-verify-status" role="status"></p>
      <p class="caption-review-summary" role="status"></p>
      <ul class="caption-check-notes small"></ul>
      <div class="caption-list"></div>
      <fieldset class="caption-look caption-adapt"><legend>Adapt for another audience</legend>
        <p class="small">Ask <a href="https://lingo-bridge-271272218381.us-central1.run.app/" target="_blank" rel="noopener noreferrer">Lingo Bridge</a>, another creator’s agentic site, to rewrite your captions in a new language. You approve the exact text first, and nothing changes until you use the result.</p>
        <label>Language <select class="adapt-language">${Object.entries(LANGUAGES).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</select></label>
        <label>Tone <select class="adapt-register">${Object.entries(REGISTERS).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</select></label>
        <button type="button" class="button adapt-captions">Ask Lingo Bridge</button>
        <p class="small adapt-status" role="status"></p>
        <div class="adapt-result" hidden><ol class="adapt-lines"></ol><div class="edit-actions"><button type="button" class="button primary adapt-use">Use these captions</button><button type="button" class="button adapt-discard">Discard</button></div></div>
      </fieldset>
      <fieldset class="caption-look"><legend>Caption look</legend>
        <label>Style <select class="caption-style"></select></label>
        <label>Describe a look <input class="caption-style-prompt" type="text" maxlength="200" placeholder="e.g. big yellow highlight, all caps, one word at a time"></label>
        <button type="button" class="button apply-caption-style">Apply look</button>
        <p class="small caption-style-note" role="status"></p>
        <label>Caption color <input class="caption-color" type="color" value="#ffffff"></label>
        <label>Highlight color <input class="caption-highlight" type="color" value="#ffe14d"></label>
        <div class="caption-place"><strong>Position</strong>
          <p class="small muted">Drag the captions on the video to move them. The export puts them in the same spot.</p>
          <div class="edit-actions"><button type="button" class="button move-captions" aria-pressed="false">Move captions on the video</button><button type="button" class="button reset-caption-place" disabled>Reset position</button></div>
          <p class="small caption-place-note" role="status"></p>
        </div>
        <button type="button" class="button download-ass">Download subtitle file (.ass)</button>
      </fieldset>
      <label><input class="burn" type="checkbox" checked> Show captions on the downloaded video</label>
      <label>Brand logo <input class="brand-logo" type="file" accept="image/png,image/jpeg,image/webp"></label><button class="button clear-brand">Remove logo</button><button class="button save-brand">Remember this style</button>
      <label>Text for your post <textarea class="post-copy" rows="3"></textarea></label>
      <button type="button" class="button export-motion">Export After Effects motion script</button><p class="small">Run the JSX in After Effects with your edited Reel. Choose an optional AI image or clip for the opening, then adjust the animated caption layers.</p>
      <button class="button save-draft">Save my edit on this device</button>
      <button class="button restore-draft">Bring back my saved edit</button>
      <p class="small">To bring it back later, open the same video again.</p>
      <button class="button primary pack">Download video + captions + post text</button><p><a href="review.html" target="_blank" rel="noopener">Review an exported MP4 with someone</a></p>
    </details>
      <details class="studio-disclosure brand-check" hidden><summary>🤝 Check it with the brand</summary><div class="brand-check-body"></div></details>
      <div class="edit-versions"></div>
      <details class="studio-disclosure"><summary>Sound and motion graphs (for detail lovers)</summary><p class="small">How loud your video is, how much the picture changes and how often the shot changes, second by second. Tap a graph to jump there. The shaded part is the first 3 seconds.</p>
      <div class="telemetry-strip"></div>
      <label>Jump to <input class="scrub" type="range" min="0" step=".05" value="0"><output class="position">0.00s</output></label>
      <h3>Loudness</h3><canvas class="audio-chart" width="1000" height="140" aria-label="Loudness over time"></canvas>
      <h3>How much the picture changes</h3><canvas class="motion-chart" width="1000" height="140" aria-label="Picture change over time"></canvas>
      <h3>How often the shot changes</h3><canvas class="cadence-chart" width="1000" height="110" aria-label="Shot changes over time"></canvas>
      <p class="measurement-note"></p></details>
    </section>
    <section class="review-step review-finish" aria-labelledby="review-step-finish">
      <div class="review-step-head"><span class="review-step-num" aria-hidden="true">5</span><div><h3 id="review-step-finish">Download your video</h3><p class="small">Play it once more, then save it as an MP4.</p></div></div>
      <div class="edit-actions"><button class="button primary encode">Download edited video</button><button class="button preview">Play with cuts</button>
      <button class="button stop">Stop</button><button class="button cancel" disabled>Cancel download</button><button class="button reset-all-edits" type="button">Start over</button></div>
      <p class="editor-status" role="status">Load a video to begin.</p>
    </section>`;
  document.querySelector('#metrics').after(root);
  const $ = selector => root.querySelector(selector);
  let brandCheck = null;
  let cuts = [], previewing = false, previewFrame = null, previewRequest = 0, ffmpeg = null, exporting = false, generation = 0, hoverAt = null;
  const message = text => $('.editor-status').textContent = text;
  const real = () => Boolean(state.file && state.frames && !state.sample && !state.analyzing);
  const untouchedSample = cue => Boolean(cue.sampleText) && cue.sampleText === cue.text && !cue.reviewed;
  let cues = [], draftFile = null, cameraAngles = [], sampleProduct = null;
  const history = createEditHistory(40);
  let editRevision = 0;
  let previousSpeed = '1';
  const previewVolume=createPreviewVolume();
  for(const target of [root,video])for(const event of ['pointerdown','keydown'])target.addEventListener(event,()=>previewVolume.resume());
  const draftKey = () => 'cutline-edit-v1:' + JSON.stringify([state.file.name,state.file.size,state.file.lastModified]);
  let stopCaptionWorker = null;
  let transcribing=false, logo=null;
  let captionStyle = sanitizeStyle({}, CAPTION_PRESETS.karaoke), heardOnly = [];
  let moving = false, placeDrag = null, captionBox = null, measureCanvas = null;
  const FLAGGED_CHECKS = new Set(['close','disputed','unheard']);
  let musicLabel = '';
  let musicOffset = 0, musicDuration = 0, musicBars = [];
  function getProtectedRanges() {
    const protectAll = $('.protect-captions')?.checked !== false;
    const phrases = ($('.keep-phrases')?.value || '')
      .split(',')
      .map(s => s.trim().toLowerCase())
      .filter(Boolean);
    const out = [];
    for (const cue of cues) {
      if (!Number.isFinite(cue?.start) || !Number.isFinite(cue?.end) || cue.end <= cue.start) continue;
      const text = (cue.text || '').trim();
      const matchedPhrase = phrases.some(p => text.toLowerCase().includes(p));
      if (protectAll || matchedPhrase) {
        out.push({start: cue.start, end: cue.end, text: text || 'Spoken caption'});
      }
    }
    // Story moments from the Story structure step (your reveal, your outcome).
    for (const range of state.story?.protected || []) out.push({...range});
    return out;
  }
  function updateHistoryButtons() {
    const canUndo = history.canUndo();
    const canRedo = history.canRedo();
    const label = history.lastLabel();
    for (const btn of root.querySelectorAll('.undo-edit-inline')) {
      btn.disabled = !canUndo;
      btn.title = canUndo ? `Undo: ${label}` : 'Nothing to undo';
    }
    for (const btn of root.querySelectorAll('.redo-edit-inline')) {
      btn.disabled = !canRedo;
    }
    document.dispatchEvent(new CustomEvent('cutline-history-updated', {detail: {canUndo, lastLabel: label}}));
  }
  function captureSnapshot() {
    return {
      cuts,
      speed: $('.speed')?.value || '1',
      cameraAngles,
      cues,
      captionColor: $('.caption-color')?.value || '#ffffff',
      captionStyle,
      burn: $('.burn')?.checked !== false,
      postCopy: $('.post-copy')?.value || '',
      voiceVolume: $('.voice-volume')?.value ?? '1',
      musicVolume: $('.music-volume')?.value ?? '0.35',
      musicFile,
      musicLabel,
      musicCredit,
      musicOffset,
      protectCaptions: $('.protect-captions')?.checked !== false,
      keepPhrases: $('.keep-phrases')?.value || '',
    };
  }
  function recordHistory(label) {
    editRevision++;
    history.push(captureSnapshot(), label);
    updateHistoryButtons();
  }
  function applyHistorySnapshot(snap, {autoPlayMusic = true} = {}) {
    if (!snap) return;
    stop();
    if ($('.protect-captions')) $('.protect-captions').checked = snap.protectCaptions !== false;
    if ($('.keep-phrases')) $('.keep-phrases').value = snap.keepPhrases || '';
    cuts = snap.cuts.map(c => ({...c}));
    if ($('.speed')) { $('.speed').value = snap.speed; previousSpeed = snap.speed; video.playbackRate = playbackSpeed(); }
    cameraAngles = snap.cameraAngles.map(a => ({...a}));
    renderCameraAngles();
    applyCameraPreview();
    cues = snap.cues.map(c => ({...c, words: c.words?.map(w => ({...w}))}));
    captionStyle = sanitizeStyle({...(snap.captionStyle || captionStyle), color: snap.captionColor || captionStyle.color}, CAPTION_PRESETS.clean);
    if ($('.caption-color')) $('.caption-color').value = captionStyle.color;
    if ($('.caption-highlight')) $('.caption-highlight').value = captionStyle.highlight;
    if ($('.burn')) $('.burn').checked = snap.burn;
    if ($('.post-copy')) $('.post-copy').value = snap.postCopy;
    if ($('.voice-volume')) { $('.voice-volume').value = snap.voiceVolume; if ($('.voice-volume-out')) $('.voice-volume-out').textContent = volumePercent(snap.voiceVolume); }
    if ($('.music-volume')) { $('.music-volume').value = snap.musicVolume; if ($('.music-volume-out')) $('.music-volume-out').textContent = volumePercent(snap.musicVolume); }
    if (snap.musicFile) {
      musicOffset = Number.isFinite(snap.musicOffset) ? snap.musicOffset : 0;
      setMusicFile(snap.musicFile, snap.musicLabel, snap.musicCredit, true, musicOffset, {autoPlay: autoPlayMusic});
    } else {
      dropMusic();
    }
    renderCaptions();
    previewOverlay();
    render();
    updateHistoryButtons();
  }
  function performUndo() {
    const entry = history.undo(captureSnapshot());
    if (!entry) return false;
    editRevision++;
    applyHistorySnapshot(entry.snapshot);
    message(`Undid: ${entry.label}`);
    return true;
  }
  function performRedo() {
    const entry = history.redo(captureSnapshot());
    if (!entry) return false;
    editRevision++;
    applyHistorySnapshot(entry.snapshot);
    message(`Redid: ${entry.label}`);
    return true;
  }
  for (const btn of root.querySelectorAll('.undo-edit-inline')) btn.addEventListener('click', performUndo);
  for (const btn of root.querySelectorAll('.redo-edit-inline')) btn.addEventListener('click', performRedo);
  $('.protect-captions')?.addEventListener('change', () => render());
  $('.keep-phrases')?.addEventListener('input', () => render());
  $('.reset-all-edits')?.addEventListener('click', () => {
    recordHistory('Reset all edits');
    applyHistorySnapshot({
      cuts: cuts.map(c => ({...c, enabled: false})),
      speed: '1',
      cameraAngles: [],
      cues: [],
      captionColor: '#ffffff',
      burn: true,
      postCopy: '',
      voiceVolume: '1',
      musicVolume: '0.35',
      musicFile: null,
      musicLabel: '',
      musicCredit: '',
    });
    message('All cuts, camera angles, music, and captions reset. Click Undo to restore.');
  });
  const overlay=document.createElement('canvas');
  overlay.className='caption-preview';overlay.setAttribute('aria-hidden','true');
  video.parentElement.append(overlay);
  // The frame the export produces (always 9:16). Captions and the logo are laid out on it,
  // so a landscape source is not drawn wider than the picture that is left after the crop.
  const reelFrame = () => vertical916Target({width: video.videoWidth, height: video.videoHeight}) || {width: 1080, height: 1920};
  let cameraFrame = null;
  let editingAngleIndex = -1;
  let previewEndStop = null;
  function applyCameraPreview(smoothPlay = false, overrideAngle = null){
    const t=video.currentTime||0;
    const anglesToSample = overrideAngle ? [overrideAngle] : cameraAngles;
    const {zoom, panX, panY} = sampleCameraTransformAt(overrideAngle ? (overrideAngle.start + overrideAngle.end) / 2 : t, anglesToSample);
    video.style.transition = smoothPlay ? 'none' : '';
    const framing = previewFraming({zoom, panX, panY});
    video.style.transformOrigin='center center';
    video.style.objectPosition=framing.objectPosition;
    video.style.transform=framing.transform;
    const playhead = $('.camera-timeline-playhead');
    const dur = Number.isFinite(state.duration) && state.duration > 0 ? state.duration : (video.duration || 18);
    if (playhead && dur > 0) {
      playhead.style.left = `${Math.max(0, Math.min(100, (t / dur) * 100)).toFixed(2)}%`;
    }
  }
  function stepCameraGlide() {
    if (previewEndStop !== null && (video.currentTime || 0) >= previewEndStop) {
      previewEndStop = null;
      video.pause();
    }
    if (video.paused || video.ended || !cameraAngles.length) {
      cameraFrame = null;
      applyCameraPreview(false);
      return;
    }
    applyCameraPreview(true);
    cameraFrame = requestAnimationFrame(stepCameraGlide);
  }
  video.addEventListener('play', () => {
    if (cameraAngles.length && cameraFrame === null) stepCameraGlide();
  });
  video.addEventListener('pause', () => {
    previewEndStop = null;
    if (cameraFrame !== null) { cancelAnimationFrame(cameraFrame); cameraFrame = null; }
    applyCameraPreview(false);
  });
  video.addEventListener('timeupdate', () => {
    const playhead = $('.camera-timeline-playhead');
    const dur = Number.isFinite(state.duration) && state.duration > 0 ? state.duration : (video.duration || 18);
    if (playhead && dur > 0) {
      playhead.style.left = `${Math.max(0, Math.min(100, ((video.currentTime || 0) / dur) * 100)).toFixed(2)}%`;
    }
  });
  function cameraClipDuration() {
    return Number.isFinite(state.duration) && state.duration > 0 ? state.duration : (Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 18);
  }
  function updateCameraFormOutputs() {
    const zoom = Number($('.cam-zoom')?.value || 1.12);
    const drift = Number($('.cam-drift')?.value || 0);
    const ease = Number($('.cam-ease')?.value || 0.9);
    const panX = Number($('.cam-panx')?.value || 0);
    const panY = Number($('.cam-pany')?.value || -0.035);
    if ($('.cam-zoom-out')) $('.cam-zoom-out').textContent = `${zoom.toFixed(2)}×`;
    if ($('.cam-drift-out')) $('.cam-drift-out').textContent = `+${drift.toFixed(3).replace(/0$/, '')}×`;
    if ($('.cam-ease-out')) $('.cam-ease-out').textContent = `${ease.toFixed(2)}s`;
    if ($('.cam-panx-out')) $('.cam-panx-out').textContent = panX.toFixed(2);
    if ($('.cam-pany-out')) $('.cam-pany-out').textContent = panY.toFixed(2);
  }
  function readCameraFormValues() {
    const start = Number($('.cam-start')?.value);
    const end = Number($('.cam-end')?.value);
    return {
      start: Number.isFinite(start) ? start : 0,
      end: Number.isFinite(end) ? end : 4,
      zoom: Number($('.cam-zoom')?.value || 1.12),
      driftZoom: Number($('.cam-drift')?.value || 0.015),
      easeSeconds: Number($('.cam-ease')?.value || 0.9),
      panX: Number($('.cam-panx')?.value || 0),
      panY: Number($('.cam-pany')?.value ?? -0.035),
      reason: ($('.cam-reason')?.value || '').trim(),
    };
  }
  function loadCameraForm(angle = null, index = -1) {
    editingAngleIndex = index;
    const dur = cameraClipDuration();
    const fallbackStart = Number(Math.max(0, Math.min(dur - 0.8, video.currentTime || 0)).toFixed(2));
    const data = angle || {
      start: fallbackStart,
      end: Number(Math.min(dur, fallbackStart + 4.0).toFixed(2)),
      zoom: 1.12,
      driftZoom: 0.015,
      easeSeconds: 0.9,
      panX: 0,
      panY: -0.035,
      reason: '',
    };
    if ($('.cam-start')) $('.cam-start').value = Number(data.start).toFixed(2);
    if ($('.cam-end')) $('.cam-end').value = Number(data.end).toFixed(2);
    if ($('.cam-duration')) $('.cam-duration').value = Number(Math.max(0.4, data.end - data.start)).toFixed(2);
    if ($('.cam-zoom')) $('.cam-zoom').value = String(data.zoom || 1.12);
    if ($('.cam-drift')) $('.cam-drift').value = String(data.driftZoom ?? 0.015);
    if ($('.cam-ease')) $('.cam-ease').value = String(data.easeSeconds || 0.9);
    if ($('.cam-panx')) $('.cam-panx').value = String(data.panX ?? 0);
    if ($('.cam-pany')) $('.cam-pany').value = String(data.panY ?? -0.035);
    if ($('.cam-reason')) $('.cam-reason').value = data.reason || '';
    if ($('.camera-span-editor-title')) {
      $('.camera-span-editor-title').textContent = index >= 0
        ? `Changing zoom ${index + 1} (${Number(data.start).toFixed(1)}s–${Number(data.end).toFixed(1)}s)`
        : 'Add your own zoom';
    }
    if ($('.cam-save-span')) $('.cam-save-span').textContent = index >= 0 ? 'Save changes' : 'Add this zoom';
    if ($('.cam-cancel-edit')) $('.cam-cancel-edit').hidden = index < 0;
    updateCameraFormOutputs();
  }
  function previewCameraSpan(angle) {
    if (!angle) return;
    const entry = Math.max(0, angle.start - 0.25);
    try { video.currentTime = entry; } catch {}
    previewEndStop = angle.end;
    applyCameraPreview(false);
    video.play?.()?.catch?.(() => {});
  }
  function renderCameraAngles(){
    const host=$('.camera-angles-list');
    const bar=$('.camera-timeline-bar');
    const dur=cameraClipDuration();
    if (bar) {
      bar.querySelectorAll('.camera-timeline-block').forEach(el => el.remove());
      cameraAngles.forEach((a, idx) => {
        const block = document.createElement('button');
        block.type = 'button';
        block.className = 'camera-timeline-block' + (idx === editingAngleIndex ? ' is-selected' : '');
        block.style.left = `${Math.max(0, Math.min(100, (a.start / dur) * 100)).toFixed(2)}%`;
        block.style.width = `${Math.max(1.5, Math.min(100, ((a.end - a.start) / dur) * 100)).toFixed(2)}%`;
        block.title = `${a.label} (${a.start.toFixed(1)}s–${a.end.toFixed(1)}s)`;
        block.textContent = `${a.start.toFixed(1)}–${a.end.toFixed(1)}s`;
        block.onclick = e => {
          e.stopPropagation();
          loadCameraForm(a, idx);
          try { video.currentTime = (a.start + a.end) / 2; } catch {}
          applyCameraPreview(false);
          renderCameraAngles();
        };
        bar.append(block);
      });
    }
    if(!host)return;
    host.replaceChildren();
    if(!cameraAngles.length){
      host.textContent='No zooms yet. Tap “Add zooms for me” or add your own above.';
      return;
    }
    cameraAngles.forEach((a, idx) => {
      const card = document.createElement('div');
      card.className = 'camera-span-card' + (idx === editingAngleIndex ? ' is-selected' : '');
      const info = document.createElement('div');
      info.className = 'camera-span-info';
      const title = document.createElement('strong');
      title.textContent = `${a.label} (${a.start.toFixed(1)}s–${a.end.toFixed(1)}s)`;
      const specs = document.createElement('span');
      specs.className = 'small muted';
      const spanLen = Math.max(0.1, a.end - a.start).toFixed(1);
      specs.textContent = `${spanLen}s span · ${Number(a.zoom).toFixed(2)}× zoom · +${Number(a.driftZoom || 0).toFixed(3).replace(/0$/, '')}× drift · ${Number(a.easeSeconds || 0.85).toFixed(2)}s ease`;
      info.append(title, specs);

      const actions = document.createElement('div');
      actions.className = 'camera-span-actions';
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button'; prevBtn.className = 'button'; prevBtn.textContent = 'Preview';
      prevBtn.onclick = () => previewCameraSpan(a);
      const editBtn = document.createElement('button');
      editBtn.type = 'button'; editBtn.className = 'button'; editBtn.textContent = 'Edit';
      editBtn.onclick = () => {
        loadCameraForm(a, idx);
        try { video.currentTime = (a.start + a.end) / 2; } catch {}
        applyCameraPreview(false);
        renderCameraAngles();
      };
      const delBtn = document.createElement('button');
      delBtn.type = 'button'; delBtn.className = 'button'; delBtn.textContent = 'Delete';
      delBtn.onclick = () => {
        recordHistory('Delete camera span');
        cameraAngles = cameraAngles.filter((_, j) => j !== idx);
        if (editingAngleIndex === idx) loadCameraForm(null, -1);
        else if (editingAngleIndex > idx) editingAngleIndex--;
        applyCameraPreview(false);
        renderCameraAngles();
        message(`Removed camera span (${a.start.toFixed(1)}s–${a.end.toFixed(1)}s).`);
      };
      actions.append(prevBtn, editBtn, delBtn);
      card.append(info, actions);
      host.append(card);
    });
  }
  updateCameraFormOutputs();
  $('.camera-timeline-bar')?.addEventListener('click', e => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const target = Number((ratio * cameraClipDuration()).toFixed(2));
    try { video.currentTime = target; } catch {}
    applyCameraPreview(false);
  });
  $('.cam-start')?.addEventListener('input', () => {
    const start = Number($('.cam-start').value);
    const durVal = Math.max(0.4, Number($('.cam-duration')?.value) || 4);
    if (Number.isFinite(start) && $('.cam-end')) {
      $('.cam-end').value = Number(Math.min(cameraClipDuration(), Math.max(start + 0.4, start + durVal))).toFixed(2);
    }
  });
  $('.cam-duration')?.addEventListener('input', () => {
    const start = Math.max(0, Number($('.cam-start')?.value) || 0);
    const durVal = Math.max(0.4, Number($('.cam-duration').value) || 0.4);
    if ($('.cam-end')) {
      $('.cam-end').value = Number(Math.min(cameraClipDuration(), start + durVal)).toFixed(2);
    }
  });
  $('.cam-end')?.addEventListener('input', () => {
    const start = Math.max(0, Number($('.cam-start')?.value) || 0);
    const end = Number($('.cam-end').value);
    if (Number.isFinite(end) && $('.cam-duration')) {
      $('.cam-duration').value = Number(Math.max(0.4, end - start)).toFixed(2);
    }
  });
  root.querySelectorAll('.cam-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      const spanLen = Number(btn.dataset.dur || 4);
      const start = Math.max(0, Math.min(cameraClipDuration() - 0.4, Number($('.cam-start')?.value) || 0));
      const end = Number(Math.min(cameraClipDuration(), start + spanLen).toFixed(2));
      if ($('.cam-duration')) $('.cam-duration').value = Number(Math.max(0.4, end - start)).toFixed(2);
      if ($('.cam-end')) $('.cam-end').value = end.toFixed(2);
      if (end - start >= 6 && $('.cam-ease')) $('.cam-ease').value = '1.15';
      updateCameraFormOutputs();
    });
  });
  $('.cam-set-start')?.addEventListener('click', () => {
    const dur = cameraClipDuration();
    const cur = Number(Math.max(0, Math.min(dur - 0.4, video.currentTime || 0)).toFixed(2));
    const spanLen = Math.max(0.4, Number($('.cam-duration')?.value) || 4);
    if ($('.cam-start')) $('.cam-start').value = cur.toFixed(2);
    if ($('.cam-end')) $('.cam-end').value = Number(Math.min(dur, cur + spanLen)).toFixed(2);
    if ($('.cam-duration')) $('.cam-duration').value = Number(Math.max(0.4, Number($('.cam-end').value) - cur)).toFixed(2);
  });
  $('.cam-set-end')?.addEventListener('click', () => {
    const dur = cameraClipDuration();
    const cur = Number(Math.max(0.4, Math.min(dur, video.currentTime || 4)).toFixed(2));
    const start = Math.min(cur - 0.4, Math.max(0, Number($('.cam-start')?.value) || 0));
    if ($('.cam-start')) $('.cam-start').value = start.toFixed(2);
    if ($('.cam-end')) $('.cam-end').value = cur.toFixed(2);
    if ($('.cam-duration')) $('.cam-duration').value = Number(Math.max(0.4, cur - start)).toFixed(2);
  });
  ['.cam-zoom', '.cam-drift', '.cam-ease', '.cam-panx', '.cam-pany'].forEach(sel => {
    $(sel)?.addEventListener('input', () => {
      updateCameraFormOutputs();
      const draftAngle = readCameraFormValues();
      applyCameraPreview(false, draftAngle);
    });
  });
  $('.cam-center-focus')?.addEventListener('click', () => {
    if ($('.cam-panx')) $('.cam-panx').value = '0';
    if ($('.cam-pany')) $('.cam-pany').value = '-0.035';
    updateCameraFormOutputs();
    applyCameraPreview(false, readCameraFormValues());
  });
  $('.cam-cancel-edit')?.addEventListener('click', () => {
    loadCameraForm(null, -1);
    renderCameraAngles();
    applyCameraPreview(false);
  });
  $('.new-angle-playhead')?.addEventListener('click', () => {
    if ($('.camera-panel')) $('.camera-panel').open = true;
    loadCameraForm(null, -1);
    renderCameraAngles();
    applyCameraPreview(false, readCameraFormValues());
    $('.cam-start')?.focus();
  });
  $('.cam-save-span')?.addEventListener('click', () => {
    try {
      const dur = cameraClipDuration();
      const draft = readCameraFormValues();
      recordHistory(editingAngleIndex >= 0 ? 'Update camera span' : 'Add custom camera span');
      cameraAngles = upsertCameraAngle(cameraAngles, draft, {duration: dur, replaceIndex: editingAngleIndex});
      const savedIdx = cameraAngles.findIndex(a => Math.abs(a.start - Math.max(0, draft.start)) < 0.05);
      loadCameraForm(null, -1);
      renderCameraAngles();
      if (savedIdx >= 0) {
        const s = cameraAngles[savedIdx];
        try { video.currentTime = (s.start + s.end) / 2; } catch {}
        message(`Saved camera span ${s.start.toFixed(1)}s–${s.end.toFixed(1)}s (${s.zoom.toFixed(2)}×).`);
      } else {
        message('Saved custom camera span.');
      }
      applyCameraPreview(false);
    } catch (error) {
      message(error?.message || 'Enter valid start and end times inside this Reel.');
    }
  });
  $('.cam-preview-span')?.addEventListener('click', () => {
    const draft = readCameraFormValues();
    previewCameraSpan(draft);
  });
  async function resolveAiTransport() {
    return {complete:savedAiCompletion(),auth:null};
  }
  $('.auto-angles')?.addEventListener('click', async () => {
    const btn = $('.auto-angles');
    if(!real()||exporting)return;
    const source = state.file;
    let revision=editRevision;
    btn.disabled = true;
    const prevText = btn.textContent;
    btn.textContent = cues.length ? 'Analyzing speech emotion…' : 'Planning camera glides…';
    try {
      revision=editRevision;
      const keepPhrases = ($('.keep-phrases')?.value || '').split(',').map(s => s.trim()).filter(Boolean);
      const dur = Number.isFinite(state.duration) && state.duration > 0 ? state.duration : 18;
      const longestStatic = summarizeTelemetry(state)?.longestStaticSeconds ?? 3.5;
      const transport = await resolveAiTransport();
      const planned = await recommendCameraAnglesWithLlm({
        duration: dur,
        cues,
        segments: retainedSegments(state.duration || dur, cuts),
        peaks: state.audio?.peaks || [],
        keepPhrases,
        longestStatic,
        niche: document.getElementById('niche')?.value || '',
        goal: document.getElementById('goal')?.value || '',
        ...transport,
        signal: AbortSignal.timeout(55000),
      });
      if (state.file !== source || revision!==editRevision || exporting) return;
      if(!planned.source.startsWith('llm'))throw Error('AI could not produce a sentence-aware plan. Your camera spans are unchanged. Review captions and try again.');
      recordHistory('Plan smart camera angles');
      cameraAngles = planned.angles;
      loadCameraForm(null, -1);
      renderCameraAngles();
      if ($('.camera-plan-summary')) $('.camera-plan-summary').textContent = planned.summary || '';
      applyCameraPreview(false);
      message(planned.summary);
    } catch (error) {
      message(error?.message || 'Could not plan camera angles.');
    } finally {
      btn.disabled = false;
      btn.textContent = prevText;
    }
  });
  $('.clear-angles').onclick=()=>{if(!cameraAngles.length)return;recordHistory('Reset camera angles');cameraAngles=[];loadCameraForm(null,-1);if($('.camera-plan-summary'))$('.camera-plan-summary').textContent='';applyCameraPreview(false);renderCameraAngles();message('Camera angles reset to 1× framing.');};
  const styleSelect = $('.caption-style');
  const LOOKS = {...CAPTION_PRESETS, ...Object.fromEntries(Object.entries(FANCY_LOOKS).map(([id, look]) => ['fancy-' + id, look]))};
  for (const [group, entries] of [['Clean looks', Object.entries(CAPTION_PRESETS)], ['Animated looks (fancier)', Object.entries(FANCY_LOOKS).map(([id, look]) => ['fancy-' + id, look])], ['Yours', [['custom', {label: 'Custom (described)'}]]]]) {
    const optgroup = document.createElement('optgroup'); optgroup.label = group;
    for (const [id, look] of entries) { const option = document.createElement('option'); option.value = id; option.textContent = look.label; optgroup.append(option); }
    styleSelect.append(optgroup);
  }
  styleSelect.value = 'karaoke';
  function setCaptionStyle(style, id = 'custom') {
    captionStyle = sanitizeStyle(style, CAPTION_PRESETS.clean);
    styleSelect.value = id in LOOKS ? id : 'custom';
    $('.caption-color').value = captionStyle.color;
    $('.caption-highlight').value = captionStyle.highlight;
    previewOverlay();
  }
  styleSelect.onchange = () => {
    if (styleSelect.value === 'custom') return;
    recordHistory('Caption look');
    const look = LOOKS[styleSelect.value];
    // A position the creator dragged to stays when they try another look.
    setCaptionStyle(captionStyle.place ? {...look, place: captionStyle.place} : look, styleSelect.value);
    $('.caption-style-note').textContent = isFancy(look)
      ? `${look.label} applied. Animated looks are drawn by libass (JASSUB in the preview, FFmpeg in the export).`
      : `${look.label} applied.`;
  };
  $('.caption-color').addEventListener('input', () => { captionStyle = {...captionStyle, color: $('.caption-color').value}; });
  $('.caption-highlight').addEventListener('input', () => { captionStyle = {...captionStyle, highlight: $('.caption-highlight').value}; });
  $('.apply-caption-style').onclick = async () => {
    const prompt = $('.caption-style-prompt').value.trim();
    const note = $('.caption-style-note');
    if (!prompt) { note.textContent = 'Describe the look first, for example “big yellow highlight, all caps, one word at a time”.'; return; }
    const button = $('.apply-caption-style');
    button.disabled = true; note.textContent = 'Reading your description…';
    try {
      const {style, understood, source} = await styleFromPromptWithAI(prompt, {base: captionStyle});
      if (source !== 'ai' && !understood.length) {
        note.textContent = 'Could not read a look from that. Try words like “yellow highlight”, “one word at a time”, “box”, “serif”, “all caps” or “top”.';
        return;
      }
      recordHistory('Describe caption look');
      setCaptionStyle({...style, label: 'Custom'}, 'custom');
      note.textContent = source === 'ai'
        ? 'Applied a look from your description. Adjust the colours below if needed.'
        : `Applied: ${understood.join(', ')}.`;
    } finally { button.disabled = false; }
  };
  // Animated looks: JASSUB draws the .ass track over the video; it loads on first use.
  let fancyPreview = null, fancyTimer = null, fancyFailed = false;
  function syncFancyPreview() {
    clearTimeout(fancyTimer);
    fancyTimer = setTimeout(async () => {
      const wanted = $('.burn').checked && isFancy(captionStyle) && cues.length && video.videoWidth && !fancyFailed;
      try {
        if (!wanted) { const old = fancyPreview; fancyPreview = null; await (await old)?.destroy(); return; }
        fancyPreview ??= createFancyPreview(video, {baseUrl: import.meta.url});
        await (await fancyPreview).update(cues, captionStyle);
      } catch {
        fancyFailed = true; fancyPreview = null;
        $('.caption-style-note').textContent = 'This browser could not start the animated caption preview. The export still draws the animation.';
      }
    }, 200);
  }
  function drawCaptionOverlay(){
    const burn = $('.burn').checked, fancy = isFancy(captionStyle);
    const placing = burn && (moving || placeDrag) && video.videoWidth;
    let shown = burn && (!fancy || placeDrag) ? captionAt(cues, video.currentTime, captionStyle) : null;
    if (!shown && placing) shown = sampleCaption();
    captionBox = null;
    overlay.hidden=(!shown&&!logo&&!placing)||!video.videoWidth;
    if(overlay.hidden)return;
    ({width:overlay.width,height:overlay.height}=reelFrame());
    const ctx=overlay.getContext('2d');
    if(shown)captionBox=drawCaption(ctx,shown,placeDrawStyle(),overlay.width,overlay.height);
    if(placing){
      captionBox ??= measureCaption(sampleCaption());
      drawPlaceGuide(ctx, captionBox);
    }
    if(logo)ctx.drawImage(logo,overlay.width*.05,overlay.height*.05,overlay.width*.15,overlay.width*.15*logo.height/logo.width);
  }
  function previewOverlay(){
    applyCameraPreview();
    drawCaptionOverlay();
    syncFancyPreview();
    syncPlaceControls();
  }

  // Drag and drop caption position. The position is the centre of the caption
  // block as a fraction of the frame (captionStyle.place), so the canvas preview,
  // the JASSUB preview and both export paths put the captions in the same spot.
  const wrap = video.parentElement;
  const moveButton = $('.move-captions'), resetPlace = $('.reset-caption-place'), placeNote = $('.caption-place-note');
  // Animated looks are drawn by libass at a larger size; the canvas ghost shown
  // while dragging is scaled to match so the box is about the same size.
  let ghostFonts = null;
  function placeDrawStyle(){
    if (!isFancy(captionStyle)) return captionStyle;
    // Load the same bundled fonts libass uses, so the ghost wraps like the real thing.
    ghostFonts ??= Promise.all(['display', 'rounded'].map(async key => {
      const font = FANCY_FONTS[key];
      const face = new FontFace(font.family, `url(${new URL(font.file, import.meta.url).href})`);
      document.fonts.add(await face.load());
    })).then(() => drawCaptionOverlay()).catch(() => {});
    const {width: w, height: h} = reelFrame();
    const font = FANCY_FONTS[captionStyle.font] || FANCY_FONTS.display;
    return {...captionStyle, fontFamily: `"${font.family}", Impact, sans-serif`, scaleDraw: font.em * Math.min(w * .085, h * .08) / Math.min(w * .055, h * .07)};
  }
  function sampleCaption(){
    const near = cues.find(c => c.end > (video.currentTime || 0)) || cues[0];
    if (near) { const state = captionAt([near], (near.start + near.end) / 2, captionStyle); if (state) return state; }
    return {words: ['Your', 'captions', 'here'].map(text => ({text})), active: -1};
  }
  function measureCaption(state){
    measureCanvas ??= document.createElement('canvas');
    ({width: measureCanvas.width, height: measureCanvas.height} = reelFrame());
    return drawCaption(measureCanvas.getContext('2d'), state, placeDrawStyle(), measureCanvas.width, measureCanvas.height);
  }
  function drawPlaceGuide(ctx, box){
    if (!box) return;
    const pad = box.size * .35, line = Math.max(2, overlay.width / 270);
    ctx.save();
    ctx.lineWidth = line; ctx.setLineDash([line * 4, line * 3]);
    ctx.strokeStyle = '#d5ff70'; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = line * 2;
    ctx.strokeRect(box.x - pad, box.y - pad, box.w + pad * 2, box.h + pad * 2);
    if (placeDrag?.snapped) { ctx.setLineDash([]); ctx.globalAlpha = .7; ctx.beginPath(); ctx.moveTo(overlay.width / 2, 0); ctx.lineTo(overlay.width / 2, overlay.height); ctx.stroke(); }
    ctx.restore();
  }
  // Pointer position as a fraction of the 9:16 frame (the preview crops with object-fit: cover).
  function framePoint(event){
    const rect = wrap.getBoundingClientRect(), {width: vw, height: vh} = reelFrame();
    const scale = Math.max(rect.width / vw, rect.height / vh);
    return {x: (event.clientX - rect.left - (rect.width - vw * scale) / 2) / scale / vw, y: (event.clientY - rect.top - (rect.height - vh * scale) / 2) / scale / vh};
  }
  function boxFractions(){
    const box = captionBox || (video.videoWidth && cues.length && $('.burn').checked ? measureCaption(captionAt(cues, video.currentTime, captionStyle) || sampleCaption()) : null);
    if (!box) return null;
    const {width: w, height: h} = reelFrame(), pad = box.size * .35;
    return {x0: (box.x - pad) / w, x1: (box.x + box.w + pad) / w, y0: (box.y - pad) / h, y1: (box.y + box.h + pad) / h, cx: (box.x + box.w / 2) / w, cy: (box.y + box.h / 2) / h};
  }
  const captionsVisible = () => $('.burn').checked && video.videoWidth && (moving || (cues.length && captionAt(cues, video.currentTime, captionStyle)));
  const inside = (p, b) => b && p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1;
  function setPlace(place){
    captionStyle = {...captionStyle, place: cleanPlace(place)};
    drawCaptionOverlay();
  }
  wrap.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !captionsVisible()) return;
    const p = framePoint(event), b = boxFractions();
    if (!moving && !inside(p, b)) return;
    event.preventDefault(); event.stopPropagation();
    recordHistory('Move captions');
    // Grabbing the captions keeps the grab point under the finger; a tap elsewhere in move mode jumps them there.
    const centre = b ? {x: b.cx, y: b.cy} : p;
    placeDrag = inside(p, b) ? {dx: p.x - centre.x, dy: p.y - centre.y} : {dx: 0, dy: 0};
    wrap.setPointerCapture(event.pointerId);
    wrap.style.cursor = 'grabbing';
    wrap.classList.add('dragging-captions');
    setPlace({x: p.x - placeDrag.dx, y: p.y - placeDrag.dy});
  }, true);
  wrap.addEventListener('pointermove', event => {
    if (!video.videoWidth) return;
    const p = framePoint(event);
    if (!placeDrag) { wrap.style.cursor = moving ? 'move' : captionsVisible() && inside(p, boxFractions()) ? 'grab' : ''; return; }
    let x = p.x - placeDrag.dx;
    placeDrag.snapped = Math.abs(x - .5) < .025;
    if (placeDrag.snapped) x = .5;
    setPlace({x, y: p.y - placeDrag.dy});
  }, true);
  const endPlaceDrag = event => {
    if (!placeDrag) return;
    placeDrag = null;
    wrap.classList.remove('dragging-captions');
    if (wrap.hasPointerCapture?.(event.pointerId)) wrap.releasePointerCapture(event.pointerId);
    wrap.style.cursor = moving ? 'move' : '';
    previewOverlay();
    placeNote.textContent = placeMessage();
  };
  wrap.addEventListener('pointerup', endPlaceDrag, true);
  wrap.addEventListener('pointercancel', endPlaceDrag, true);
  // A tap that started a drag must not also reach the video's click handlers.
  wrap.addEventListener('click', event => { if (moving) { event.preventDefault(); event.stopPropagation(); } }, true);
  function placeMessage(){
    if (!captionStyle.place) return 'Captions use the look’s own position.';
    const b = boxFractions(), inset = (Number(document.querySelector('#inset')?.value) || 12) / 100;
    const outside = b && (b.x0 < inset || b.x1 > 1 - inset || b.y0 < inset || b.y1 > 1 - inset);
    return outside
      ? 'Part of the captions is outside the safe area, where Instagram and TikTok buttons can cover them.'
      : `Captions moved to ${Math.round(captionStyle.place.x * 100)}% across, ${Math.round(captionStyle.place.y * 100)}% down. The export uses this spot.`;
  }
  function setMoving(on){
    moving = on;
    moveButton.setAttribute('aria-pressed', String(on));
    moveButton.textContent = on ? 'Done moving' : 'Move captions on the video';
    wrap.classList.toggle('placing-captions', on);
    overlay.tabIndex = on ? 0 : -1;
    overlay.setAttribute('aria-hidden', String(!on));
    if (on) overlay.setAttribute('aria-label', 'Caption position. Drag, or use the arrow keys to move the captions.'); else overlay.removeAttribute('aria-label');
    wrap.style.cursor = on ? 'move' : '';
    if (on) {
      if (!video.videoWidth) { placeNote.textContent = 'Load a video first.'; return setMoving(false); }
      if (!$('.burn').checked) { $('.burn').checked = true; }
      wrap.scrollIntoView({block: 'center', behavior: 'smooth'});
      overlay.focus({preventScroll: true});
      placeNote.textContent = 'Drag the captions on the video, or tap where they should go. Arrow keys nudge them.';
    } else placeNote.textContent = placeMessage();
    previewOverlay();
  }
  moveButton.onclick = () => setMoving(!moving);
  resetPlace.onclick = () => {
    if (!captionStyle.place) return;
    recordHistory('Reset caption position');
    const {place, ...rest} = captionStyle; captionStyle = rest;
    previewOverlay();
    placeNote.textContent = placeMessage();
  };
  overlay.addEventListener('keydown', event => {
    if (!moving) return;
    if (event.key === 'Escape' || event.key === 'Enter') { event.preventDefault(); return setMoving(false); }
    const step = event.shiftKey ? .05 : .01;
    const delta = {ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step]}[event.key];
    if (!delta) return;
    event.preventDefault();
    const b = boxFractions(), from = captionStyle.place || (b ? {x: b.cx, y: b.cy} : {x: .5, y: .8});
    if (!event.repeat) recordHistory('Move captions');
    setPlace({x: from.x + delta[0], y: from.y + delta[1]});
    syncFancyPreview();
    placeNote.textContent = placeMessage();
  });
  function syncPlaceControls(){ const reset = $('.reset-caption-place'); if (reset) reset.disabled = !captionStyle.place; }
  // Word highlights change faster than timeupdate fires, so redraw every frame while playing.
  let overlayLoop = null;
  const followPlayback = () => {
    drawCaptionOverlay();
    overlayLoop = video.paused || video.ended ? null : requestAnimationFrame(followPlayback);
  };
  video.addEventListener('play', () => { if (overlayLoop === null) overlayLoop = requestAnimationFrame(followPlayback); });
  video.addEventListener('timeupdate',previewOverlay);
  // The camera sliders show their own unsaved framing, so redraw only the captions for them.
  root.addEventListener('input',event=>event.target.closest?.('.cam-zoom, .cam-drift, .cam-ease, .cam-panx, .cam-pany')?drawCaptionOverlay():previewOverlay());
  async function loadLogo(url){const image=new Image();image.src=url;await image.decode();logo=image;previewOverlay();}
  try{const brand=JSON.parse(localStorage.getItem('cutline-brand'));if(brand){if(brand.style)setCaptionStyle(brand.style, brand.styleId);$('.caption-color').value=brand.color;captionStyle={...captionStyle,color:brand.color};if(brand.logo)loadLogo(brand.logo).catch(()=>{});}}catch{}
  $('.brand-logo').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    if(file.size>512000||!['image/png','image/jpeg','image/webp'].includes(file.type))return message('Choose a PNG, JPEG or WebP logo under 500 KB.');
    const reader=new FileReader();reader.onload=()=>loadLogo(reader.result).catch(()=>message('Could not read that logo.'));reader.readAsDataURL(file);
  };
  $('.clear-brand').onclick=()=>{logo=null;$('.brand-logo').value='';previewOverlay();};
  $('.save-brand').onclick=()=>{try{localStorage.setItem('cutline-brand',JSON.stringify({color:$('.caption-color').value,style:captionStyle,styleId:styleSelect.value,logo:logo?.src}));message('Brand style and caption look saved for future clips.');}catch{message('Could not save this style.');}};
  const captionContext = () => ({niche: document.getElementById('niche')?.value || ''});
  // Share spoken language, speech engine and BYOK key with Smart Merge.
  const LANG_KEY = 'cutline.merge.language';
  const ASR_PROVIDER_KEY = 'cutline.merge.asrProvider';
  const asrKeyStorage = provider => `cutline.merge.asrKey.${provider}`;
  const notifyAsrSync = () => { try { window.dispatchEvent(new CustomEvent('cutline-asr-settings-changed')); } catch {} };
  const capLangEl = $('.caption-language');
  const capProvEl = $('.caption-asr-provider');
  const capKeyEl = $('.caption-asr-key');
  const capKeyWrap = $('.caption-asr-key-wrap');
  const capKeyLabel = $('.caption-asr-key-label');
  const capKeySaved = $('.caption-asr-key-saved');
  const capSecondWrap = $('.caption-second-listen-wrap');
  const syncCapBadge = () => { if (capKeySaved) capKeySaved.textContent = capKeyEl?.value?.trim() ? 'Saved ✓' : ''; };
  const loadSavedKey = provider => { try { return localStorage.getItem(asrKeyStorage(provider)) || ''; } catch { return ''; } };
  const saveKey = (provider, value) => {
    if (!provider || provider === 'local') return;
    try {
      const trimmed = String(value || '').trim();
      if (trimmed) localStorage.setItem(asrKeyStorage(provider), trimmed);
      else localStorage.removeItem(asrKeyStorage(provider));
    } catch {}
    syncCapBadge();
    notifyAsrSync();
  };
  const applyStoredCaptionAsr = () => {
    try {
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang && capLangEl && [...capLangEl.options].some(o => o.value === savedLang)) capLangEl.value = savedLang;
      const savedProv = localStorage.getItem(ASR_PROVIDER_KEY);
      if (savedProv && capProvEl && [...capProvEl.options].some(o => o.value === savedProv)) capProvEl.value = savedProv;
    } catch {}
    syncCaptionAsr();
  };
  const syncCaptionAsr = () => {
    if (!capProvEl) return;
    const picked = ASR_PROVIDERS.find(p => p.id === capProvEl.value) || ASR_PROVIDERS[0];
    const isCloud = picked.id !== 'local';
    if (capKeyWrap) capKeyWrap.hidden = !isCloud;
    if (capSecondWrap) capSecondWrap.hidden = isCloud;
    if (isCloud && capKeyEl) {
      if (capKeyLabel) capKeyLabel.textContent = picked.keyLabel;
      capKeyEl.placeholder = picked.placeholder;
      capKeyEl.value = loadSavedKey(picked.id);
    }
    syncCapBadge();
  };
  capLangEl?.addEventListener('change', () => { try { localStorage.setItem(LANG_KEY, capLangEl.value); } catch {} notifyAsrSync(); });
  capProvEl?.addEventListener('change', () => { try { localStorage.setItem(ASR_PROVIDER_KEY, capProvEl.value); } catch {} syncCaptionAsr(); notifyAsrSync(); });
  for (const evt of ['input', 'change']) {
    capKeyEl?.addEventListener(evt, () => saveKey(capProvEl?.value, capKeyEl.value));
  }
  $('.caption-asr-key-clear')?.addEventListener('click', () => { if (capKeyEl) capKeyEl.value = ''; saveKey(capProvEl?.value, ''); });
  window.addEventListener('cutline-asr-settings-changed', () => { if (document.activeElement === capKeyEl) return; applyStoredCaptionAsr(); });
  window.addEventListener('storage', e => { if (e.key === LANG_KEY || e.key === ASR_PROVIDER_KEY || (e.key && e.key.startsWith('cutline.merge.asrKey.'))) applyStoredCaptionAsr(); });
  applyStoredCaptionAsr();
  function cleanWords(words) {
    return words.map(word => ({...word, text: cleanCaptionWord(word.text)})).filter(word => word.text);
  }
  async function runTranscribeAndVerify(skipConfirm = false){
    if(transcribing||!real())return null;
    if(!skipConfirm && cues.length&&!cues.every(untouchedSample)&&!confirm('Replace these captions with generated captions?'))return null;
    const source=state.file, initialRevision=editRevision;
    const controller=new AbortController();
    const changed=()=>source!==state.file || initialRevision!==editRevision;
    const status=text=>{$('.caption-verify-status').textContent=text;message(text);};
    transcribing=true;summary();message('Preparing the audio for captions…');
    try{
      const {samples,duration}=await decodeToMono16k(source);
      if(changed())return null;
      stopCaptionWorker=()=>controller.abort();
      $('.stop-captions').hidden=false;
      const capProvider = $('.caption-asr-provider')?.value || 'local';
      const capKey = ($('.caption-asr-key')?.value || '').trim();
      const useCloud = capProvider === 'groq' || capProvider === 'sarvam';
      if (useCloud && !capKey) {
        status(`Enter your ${capProvider === 'groq' ? 'Groq' : 'Sarvam'} API key, or switch Speech engine back to On-device.`);
        return null;
      }
      const stages={'loading-model':'Loading Whisper on your device…','detecting-language':'Listening for the spoken language…','loading-hindi-model':'Hindi heard: loading the Hindi speech model (about 760 MB the first time)…',transcribing:useCloud?(capProvider==='groq'?'Groq Whisper turbo is writing the words…':'Sarvam AI is writing the words…'):'Whisper is writing the words…','second-listen':'Second listen: loading Meta’s model to check each word…'};
      const result=await transcribeVerified(samples,{duration,language:$('.caption-language').value,cloudProvider:capProvider,apiKey:capKey,signal:controller.signal,check:!useCloud&&$('.caption-second-listen').checked,onProgress:progress=>{
        if(changed())return controller.abort();
        status(progress.stage==='listening'?`Second listen: checked ${Math.floor(progress.seconds)} of ${Math.ceil(duration)} seconds…`:(stages[progress.stage]||'Working on captions…'));
      }});
      if(changed())return null;
      let words=cleanWords(result.words);
      if(!words.length){status('No clear speech found. Listen to the clip or enter captions by hand.');return null;}
      if(result.checked&&$('.caption-ai-review').checked&&words.some(w=>FLAGGED_CHECKS.has(w.check))){
        status('Grammar and sense pass on the highlighted words…');
        const review=await reviewFlaggedWords(words,{context:captionContext()});
        if(changed())return null;
        words=review.words;
      }
      recordHistory('Generate captions');
      cues=wordsToCues(words,{maxWords:5});
      heardOnly=result.heardOnly||[];
      if(!$('.post-copy').value.trim())$('.post-copy').value=buildFallbackPostCopy({niche:document.getElementById('niche')?.value||'',goal:document.getElementById('goal')?.value||'',seriesNotes:document.getElementById('canon-input')?.value||'',cues});
      renderCaptions();previewOverlay();
      const check=checkSummary(words);
      const detail=result.checked?describeCheck(check):`The second listen did not run${result.checkError?` (${result.checkError})`:''}, so no word is checked yet. Listen before publishing.`;
      status(`Wrote ${cues.length} caption lines (${words.length} words)${result.language==='hi'?' in Hindi (Devanagari)':''}. ${detail}`);
      return {cues,postCopy:$('.post-copy').value,summary:check,appropriate:true};
    }catch(error){
      if(source===state.file)status(controller.signal.aborted?'Caption generation stopped.':(error?.message||'Could not generate captions.'));
      return null;
    }
    finally{stopCaptionWorker=null;$('.stop-captions').hidden=true;previewOverlay();transcribing=false;summary();}
  }
  // Lingo Bridge, a partner site Cutline does not own, adapts the caption lines.
  setCaptionSource(() => real() ? cues.map(cue => cue.text) : []);
  let adaptation = null;
  const adaptStatus = text => { $('.adapt-status').textContent = text; };
  const showAdaptation = result => {
    adaptation = result;
    $('.adapt-result').hidden = !result;
    $('.adapt-lines').replaceChildren(...(result?.adapted || []).map((line, i) => {
      const li = document.createElement('li'), original = document.createElement('span'), adapted = document.createElement('strong');
      original.textContent = result.original[i];
      adapted.textContent = line;
      adapted.lang = result.language;
      li.append(original, ' → ', adapted);
      return li;
    }));
  };
  $('.adapt-captions').onclick = async () => {
    const button = $('.adapt-captions'), language = $('.adapt-language').value;
    showAdaptation(null);
    button.disabled = true;
    adaptStatus('Waiting for your OK, then Lingo Bridge’s agents start. This can take up to a minute.');
    try {
      const result = await adaptCaptions(language, $('.adapt-register').value);
      if (!result) return adaptStatus('Nothing was sent. Your captions are unchanged.');
      showAdaptation({...result, language});
      adaptStatus(`Lingo Bridge adapted ${result.adapted.length} ${result.adapted.length === 1 ? 'line' : 'lines'} into ${LANGUAGES[language]}. Ask a fluent speaker to check them before you post.`);
    } catch (error) {
      adaptStatus(error?.message || 'Lingo Bridge did not answer. Your captions are unchanged.');
    } finally { button.disabled = false; }
  };
  $('.adapt-discard').onclick = () => { showAdaptation(null); adaptStatus('Discarded. Your captions are unchanged.'); };
  $('.adapt-use').onclick = () => {
    if (!adaptation) return;
    const {original, adapted, language} = adaptation;
    if (JSON.stringify(currentCaptionLines()) !== JSON.stringify(original)) {
      showAdaptation(null);
      return adaptStatus('Your captions changed after you asked, so these lines no longer match. Ask Lingo Bridge again.');
    }
    recordHistory('Adapt captions');
    cues = cues.map((cue, i) => ({...cue, text: adapted[i], words: retimeCueWords({...cue, words: []}, adapted[i]), reviewed: false}));
    // The animated looks' bundled fonts have no Chinese, Japanese or Korean letters.
    const plain = /^(zh|ja|ko)/.test(language) && isFancy(captionStyle);
    if (plain) setCaptionStyle({...CAPTION_PRESETS.clean, ...(captionStyle.place ? {place: captionStyle.place} : {})}, 'clean');
    showAdaptation(null);
    renderCaptions(); previewOverlay();
    adaptStatus(`Captions are now in ${LANGUAGES[language]}, with the same timing. Press Undo to go back.${plain ? ' The look changed to Clean, because the animated looks cannot draw this language.' : ''}`);
  };
  $('.stop-captions').onclick=()=>stopCaptionWorker?.();
  $('.transcribe').onclick=()=>runTranscribeAndVerify(false);
  $('.verify-captions').onclick=async()=>{
    const status=text=>{$('.caption-verify-status').textContent=text;};
    const words=cues.flatMap(c=>c.words||[]);
    if(!words.some(w=>w.heard!==undefined))return status('Make captions first. Lines typed by hand have no second listen to compare with.');
    if(!words.some(w=>FLAGGED_CHECKS.has(w.check)))return status('Nothing is highlighted. Listen once before publishing anyway.');
    const source=state.file, revision=editRevision;
    const button=$('.verify-captions');button.disabled=true;status('Grammar and sense pass on the highlighted words…');
    try{
      const review=await reviewFlaggedWords(words,{context:captionContext()});
      if(source!==state.file||revision!==editRevision)return;
      if(review.reviewedBy!=='gemini+audio')return status('The grammar and sense pass is not available right now. Highlighted words are unchanged.');
      recordHistory('Re-check captions');
      let next=0;
      cues=cues.map(cue=>{const count=cue.words?.length||0;const updated=review.words.slice(next,next+count);next+=count;return count?{...cue,words:updated,text:updated.map(w=>w.text).join(' '),reviewed:false}:cue;});
      renderCaptions();previewOverlay();
      const applied=review.decisions.filter(d=>d.applied).length, suggested=review.decisions.length-applied;
      status(`${applied} ${applied===1?'word':'words'} corrected to match the audio, ${suggested} left as suggestions. ${describeCheck(review.summary)}`);
    }finally{button.disabled=false;}
  };
  function wordTitle(word){
    const heard=word.heard?`“${word.heard}”`:'nothing';
    const base={
      confirmed:`Both speech models heard this (second model: ${heard}).`,
      close:`Second model heard ${heard}. Probably right; listen to be sure.`,
      disputed:`Second model heard ${heard}. Listen to this word.`,
      unheard:'The second model heard no letters here. Whisper may have added this word.',
      fixed:`Changed from “${word.fixedFrom}” because it is closer to what the audio model heard (${heard}).`,
      edited:'Edited by you.',
    }[word.check]||'Not checked against the audio.';
    return [base,word.suggestion?`Suggested “${word.suggestion}”, not applied because it is not closer to the audio.`:'',word.note?`Note: ${word.note}`:''].filter(Boolean).join(' ');
  }
  function listen(start,end){
    if(!real()||!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return;
    stop();video.currentTime=Math.max(0,start-.25);
    captionReviewEnd=Math.min(state.duration,end+.25);
    video.play().catch(()=>message('Press play to listen to this part.'));
  }
  function renderCaptions() {
    brandCheck?.later();
    const list = $('.caption-list');
    const open = cues.filter(c => !c.reviewed);
    const toListen = open.flatMap(c => c.words || []).filter(w => FLAGGED_CHECKS.has(w.check) || !w.check).length;
    $('.caption-review-summary').textContent = !cues.length ? 'No captions yet.'
      : cues.every(untouchedSample) ? 'These are the sample Reel’s own voice lines, filled in for you. Press Make captions to have Cutline write them from the audio instead.'
      : open.length ? `${open.length} lines not yet marked reviewed${toListen ? `, with ${toListen} highlighted ${toListen === 1 ? 'word' : 'words'} to listen to` : ''}. Automatic captions can still be wrong where both models agree.`
      : 'All lines marked reviewed by you.';
    const notes = $('.caption-check-notes');
    notes.replaceChildren(...heardOnly.map(item => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'link-button';
      button.textContent = `At ${item.start.toFixed(1)} s the second model heard “${item.text}”, which is not in the captions (often a repeat or false start). Listen`;
      button.onclick = () => listen(item.start, item.end);
      li.append(button); return li;
    }));
    list.replaceChildren();
    for (const cue of cues) {
      const row = document.createElement('div');
      row.className = 'caption-row';
      for (const field of ['start','end','text']) {
        const label = document.createElement('label');
        label.textContent = {start:'From (s)',end:'Until (s)',text:'Caption'}[field];
        const input = document.createElement('input');
        input.type = field === 'text' ? 'text' : 'number';
        input.step = '0.01'; input.maxLength = 240; input.value = cue[field];
        let editing = false;
        input.onchange = () => { editing = false; renderCaptions(); };
        input.oninput = () => {
          if (!editing) { recordHistory('Edit caption'); editing = true; } else editRevision++;
          cue[field] = field === 'text' ? input.value : input.valueAsNumber;
          cue.words = retimeCueWords(cue);
          cue.reviewed = false;
          row.querySelector('.caption-reviewed').textContent = 'Mark reviewed';
          $('.caption-review-summary').textContent = 'Caption changed. Listen and review it again before publishing.';
          previewOverlay();
        };
        label.append(input); row.append(label);
      }
      if (cue.words?.length) {
        const chips = document.createElement('p');
        chips.className = 'caption-words';
        for (const word of cue.words) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = `caption-word check-${word.check || 'unchecked'}${word.suggestion || word.note ? ' has-note' : ''}`;
          chip.textContent = word.text;
          chip.title = wordTitle(word) + ' Click to listen.';
          chip.setAttribute('aria-label', `${word.text}. ${chip.title}`);
          chip.onclick = () => listen(word.start, word.end);
          chips.append(chip, ' ');
        }
        for (const [i, word] of cue.words.entries()) {
          if (!word.suggestion) continue;
          const use = document.createElement('button');
          use.type = 'button'; use.className = 'button small';
          use.textContent = `Use “${word.suggestion}”`;
          use.onclick = () => {
            recordHistory('Use caption suggestion');
            const words = cue.words.map((w, j) => j === i ? {...w, text: w.suggestion, fixedFrom: w.text, suggestion: undefined, check: 'edited'} : w);
            Object.assign(cue, {words, text: words.map(w => w.text).join(' '), reviewed: false});
            renderCaptions(); previewOverlay();
          };
          chips.append(use);
        }
        row.append(chips);
      }
      const remove = document.createElement('button');
      remove.className = 'button'; remove.textContent = 'Remove caption';
      remove.onclick = () => { recordHistory('Remove caption'); cues = cues.filter(item => item !== cue); renderCaptions(); previewOverlay(); };
      const play = document.createElement('button');
      play.className = 'button'; play.textContent = 'Listen to this line';
      play.onclick = () => listen(cue.start, cue.end);
      const reviewed = document.createElement('button');
      reviewed.className = 'button caption-reviewed'; reviewed.textContent = cue.reviewed ? 'Reviewed ✓' : 'Mark reviewed';
      reviewed.onclick = () => { recordHistory('Review caption'); cue.reviewed = !cue.reviewed; renderCaptions(); };
      row.append(play, reviewed, remove); list.append(row);
    }
  }
  $('.download-ass').onclick = () => {
    if (!real() || !cues.length) return message('Generate or add captions first.');
    const speed = playbackSpeed();
    const timed = editedCaptions(cues, retainedSegments(state.duration, cuts))
      .map(c => speed === 1 ? c : {...c, start: c.start / speed, end: c.end / speed, words: c.words?.map(w => ({...w, start: w.start / speed, end: w.end / speed}))});
    const url = URL.createObjectURL(new Blob([(isFancy(captionStyle) ? fancyAssFile : assFile)(timed, captionStyle, reelFrame().width, reelFrame().height)], {type: 'text/plain'}));
    const link = document.createElement('a');
    link.href = url; link.download = 'cutline-captions.ass'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    message('Styled subtitles saved. They follow the edited MP4’s timing; export with the caption overlay off if you add them in another editor.');
  };
  $('.clear-captions').onclick = () => {
    if (!cues.length) return;
    recordHistory('Clear captions');
    cues = [];
    renderCaptions();
    previewOverlay();
    message('Captions cleared. Click Undo to restore.');
  };
  $('.add-caption').onclick = () => {
    recordHistory('Add caption');
    const start = Math.max(0,Math.min(video.currentTime,state.duration-.1));
    cues.push({start,end:Math.min(start+2,state.duration),text:''}); renderCaptions();
  };
  $('.manual-cut').onclick = () => {
    recordHistory('Trim at playhead');
    const start = Math.max(0,Math.min(video.currentTime,state.duration-.1));
    cuts.push({start,end:Math.min(start+1,state.duration),enabled:false,manual:true}); render();
  };
  $('.export-motion').onclick = () => {
    if (!real()) return;
    const speed = playbackSpeed();
    const timed = editedCaptions(cues, retainedSegments(state.duration,cuts))
      .map(c => ({...c,start:c.start/speed,end:c.end/speed}));
    const url = URL.createObjectURL(new Blob([motionScript(state.file.name,timed)],{type:'text/plain'}));
    const link = document.createElement('a');
    link.href=url; link.download='cutline-motion.jsx'; link.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    message('Export the edited MP4 with caption overlay off, then run the JSX in After Effects.');
  };
  $('.save-draft').onclick = async () => {
    if (!real()) return;
    const key = draftKey();
    const snapshot = captureSnapshot();
    try {
      await saveEditDraft(key, snapshot);
      if (real() && draftKey() === key) message('Edit and music saved on this device. Reopen this source clip to restore them.');
    } catch {message('Could not save the edit on this device.');}
  };
  async function restoreDraft() {
    if (!real()) return;
    const key = draftKey();
    const revision = editRevision;
    try {
      const saved = await loadEditDraft(key);
      if (!real() || draftKey() !== key || editRevision !== revision) return;
      const legacy = saved ? null : JSON.parse(localStorage.getItem(key));
      if (!saved && !legacy) return message('No saved edit for this clip yet.');
      const snapshot = saved?.snapshot || restoreLegacyDraft(legacy, captureSnapshot());
      recordHistory('Restore saved edit');
      applyHistorySnapshot(snapshot, {autoPlayMusic: false});
      message(snapshot.musicFile
        ? `Saved edit restored. Background track "${snapshot.musicLabel || snapshot.musicFile.name}" is paused — click Play song or Remove.`
        : 'Saved edit restored. Undo returns to your previous edit.');
    } catch {message('Could not restore the saved edit.');}
  };
  $('.restore-draft').onclick = restoreDraft;
  let captionReviewEnd = null;
  video.addEventListener('timeupdate', () => { if (captionReviewEnd !== null && video.currentTime >= captionReviewEnd) stop(); });
  function stop() { captionReviewEnd = null; previewRequest++; previewing = false; if(previewFrame!==null)cancelAnimationFrame(previewFrame);previewFrame=null;video.pause(); }
  function followCuts() {
    if(!previewing)return;
    if(video.paused){stop();return;}
    const next=retainedSegments(state.duration,cuts).find(segment=>segment.end>video.currentTime+.015);
    if(!next)stop();else if(video.currentTime<next.start)video.currentTime=next.start;
    if(previewing)previewFrame=requestAnimationFrame(followCuts);
  }
  function paint(selector, values, max, color, markers = [], markerColor = '#111') {
    const canvas = $(selector), ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(0,0,1000,140);
    if (state.duration > 0) {
      const openingW = Math.min(3, state.duration) / state.duration * 1000;
      ctx.fillStyle = '#c9ee6944';
      ctx.fillRect(0, 0, openingW, 120);
    }
    ctx.strokeStyle = '#ccc'; ctx.beginPath();ctx.moveTo(0,120);ctx.lineTo(1000,120);ctx.stroke();
    for (const cut of cuts.filter(c => c.enabled)) {
      ctx.fillStyle = '#ff795a88';
      ctx.fillRect(cut.start/state.duration*1000,0,(cut.end-cut.start)/state.duration*1000,120);
    }
    if (state.duration > 0 && markers.length) {
      ctx.strokeStyle = markerColor;
      ctx.lineWidth = 1.5;
      for (const at of markers) {
        const mx = at / state.duration * 1000;
        ctx.beginPath(); ctx.moveTo(mx, 4); ctx.lineTo(mx, 120); ctx.stroke();
      }
      ctx.lineWidth = 1;
    }
    if (values.length) {
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
      values.forEach((point,i) => {const x=point.at/state.duration*1000,y=120-Math.min(1,point.value/max)*110;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
      ctx.stroke();
      ctx.lineWidth = 1;
    } else { ctx.fillStyle='#555';ctx.font='18px sans-serif';ctx.fillText('No measurements available',18,55); }
    if (hoverAt !== null && state.duration > 0) {
      const hx = hoverAt / state.duration * 1000;
      ctx.strokeStyle = '#666'; ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(hx,0); ctx.lineTo(hx,140); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#111'; ctx.font = 'bold 12px monospace'; ctx.fillText(`${hoverAt.toFixed(2)}s`, Math.min(935, hx + 6), 16);
    }
    ctx.strokeStyle='#111';ctx.beginPath();const x=state.duration>0?video.currentTime/state.duration*1000:0;ctx.moveTo(x,0);ctx.lineTo(x,140);ctx.stroke();
  }
  function paintCadence(telemetry) {
    const canvas = $('.cadence-chart'), ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, 1000, 110);
    ctx.strokeStyle = '#ccc'; ctx.beginPath(); ctx.moveTo(0, 92); ctx.lineTo(1000, 92); ctx.stroke();
    const bins = telemetry?.cadence ?? [];
    if (!bins.length || !state.duration) {
      ctx.fillStyle = '#555'; ctx.font = '18px sans-serif'; ctx.fillText('No cadence measurements available', 18, 52);
      return;
    }
    const maxCount = Math.max(1, ...bins.map(b => b.count));
    for (const bin of bins) {
      const x = bin.at / state.duration * 1000;
      const w = Math.max(4, (bin.end - bin.at) / state.duration * 1000 - 4);
      const h = (bin.count / maxCount) * 76;
      ctx.fillStyle = bin.count >= 3 ? '#183fc4' : bin.count > 0 ? '#747dff' : '#e6dfd0';
      ctx.fillRect(x + 2, 92 - h, w, h);
      if (bin.count > 0) {
        ctx.fillStyle = '#111'; ctx.font = 'bold 12px monospace';
        ctx.fillText(String(bin.count), x + 6, Math.max(14, 88 - h));
      }
    }
    ctx.strokeStyle = '#111'; ctx.beginPath(); const x = video.currentTime / state.duration * 1000; ctx.moveTo(x, 0); ctx.lineTo(x, 110); ctx.stroke();
  }
  function renderTelemetry(telemetry) {
    const strip = $('.telemetry-strip');
    strip.replaceChildren();
    if (!telemetry) return;
    const items = [
      ['Median shot', `${telemetry.medianShotSeconds.toFixed(2)}s`],
      ['Longest static span', `${telemetry.maxStaticSeconds.toFixed(2)}s`],
      ['Cuts / 10s', `${telemetry.cutsPer10s.toFixed(1)}`],
      ['Peak level', telemetry.peakDbfs === null ? '—' : `${telemetry.peakDbfs} dBFS`],
    ];
    for (const [label, value] of items) {
      const box = document.createElement('div');
      box.className = 'telemetry-chip';
      const strong = document.createElement('strong');
      strong.textContent = value;
      const span = document.createElement('span');
      span.textContent = label;
      box.append(span, strong);
      strip.append(box);
    }
  }
  function renderHeatmapAndBeats() {
    const bar = $('.risk-heatmap');
    const beatBar = $('.beat-snap-bar');
    const duration = state.duration || 0;
    bar.replaceChildren();
    beatBar.replaceChildren();
    if (duration > 0) {
      for (const s of state.audio?.silent || []) {
        const seg = document.createElement('span');
        seg.className = 'risk-seg risk-red';
        seg.style.left = `${(s.start / duration) * 100}%`;
        seg.style.width = `${Math.max(1.5, ((s.end - s.start) / duration) * 100)}%`;
        seg.title = `No sound: ${s.start.toFixed(1)}s to ${s.end.toFixed(1)}s`;
        bar.append(seg);
      }
      const cutTimes = [0, ...(state.frames?.cuts || []).map(c => c?.at ?? c), duration];
      for (let i = 1; i < cutTimes.length; i++) {
        const gap = cutTimes[i] - cutTimes[i - 1];
        if (gap >= 2.5) {
          const seg = document.createElement('span');
          seg.className = 'risk-seg risk-amber';
          seg.style.left = `${(cutTimes[i - 1] / duration) * 100}%`;
          seg.style.width = `${Math.max(1.5, (gap / duration) * 100)}%`;
          seg.title = `Same shot for ${gap.toFixed(1)}s: ${cutTimes[i - 1].toFixed(1)}s to ${cutTimes[i].toFixed(1)}s`;
          bar.append(seg);
        }
      }
      const selectedPatternId = document.getElementById('format-select')?.value;
      const pattern = patterns.find(p => p.id === selectedPatternId) || patterns[0];
      if (pattern?.beats?.length) {
        for (const beat of pattern.beats) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'beat-chip';
          const atSec = (beat.at || 0) * duration;
          chip.textContent = `${atSec.toFixed(1)}s · ${beat.label}`;
          chip.title = `${pattern.name}: ${beat.note || beat.label}`;
          chip.onclick = () => { if (real()) { stop(); video.currentTime = atSec; } };
          beatBar.append(chip);
        }
      }
    }
    bar.onclick = event => {
      if (!real() || !duration) return;
      const rect = bar.getBoundingClientRect();
      stop();
      video.currentTime = Math.max(0, Math.min(duration, ((event.clientX - rect.left) / rect.width) * duration));
    };
  }
  let lastHookVariantsSig = '';
  function renderHookVariants() {
    const host = $('.hook-variants');
    const variants = generateHookVariants(state);
    const storyFix = state.story?.reorder || null;
    const sig = `${real()}:${state.duration || 0}:${variants.map(v => `${v.label}:${v.description}`).join('|')}:${storyFix ? storyFix.summary : ''}`;
    if (sig === lastHookVariantsSig) return;
    lastHookVariantsSig = sig;
    host.replaceChildren();
    if (storyFix) {
      // The chosen story shape opens on the outcome: offer that start first.
      const card = document.createElement('div');
      card.className = 'hook-variant-card story-hook-card';
      const title = document.createElement('strong');
      title.textContent = `Open on your outcome (${state.story.patternName})`;
      const desc = document.createElement('p');
      desc.className = 'small muted';
      desc.textContent = storyFix.summary;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'button';
      btn.textContent = 'Build this version';
      btn.disabled = !real();
      btn.onclick = () => document.dispatchEvent(new CustomEvent('cutline-story-reorder'));
      const rowActions = document.createElement('div');
      rowActions.className = 'edit-actions';
      rowActions.append(btn);
      card.append(title, desc, rowActions);
      host.append(card);
    }
    if (!variants.length) {
      if (storyFix) return;
      const empty = document.createElement('p');
      empty.className = 'small muted';
      empty.textContent = 'Your opening already starts on something, so there is nothing to suggest here.';
      host.append(empty);
      return;
    }
    for (const variant of variants) {
      const card = document.createElement('div');
      card.className = 'hook-variant-card';
      const title = document.createElement('strong');
      title.textContent = friendlyHook(variant).title;
      const desc = document.createElement('p');
      desc.className = 'small muted';
      desc.textContent = friendlyHook(variant).text;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'button';
      btn.textContent = real() ? 'Try this start' : 'Use this start';
      btn.onclick = () => {
        let nextCuts;
        try { nextCuts = applyOpeningVariant(cuts, variant, getProtectedRanges()); }
        catch (error) { message(error.message); return; }
        recordHistory(variant.label);
        stop();
        cuts = nextCuts;
        render();
        if (real()) preview(`Playing: ${friendlyHook(variant).title}`, 0);
        else message(`Using: ${friendlyHook(variant).title}. Load your own video to play it.`);
      };
      const branchBtn = document.createElement('button');
      branchBtn.type = 'button';
      branchBtn.className = 'button';
      branchBtn.disabled = !real();
      branchBtn.textContent = 'Save both to compare';
      branchBtn.title = real() ? 'Saves your current start and this one as two versions, so you can test which keeps viewers longer' : 'Load your own video to compare two starts';
      branchBtn.onclick = async () => {
        if (!real()) { message('Upload and analyze your own video to branch a blind viewer test.'); return; }
        let nextCuts;
        try { nextCuts = applyOpeningVariant(cuts, variant, getProtectedRanges()); }
        catch (error) { message(error.message); return; }
        const snapA = structuredClone(captureSnapshot());
        const snapB = structuredClone({...snapA, cuts: nextCuts});
        await versionLibrary.saveOpeningPair({
          nameA: 'Opening A (Current)',
          snapshotA: snapA,
          nameB: `Opening B (${variant.label})`,
          snapshotB: snapB,
          diffSummary: variant.description,
        }).catch(err => message(err?.message || 'Could not branch A/B opening test.'));
      };
      const rowActions = document.createElement('div');
      rowActions.className = 'edit-actions';
      rowActions.append(btn, branchBtn);
      card.append(title, desc, rowActions);
      host.append(card);
    }
  }
  function charts() {
    renderHeatmapAndBeats();
    renderHookVariants();
    paint('.audio-chart',(state.audio?.levels||[]).map(p=>({at:p.at,value:p.rms})),1,'#183fc4',state.audio?.peaks||[],'#183fc444');
    paint('.motion-chart',(state.frames?.motion||[]).map(p=>({at:p.at,value:p.difference})),255,'#a51e69',(state.frames?.cuts||[]).map(c=>c.at),'#a51e6955');
    const telemetry = summarizeTelemetry(state);
    paintCadence(telemetry);
    renderTelemetry(telemetry);
  }
  function playbackSpeed() {
    const value = Number($('.speed')?.value || 1);
    return Number.isFinite(value) && value >= 0.5 && value <= 2 ? value : 1;
  }
  function summary() {
    brandCheck?.later();
    const segments=retainedSegments(state.duration,cuts);
    const speed=playbackSpeed();
    const rawDuration=segments.reduce((sum,s)=>sum+s.end-s.start,0);
    const duration=rawDuration/speed;
    const removed = state.duration - rawDuration;
    const summaryText = state.duration ? `Your video: ${seconds(state.duration)} → ${seconds(duration)}${speed===1?'':` at ${speed}× speed`}. ${removed > .05 ? `${seconds(removed)} trimmed so far.` : 'Nothing trimmed yet.'}` : 'Load a video to see what can be trimmed.';
    $('.summary').textContent = summaryText;
    const badge = $('.edited-duration-badge');
    if (badge) badge.textContent = state.duration ? (Math.abs(duration - state.duration) > .01 ? `Now ${seconds(duration)} (was ${seconds(state.duration)})` : `Length ${seconds(duration)}`) : '';
    updatePlayerBar(segments, duration, speed);
    renderMusicWindow();
    const briefEl = $('.music-brief');
    if (briefEl) {
      const telemetry = summarizeTelemetry(state);
      const cutsPer10 = telemetry?.cutsPer10Seconds ?? null;
      const brief = buildMusicBrief({
        niche: document.getElementById('niche')?.value || '',
        goal: document.getElementById('goal')?.value || '',
        pacingStyle: cutsPer10 !== null ? (cutsPer10 >= 4 ? 'fast' : cutsPer10 < 2 ? 'slow' : 'moderate') : 'unknown',
        cutsPer10Seconds: cutsPer10,
        audioStatus: state.audioStatus || 'unknown',
        duration: state.duration,
      });
      briefEl.textContent = state.duration ? `Music idea for this pace: ${brief.summary}` : 'Load a video to get music ideas that match its pace.';
    }
    document.dispatchEvent(new CustomEvent('cutline-edit-plan-updated', {detail: {originalDuration: state.duration, editedDuration: duration, speed}}));
    $('.scrub').disabled=!real();
    const hasCuts = state.duration - rawDuration > .001 || speed !== 1;
    for (const button of root.querySelectorAll('.manual-cut,.finish button')) button.disabled = exporting || !real();
    $('.transcribe').disabled=transcribing||exporting||!real()||state.audioStatus!=='audible';
    $('.encode').disabled=exporting||!real()||duration<.1;
    $('.encode').textContent=hasCuts?'Download edited video':'Download video (no cuts yet)';
    $('.encode').title=hasCuts?'Save your edited video as an MP4':'Save the whole clip as an MP4, nothing trimmed';
    $('.preview').disabled=exporting||!real()||duration<.1;
    $('.preview-edit').disabled=exporting||!real()||duration<.1;
    $('.watch-original').disabled=exporting||!real()||duration<.1;
    $('.auto-cut').disabled=exporting||!real()||!cuts.some(cut=>!cut.enabled);
    $('.apply-all-cuts').disabled=exporting||!cuts.some(cut=>!cut.enabled);
    charts();
  }
  function render() {
    $('.cuts').replaceChildren();
    if (!cuts.length) {
      const empty=document.createElement('p');empty.className='small muted cuts-empty';
      empty.textContent=state.duration?'No slow parts found. Nice and tight already!':'Slow parts will show up here once your video is loaded.';
      $('.cuts').append(empty);
    }
    cuts.forEach((cut,index) => {
      const row=document.createElement('div');row.className='cut-row'+(cut.enabled?' is-cut':'');
      const pick=document.createElement('label');pick.className='cut-pick';
      const toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=cut.enabled;
      toggle.setAttribute('aria-label',`Cut slow part ${index+1}`);
      toggle.onchange=()=>{recordHistory(`Toggle cut ${index+1}`);stop();cut.enabled=toggle.checked;row.classList.toggle('is-cut',cut.enabled);pickText.textContent=cut.enabled?'Will be cut':'Keep';apply.hidden=cut.enabled;summary()};
      const pickText=document.createElement('span');pickText.textContent=cut.enabled?'Will be cut':'Keep';
      pick.append(toggle,pickText);row.append(pick);
      const info=document.createElement('div');info.className='cut-info';
      const why=document.createElement('strong');
      why.textContent=cut.manual?'Your own cut':friendlyReason(cut.reason);
      const len=document.createElement('span');len.className='small muted cut-length';
      len.textContent=`${seconds(cut.end-cut.start)} long`;
      info.append(why,len);
      const protectedHit = findProtectedOverlap(cut, getProtectedRanges());
      if (protectedHit) {
        const warn=document.createElement('span');warn.className='small cut-warn';
        warn.textContent=protectedHit.story?`This is your story's ${protectedHit.text.toLowerCase()}`:`Someone is talking here: "${protectedHit.text.slice(0, 28)}"`;
        info.append(warn);
      }
      row.append(info);
      const times=document.createElement('div');times.className='cut-times';
      for(const edge of ['start','end']) {
        const label=document.createElement('label');label.className='small';label.textContent=edge==='start'?'From':'To';
        const input=document.createElement('input');input.type='number';input.min='0';input.max=String(state.duration);input.step='.05';input.value=cut[edge].toFixed(2);
        input.setAttribute('aria-label',`${edge==='start'?'Start':'End'} of slow part ${index+1}, in seconds`);
        input.onchange=()=>{const value=Number(input.value);if(!Number.isFinite(value)||value<0||value>state.duration||(edge==='start'?value>=cut.end:value<=cut.start)){input.value=cut[edge].toFixed(2);return}recordHistory(`Adjust cut ${index+1}`);stop();cut[edge]=value;len.textContent=`${seconds(cut.end-cut.start)} long`;summary()};
        const unit=document.createElement('span');unit.className='small muted';unit.textContent='s';
        label.append(input,unit);times.append(label);
      }
      row.append(times);
      const actions=document.createElement('div');actions.className='cut-actions';
      const watch=document.createElement('button');watch.className='button';watch.textContent='Play this part';
      watch.onclick=()=>{stop();video.currentTime=Math.max(0,cut.start-.75);video.scrollIntoView({block:'center'});video.play().catch(()=>message('Press play to review this moment.'));};
      const apply=document.createElement('button');apply.className='button';apply.textContent='Cut it and play';
      apply.hidden=cut.enabled;
      apply.onclick=()=>{recordHistory(`Apply cut ${index+1}`);cut.enabled=true;render();preview('Playing your video with this part cut.',Math.max(0,cut.start-.75));};
      actions.append(watch,apply);row.append(actions);$('.cuts').append(row);
    });
    summary();
  }
  const versionLibrary = setupEditVersions($('.edit-versions'), {
    getKey: draftKey, capture: captureSnapshot, ready: real, message,
    getAuth: () => vault?.auth?.().catch(() => null),
    getSourceClip: () => state.file ? {file: state.file, duration: state.duration} : null,
    encodeVersionClip: version => encode(false, true, version?.snapshot || null),
    apply: snapshot => { recordHistory('Use saved version'); applyHistorySnapshot(snapshot); },
    applyPreset: preset => {
      recordHistory(`Preset: ${preset.name}`);
      if ($('.speed')) { $('.speed').value = String(preset.speed || '1'); previousSpeed = $('.speed').value; video.playbackRate = playbackSpeed(); }
      if ($('.caption-color') && preset.captionColor) { $('.caption-color').value = preset.captionColor; captionStyle = {...captionStyle, color: preset.captionColor}; }
      if ($('.burn')) $('.burn').checked = preset.burn !== false;
      previewOverlay();
      summary();
      message(`Applied preset “${preset.name}”.`);
    },
  });
  const CUT_SETTINGS_HELP='Enter a minimum between 0.3 and 30 seconds and padding between 0 and 2 seconds.';
  const validCutSettings=(minimum,padding)=>Number.isFinite(minimum)&&minimum>=.3&&minimum<=30&&Number.isFinite(padding)&&padding>=0&&padding<=2;
  function refresh() {
    brandCheck?.later();
    versionLibrary.refresh();
    if (draftFile !== state.file) { stopCaptionWorker?.(); heardOnly=[]; editRevision++; history.clear(); updateHistoryButtons(); draftFile=state.file; dropMusic(); cues=[]; showAdaptation(null); adaptStatus(''); $('.post-copy').value=''; renderCaptions(); }
    document.dispatchEvent(new Event('cutline-analysis-updated'));
    stop();generation++;
    if(exporting) {ffmpeg?.terminate();ffmpeg=null;exporting=false;$('.cancel').disabled=true}
    cuts=[];render();
    const minimum=Number($('.minimum').value),padding=Number($('.padding').value);
    if(!validCutSettings(minimum,padding)){message(CUT_SETTINGS_HELP);return}
    cuts=suggestAllCuts({silent:state.audio?.silent||[],frames:state.frames,duration:state.duration,minimum,padding});
    $('.scrub').max=String(state.duration||0);$('.scrub').disabled=!real();
    $('.measurement-note').textContent=state.sample?'Illustrative fixture data. Export requires your own analyzed video.':`Frame sampling interval: ${state.frames?.sampleInterval?.toFixed(2)??'—'}s. Visual changes include camera movement. Audio energy is not a speech detector.`;
    message(real()?'Tick the slow parts you want gone, play it, then download.':'Load a video to play and download it.');
    render();
  }
  // Look again without losing work: cuts the creator made or switched on stay, and Undo brings the old list back.
  $('.suggest').onclick=()=>{
    if(exporting)return message('Wait for the export to finish, or cancel it, before looking again.');
    const minimum=Number($('.minimum').value),padding=Number($('.padding').value);
    if(!validCutSettings(minimum,padding))return message(CUT_SETTINGS_HELP);
    recordHistory('Find slow parts again');
    stop();
    const found=suggestAllCuts({silent:state.audio?.silent||[],frames:state.frames,duration:state.duration,minimum,padding});
    cuts=mergeFoundCuts(cuts,found);
    render();
    message(`Found ${found.length} slow part${found.length===1?'':'s'}. Your own cuts and the ones you switched on are still here.`);
  };
  $('.reset').onclick=()=>{if(!cuts.some(c=>c.enabled))return;recordHistory('Undo all cuts');stop();cuts.forEach(c=>c.enabled=false);render()};
  $('.stop').onclick=stop;
  $('.watch-original').onclick=()=>{if(!real())return;stop();video.playbackRate=playbackSpeed();video.currentTime=0;video.play().catch(()=>message('Press play to watch original.'));message(`Watching original clip at ${playbackSpeed()}× from 0.00s.`);};
  $('.preview-edit').onclick=()=>preview(`Previewing edited cut at ${playbackSpeed()}× from 0.00s.`,0);
  $('.speed').onchange=()=>{const selected=$('.speed').value; $('.speed').value=previousSpeed; recordHistory(`Speed ${selected}×`); $('.speed').value=selected; previousSpeed=selected; video.playbackRate=playbackSpeed();summary();};
  document.getElementById('format-select')?.addEventListener('change', renderHeatmapAndBeats);
  document.addEventListener('cutline-story-changed', () => { renderHeatmapAndBeats(); renderHookVariants(); render(); });
  async function preview(text = 'Previewing enabled cuts on the original video.', startAt = 0) {
    const segments = retainedSegments(state.duration, cuts);
    if (!real() || exporting || !segments.length) return;
    stop();
    const source = state.file;
    const request = previewRequest;
    video.playbackRate = playbackSpeed();
    video.currentTime = Math.max(startAt,segments[0].start);
    previewing = true;
    try {
      await video.play();
      if (!previewing || request !== previewRequest || state.file !== source) return;
      followCuts();
      video.scrollIntoView({block: 'center'});
      message(text);
    } catch (error) {
      if (state.file === source && request === previewRequest && previewing) {
        stop();
        message(text + ' Playback could not start. Tap “Play with cuts” to try again.');
      }
    }
  }
  $('.preview').onclick = () => preview();
  $('.apply-all-cuts').onclick = () => {
    recordHistory('Apply all suggested cuts');
    const count = applyCutSuggestions(cuts, state.duration, 0.35, getProtectedRanges());
    render();
    if (!count) { message('No additional suggested cuts fit safely (protected speech was preserved).'); return; }
    if (real()) preview(`Applied ${count} suggested cut${count === 1 ? '' : 's'} (protected speech kept). Previewing combined edit.`, 0);
    else message(`Applied ${count} suggested cut${count === 1 ? '' : 's'} (protected speech kept). Load a real video to preview playback.`);
  };
  $('.auto-cut').onclick = () => {
    const percent = Number($('.cut-budget').value);
    if (!Number.isInteger(percent) || percent < 1 || percent > 50) {
      message('Enter a removal limit between 1% and 50%.');
      return;
    }
    const selected = selectQuietCuts({cuts, duration: state.duration, silent: state.audio?.silent ?? [],
      frames: state.frames, removalFraction: percent / 100, protectedRanges: getProtectedRanges()});
    if (!selected.length) {
      message('No additional cut fits the removal limit and speech/motion checks. Review the suggestions by hand.');
      return;
    }
    recordHistory('Select quiet cuts');
    stop();
    for (const index of selected) cuts[index].enabled = true;
    render();
    preview(selected.length + (selected.length === 1 ? ' interval selected. ' : ' intervals selected. ')
      + 'Watch it and adjust the cuts before you download.');
  };
  $('.scrub').oninput=event=>{if(!real())return;stop();video.currentTime=Number(event.target.value)};
  for(const selector of ['.audio-chart','.motion-chart','.cadence-chart']){
    $(selector).onclick=event=>{if(!real())return;stop();const rect=event.currentTarget.getBoundingClientRect();video.currentTime=Math.max(0,Math.min(state.duration,(event.clientX-rect.left)/rect.width*state.duration))};
    $(selector).onmousemove=event=>{if(!state.duration)return;const rect=event.currentTarget.getBoundingClientRect();hoverAt=Math.max(0,Math.min(state.duration,(event.clientX-rect.left)/rect.width*state.duration));charts()};
    $(selector).onmouseleave=()=>{if(hoverAt!==null){hoverAt=null;charts()}};
  }
  function fmtPlayerTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  function updatePlayerBar(segments = retainedSegments(state.duration, cuts), editedDuration = null, speed = playbackSpeed()) {
    const toggle = document.getElementById('player-toggle');
    const seek = document.getElementById('player-seek');
    const timeEl = document.getElementById('player-time');
    if (!toggle || !seek || !timeEl) return;
    const total = editedDuration ?? (segments.reduce((sum, s) => sum + s.end - s.start, 0) / speed);
    const hasVideo = real() && total > 0.05;
    toggle.disabled = !hasVideo;
    seek.disabled = !hasVideo;
    toggle.textContent = video.paused ? 'Play' : 'Pause';
    seek.max = String(total || 0);
    const currentEdited = editedTimeFromSource(video.currentTime || 0, segments, speed);
    if (!seek.matches(':active')) seek.value = String(Math.min(total, currentEdited));
    timeEl.textContent = `${fmtPlayerTime(currentEdited)} / ${fmtPlayerTime(total)}`;
  }
  document.getElementById('player-toggle')?.addEventListener('click', () => {
    if (!real()) return;
    if (!video.paused) { stop(); updatePlayerBar(); return; }
    const segments = retainedSegments(state.duration, cuts);
    const lastEnd = segments.at(-1)?.end ?? 0;
    const start = video.ended || video.currentTime >= lastEnd - 0.05 ? 0 : video.currentTime;
    preview('Playing edited timeline.', start);
  });
  document.getElementById('player-seek')?.addEventListener('input', event => {
    if (!real()) return;
    const segments = retainedSegments(state.duration, cuts);
    video.currentTime = sourceTimeFromEdited(Number(event.currentTarget.value), segments, playbackSpeed());
    updatePlayerBar(segments);
  });
  let musicFile = null;
  let musicCredit = '';
  let musicAudio = null;
  let musicUrl = null;
  let musicRevision = 0;
  let musicStartPending = false;
  let musicStartBlocked = false;
  let musicHoldOff = false;
  function updateMusicBadges() {
    const label = musicLabel || musicFile?.name || '';
    const bar = $('.music-restored-bar');
    const barText = $('.music-restored-text');
    const playBtn = $('.music-restored-play');
    const badge = $('.music-summary-badge');
    const active = $('.music-active');
    if (!musicFile) {
      if (bar) bar.hidden = true;
      if (barText) barText.textContent = '';
      if (playBtn) playBtn.hidden = true;
      if (badge) { badge.textContent = ''; badge.hidden = true; }
      if (active) active.textContent = 'No background track selected.';
      return;
    }
    if (bar) bar.hidden = false;
    if (barText) barText.textContent = musicHoldOff
      ? `Saved song paused: ${label}`
      : `Background music: ${label}`;
    if (playBtn) playBtn.hidden = !musicHoldOff;
    if (badge) { badge.textContent = musicHoldOff ? `Paused: ${label}` : label; badge.hidden = false; }
    if (active) active.textContent = musicHoldOff ? `Active track (paused): ${label}` : `Active track: ${label}`;
  }
  function editedReelDuration() {
    const segs = retainedSegments(state.duration, cuts);
    const total = segs.reduce((sum, s) => sum + (s.end - s.start), 0);
    return Math.max(0.1, (total || state.duration || 12) / playbackSpeed());
  }
  function renderMusicWindow() {
    const panel = $('.music-window-panel');
    if (!panel) return;
    panel.hidden = !musicFile;
    if (!musicFile) return;
    const dur = musicDuration || (Number.isFinite(musicAudio?.duration) ? musicAudio.duration : 0);
    const {offset, windowDuration, maxOffset, trackDuration} = clampMusicOffset(musicOffset, dur, editedReelDuration());
    musicOffset = offset;
    const titleEl = $('.music-window-title');
    const rangeEl = $('.music-window-range');
    const slider = $('.music-offset');
    const box = $('.music-window-box');
    if (titleEl) titleEl.textContent = trackDuration > 0 && windowDuration < editedReelDuration() - 0.05
      ? `Song section · ${Math.round(windowDuration)}s, repeats to fill your Reel`
      : `Song section · ${Math.round(windowDuration)}s for your Reel`;
    if (rangeEl) rangeEl.textContent = trackDuration > 0
      ? `${formatSongTimestamp(offset)} – ${formatSongTimestamp(offset + windowDuration)} of ${formatSongTimestamp(trackDuration)}`
      : `${formatSongTimestamp(offset)} – ${formatSongTimestamp(offset + windowDuration)}`;
    if (slider) {
      slider.max = String(maxOffset);
      slider.value = String(offset);
      slider.disabled = maxOffset <= 0;
    }
    if (box) {
      const safeTrack = Math.max(trackDuration, windowDuration, 0.1);
      box.style.left = `${(offset / safeTrack) * 100}%`;
      box.style.width = `${Math.min(100, (windowDuration / safeTrack) * 100)}%`;
    }
    const canvas = $('.music-wave');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const bars = musicBars.length ? musicBars : computeWaveformBars(null, 72);
      const barW = w / bars.length;
      for (let i = 0; i < bars.length; i++) {
        const bh = Math.max(6, bars[i] * (h - 14));
        const x = i * barW + 1;
        const y = (h - bh) / 2;
        const barTime = trackDuration > 0 ? ((i + 0.5) / bars.length) * trackDuration : 0;
        const inWindow = trackDuration <= 0 || (barTime >= offset && barTime <= offset + windowDuration);
        ctx.fillStyle = inWindow ? '#32230c' : 'rgba(50, 35, 12, 0.25)';
        ctx.fillRect(x, y, Math.max(2, barW - 2), bh);
      }
    }
  }
  async function decodeMusicWaveform(file, rev) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      try {
        const buf = await ctx.decodeAudioData((await file.arrayBuffer()).slice(0));
        if (rev !== musicRevision) return;
        musicDuration = buf.duration || 0;
        musicBars = computeWaveformBars(buf.getChannelData(0), 72);
        renderMusicWindow();
      } finally {
        await ctx.close().catch(() => {});
      }
    } catch {
      renderMusicWindow();
    }
  }
  function updateMusicOffset(nextOffset) {
    const dur = musicDuration || (Number.isFinite(musicAudio?.duration) ? musicAudio.duration : 0);
    const clamped = clampMusicOffset(nextOffset, dur, editedReelDuration());
    musicOffset = clamped.offset;
    renderMusicWindow();
    syncMusicToVideo(true);
  }
  $('.music-offset')?.addEventListener('pointerdown', () => recordHistory('Adjust song window'));
  $('.music-offset')?.addEventListener('input', e => updateMusicOffset(Number(e.currentTarget.value)));
  const waveWrap = $('.music-wave-wrap');
  if (waveWrap) {
    let draggingWave = false;
    let dragAnchor = 0;
    const seekWaveAt = clientX => {
      const rect = waveWrap.getBoundingClientRect();
      const dur = musicDuration || (Number.isFinite(musicAudio?.duration) ? musicAudio.duration : 0);
      if (!rect.width || dur <= 0) return;
      const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const targetStart = frac * dur - dragAnchor;
      updateMusicOffset(targetStart);
    };
    waveWrap.addEventListener('pointerdown', e => {
      const rect = waveWrap.getBoundingClientRect();
      const dur = musicDuration || (Number.isFinite(musicAudio?.duration) ? musicAudio.duration : 0);
      if (!rect.width || dur <= 0) return;
      const win = Math.min(dur, editedReelDuration());
      const clicked = Math.max(0, Math.min(dur, (e.clientX - rect.left) / rect.width * dur));
      dragAnchor = clicked >= musicOffset && clicked <= musicOffset + win ? clicked - musicOffset : win / 2;
      draggingWave = true;
      recordHistory('Slide song window');
      waveWrap.setPointerCapture?.(e.pointerId);
      seekWaveAt(e.clientX);
    });
    waveWrap.addEventListener('pointermove', e => {
      if (draggingWave) seekWaveAt(e.clientX);
    });
    const endDrag = e => {
      if (!draggingWave) return;
      draggingWave = false;
      seekWaveAt(e.clientX);
    };
    waveWrap.addEventListener('pointerup', endDrag);
    waveWrap.addEventListener('pointercancel', () => { draggingWave = false; });
  }
  function syncMusicState() {
    previewVolume.set(video,$('.voice-volume')?.value ?? 1);
    previewVolume.set(musicAudio,$('.music-volume')?.value ?? .35);
  }
  function syncMusicToVideo(force = false) {
    if (!musicAudio || !real()) return;
    const elapsed = editedTimeFromSource(video.currentTime || 0,retainedSegments(state.duration,cuts),playbackSpeed());
    const duration = musicDuration || (Number.isFinite(musicAudio.duration) ? musicAudio.duration : 0);
    musicAudio.loop = duration > 0 && duration < editedReelDuration() - 0.05;
    const target = musicTimeForEditedReel(elapsed,musicOffset,duration,editedReelDuration());
    if (force || Math.abs(musicAudio.currentTime-target)>0.3) {
      try {musicAudio.currentTime=target;} catch { /* Metadata is still loading. */ }
    }
    if (video.paused || video.ended || musicHoldOff) musicAudio.pause();
    else if (musicAudio.paused && !musicStartPending && !musicStartBlocked) {
      const activeAudio = musicAudio;
      musicStartPending = true;
      activeAudio.play().catch(() => {
        if (activeAudio === musicAudio) {
          musicStartBlocked = true;
          message('Music could not start. Press Preview Reel with music.');
        }
      }).finally(() => {if (activeAudio === musicAudio) musicStartPending = false;});
    }
  }
  function setMusicFile(file, label, credit = '', skipHistory = false, initialOffset = 0, {autoPlay = true} = {}) {
    if (!file) return;
    if (!skipHistory) recordHistory(`Music: ${label || file.name}`);
    const rev = ++musicRevision;
    showMusicCredit(credit);
    musicAudio?.pause();
    previewVolume.remove(musicAudio);
    if (musicUrl) URL.revokeObjectURL(musicUrl);
    musicStartPending = false;
    musicStartBlocked = false;
    musicHoldOff = !autoPlay;
    musicFile = file;
    musicLabel = label || file.name;
    musicOffset = Number.isFinite(initialOffset) ? initialOffset : 0;
    musicDuration = 0;
    musicBars = [];
    musicUrl = URL.createObjectURL(file);
    musicAudio = new Audio(musicUrl);
    musicAudio.loop = false;
    musicAudio.addEventListener('loadedmetadata', () => {
      if (rev !== musicRevision) return;
      if (!musicDuration && Number.isFinite(musicAudio.duration)) {
        musicDuration = musicAudio.duration;
        renderMusicWindow();
      }
      musicStartBlocked = false;
      syncMusicToVideo(true);
    });
    syncMusicState();
    updateMusicBadges();
    if ($('.test-music')) $('.test-music').disabled = false;
    if ($('.clear-music')) $('.clear-music').disabled = false;
    renderMusicWindow();
    decodeMusicWaveform(file, rev);
    syncMusicToVideo(true);
    if (autoPlay) message(`Added background track: ${label || file.name}. Choose the highlighted song section, then preview your Reel.`);
  }
  function showMusicCredit(credit) {
    musicCredit = credit;
    const note = $('.music-credit');
    note.textContent = credit ? credit + ' Include this credit when posting.' : '';
    note.hidden = !credit;
  }

  $('.spotify-lookup').addEventListener('click', async event => {
    const button=event.currentTarget;
    const status=$('.spotify-status');
    const result=$('.spotify-result');
    const pasted=$('.spotify-url').value.trim();
    result.replaceChildren();
    if (!pasted) { status.textContent='Paste a Spotify track link first.'; return; }
    button.disabled=true;
    status.textContent='Looking up the song…';
    try {
      const response=await fetch('/api/vault?'+new URLSearchParams({action:'spotify',url:pasted}),{signal:AbortSignal.timeout(12_000)});
      const data=await response.json();
      if (!response.ok) throw Error(data.error || 'Could not look up this song.');
      if (data.image) {
        const image=document.createElement('img');
        image.src=data.image;
        image.alt='Spotify track cover';
        image.width=80;image.height=80;
        result.append(image);
      }
      const link=document.createElement('a');
      link.href=data.url;link.target='_blank';link.rel='noopener noreferrer';
      link.textContent=`${data.title} · Open on Spotify`;
      result.append(link);
      status.textContent='Song found. Spotify is for reference only. Add its audio in Instagram or upload a separately licensed file.';
    } catch(error) {
      status.textContent=error.message || 'Could not look up this song.';
    } finally { button.disabled=false; }
  });
  const bedsHost = $('.studio-beds');
  if (bedsHost) {
    for (const bed of STUDIO_MUSIC_BEDS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'button';
      btn.textContent = bed.label;
      btn.onclick = () => {
        const {file, label} = synthesizeStudioBedFile(bed.id);
        setMusicFile(file, label);
        const st = $('.lucida-status');
        if (st) st.textContent = `Loaded built-in royalty-free bed: ${bed.label}. Drag the highlighted section above or preview your Reel.`;
      };
      bedsHost.append(btn);
    }
  }

  async function streamPreviewTrack(track, auth) {
    const res = await fetch('/api/music', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: auth},
      body: JSON.stringify({action: 'stream', previewUrl: track.previewUrl}),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw Error(err.error || 'Could not load preview track.');
    }
    const blob = await res.blob();
    if (!blob.size || blob.size > 10_000_000) throw Error('Prepared audio was too large.');
    const file = new File([blob], `${(track.title || 'cutline-music').replace(/[^a-z0-9 -]/gi, '').slice(0, 80)}.m4a`, {type: blob.type || 'audio/mp4'});
    setMusicFile(file, (track.artist ? `${track.title} · ${track.artist}` : track.title) + ' · preview');
    return true;
  }

  let searchSeq = 0;
  let searchController = null;
  let activeSearchJobId = null;

  async function cancelActiveMusicSearch(notifyUser = false) {
    searchSeq++;
    const jobId = activeSearchJobId;
    activeSearchJobId = null;
    searchController?.abort();
    searchController = null;
    if ($('.lucida-cancel')) $('.lucida-cancel').hidden = true;
    if (jobId) {
      vault.auth().then(auth => fetch('/api/music', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: auth},
        body: JSON.stringify({action: 'cancel', jobId}),
      })).catch(() => {});
    }
    if (notifyUser && $('.lucida-status')) $('.lucida-status').textContent = 'Search cancelled.';
  }

  function formatTrackLength(seconds) {
    if (!(seconds > 0)) return '';
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  // Royalty-free full songs (Openverse → Jamendo, licences that allow commercial
  // use). Called from runMusicSearch after it has cancelled any earlier search.
  async function runLibrarySearch(query, artist = '') {
    const status = $('.lucida-status');
    const results = $('.lucida-results');
    const cancelBtn = $('.lucida-cancel');
    const mySeq = searchSeq;
    const controller = new AbortController();
    searchController = controller;
    if (cancelBtn) cancelBtn.hidden = false;
    const wanted = artist ? (query ? `“${query}” by ${artist}` : `songs by ${artist}`) : `“${query}”`;
    status.textContent = `Searching royalty-free full songs for ${wanted}…`;
    try {
      const tracks = await searchRoyaltyFree(query, {artist, signal: AbortSignal.any ? AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) : controller.signal});
      if (mySeq !== searchSeq || controller.signal.aborted) return;
      status.textContent = tracks.length
        ? `${tracks.length} royalty-free ${tracks.length === 1 ? 'song' : 'songs'} found. Free to use in Reels with the credit shown.`
        : artist
          ? `No royalty-free match for ${wanted}. Check the spelling${query ? ', or clear the song box to see everything by this artist' : ''}. Chart artists usually aren't in this library.`
          : 'No royalty-free songs found. Looking for an artist? Use the Artist box. Or try a mood or genre such as “upbeat”, “lofi” or “cinematic”, or upload your own MP3/WAV.';
      for (const track of tracks) {
        const row = document.createElement('div'); row.className = 'lucida-track';
        const name = document.createElement('span');
        const length = formatTrackLength(track.duration);
        name.textContent = `${track.title}${track.artist ? ` · ${track.artist}` : ''}${length ? ` · ${length}` : ''}`;
        const use = document.createElement('button'); use.type = 'button'; use.className = 'button'; use.textContent = 'Use song';
        use.onclick = async () => {
          await cancelActiveMusicSearch(false);
          const prepSeq = searchSeq;
          const prepController = new AbortController();
          searchController = prepController;
          if (cancelBtn) cancelBtn.hidden = false;
          use.disabled = true;
          status.textContent = `Loading “${track.title}”…`;
          try {
            const file = await downloadLibraryTrack(track, {signal: AbortSignal.any ? AbortSignal.any([prepController.signal, AbortSignal.timeout(60000)]) : prepController.signal});
            if (prepSeq !== searchSeq || prepController.signal.aborted) return;
            setMusicFile(file, track.artist ? `${track.title} · ${track.artist}` : track.title, track.credit);
            status.textContent = 'Full song added. Choose a section, preview your Reel, then export. Keep the credit below in your caption.';
          } catch (error) {
            if (prepSeq !== searchSeq || prepController.signal.aborted || error?.name === 'AbortError') return;
            status.textContent = error?.name === 'TimeoutError'
              ? 'The song took too long to load. Try again or pick another one.'
              : (error?.message || 'Could not load this song. Try another one or upload your own MP3/WAV.');
          } finally {
            use.disabled = false;
            if (prepSeq === searchSeq && cancelBtn) cancelBtn.hidden = true;
          }
        };
        row.append(name, use);
        results.append(row);
      }
    } catch (error) {
      if (mySeq !== searchSeq || controller.signal.aborted || error?.name === 'AbortError') return;
      status.textContent = error?.name === 'TimeoutError'
        ? 'The royalty-free library took too long. Try again or upload your own MP3/WAV.'
        : (error?.message || 'The royalty-free library is unavailable. Upload your own MP3/WAV instead.');
    } finally {
      if (mySeq === searchSeq && cancelBtn) cancelBtn.hidden = true;
    }
  }

  // The royalty-free library can search by artist; previews take one combined query.
  function syncMusicSearchFields() {
    const library = $('.music-length').value === 'library';
    // Instagram clears its own songs, so only recordings put in the export need this confirmation.
    $('.music-rights-row').hidden = $('.music-length').value === 'instagram';
    $('.music-search-grid').classList.toggle('with-artist', library);
    $('.music-field-artist').hidden = !library;
    $('.music-query-label').textContent = library ? 'Song, mood or genre' : 'Song or artist';
    $('.lucida-query').placeholder = library ? 'Song name, or “upbeat”, “lofi”…' : 'Search a song or artist';
    return library;
  }

  // Instagram adds these when it posts the Reel. They are never downloaded or mixed into the export.
  async function runInstagramSearch(explicitQuery, explicitArtist) {
    const status = $('.lucida-status');
    const cancelBtn = $('.lucida-cancel');
    syncMusicSearchFields();
    if (typeof explicitQuery === 'string' && explicitQuery.trim()) $('.lucida-query').value = `${explicitQuery} ${explicitArtist}`.trim().slice(0, 100);
    const query = $('.lucida-query').value.trim();
    const mySeq = searchSeq;
    const controller = searchController = new AbortController();
    if (cancelBtn) cancelBtn.hidden = false;
    status.textContent = query ? `Searching Instagram for “${query}”…` : 'Loading what’s trending on Instagram…';
    try {
      const songs = await searchSongs(query, {signal:controller.signal});
      if (mySeq !== searchSeq) return;
      status.textContent = showSongs($('.lucida-results'), query, songs);
    } catch (error) {
      if (mySeq === searchSeq && !controller.signal.aborted) status.textContent = error.message;
    } finally {
      if (mySeq === searchSeq) {
        searchController = null;
        if (cancelBtn) cancelBtn.hidden = true;
      }
    }
  }

  function syncInstagramSongs() {
    const option = $('.music-length option[value="instagram"]');
    const available = songsAvailable();
    option.hidden = option.disabled = !available;
    if (!available && $('.music-length').value === 'instagram') {
      $('.music-length').value = 'preview';
      $('.lucida-results').replaceChildren();
      syncMusicSearchFields();
    }
    const song = available ? chosenSong() : null;
    const note = $('.instagram-song-note');
    note.hidden = !song;
    note.textContent = song ? `Instagram will add ${songName(song)} when you post from Insights → Connections → Publish a Reel. You won’t hear it in the preview or the downloaded MP4.` : '';
  }
  document.addEventListener('cutline-explorer-state', syncInstagramSongs);
  document.addEventListener('cutline-instagram-song', syncInstagramSongs);

  async function runMusicSearch(explicitQuery = null, explicitArtist = '') {
    const status = $('.lucida-status');
    const results = $('.lucida-results');
    const cancelBtn = $('.lucida-cancel');
    await cancelActiveMusicSearch(false);
    results.replaceChildren();
    if ($('.music-length').value === 'instagram') return runInstagramSearch(explicitQuery, explicitArtist);
    if (!real() || !Number.isFinite(state.duration) || state.duration < 3 || state.duration > 180) {
      status.textContent = 'Upload and analyze a Reel between 3 seconds and 3 minutes first.';
      return;
    }
    const telemetry = summarizeTelemetry(state);
    const brief = buildMusicBrief({
      niche: document.getElementById('niche')?.value || '',
      goal: document.getElementById('goal')?.value || '',
      cutsPer10Seconds: telemetry?.cutsPer10Seconds ?? null,
      audioStatus: state.audioStatus || 'unknown',
      duration: state.duration,
    });
    // Full songs come from the royalty-free library; popular songs are 30-second
    // previews from Deezer/iTunes. The old Lucida full-song route is retired.
    const fullTrack = false;
    const useLibrary = syncMusicSearchFields();
    if (typeof explicitQuery === 'string' && explicitQuery.trim()) {
      const combined = useLibrary ? explicitQuery : `${explicitQuery} ${explicitArtist}`;
      $('.lucida-query').value = combined.trim().slice(0, 100);
      $('.music-artist').value = useLibrary ? explicitArtist.trim().slice(0, 100) : '';
    }
    const artist = useLibrary ? $('.music-artist').value.trim() : '';
    const query = $('.lucida-query').value.trim() || (artist ? '' : brief.searchTopic);
    $('.lucida-query').value = query;
    if (useLibrary) return runLibrarySearch(query, artist);

    const mySeq = searchSeq;
    const controller = new AbortController();
    searchController = controller;
    if (cancelBtn) cancelBtn.hidden = false;
    status.textContent = fullTrack
      ? `Searching for full “${query}”…`
      : `Searching fast previews for “${query}”…`;

    const requestSignal = typeof AbortSignal.any === 'function'
      ? AbortSignal.any([controller.signal, AbortSignal.timeout(18000)])
      : controller.signal;

    try {
      const auth = await vault.auth();
      if (mySeq !== searchSeq || controller.signal.aborted) return;
      const response = await fetch('/api/music', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: auth},
        body: JSON.stringify({action: 'search', query, service: 'deezer', fullTrack}),
        signal: requestSignal,
      });
      let data = await response.json();
      if (mySeq !== searchSeq || controller.signal.aborted) return;
      if (!response.ok) throw Error(data.error || 'Music search is unavailable.');
      if (data.jobId) {
        activeSearchJobId = data.jobId;
        data = await waitForMusicSearch({
          jobId: data.jobId,
          auth,
          signal: controller.signal,
          intervalMs: fullTrack ? 900 : 450,
          timeoutMs: fullTrack ? 28000 : 18000,
          onProgress: elapsed => {
            if (mySeq !== searchSeq || controller.signal.aborted) return;
            if (elapsed >= 9000) status.textContent = `Still searching for “${query}” — click Cancel or pick another song anytime…`;
          },
        });
      }
      if (mySeq !== searchSeq || controller.signal.aborted) return;
      activeSearchJobId = null;
      status.textContent = data.tracks?.length
        ? `${data.tracks.length} tracks found. Choose one to add to your Reel.`
        : 'No previews found. Try another search, switch to Full songs · royalty-free, or upload your own MP3/WAV.';
      for (const track of data.tracks || []) {
        const row = document.createElement('div'); row.className = 'lucida-track';
        const name = document.createElement('span'); name.textContent = (track.artist ? `${track.title} · ${track.artist}` : track.title) + (track.previewOnly ? ' · short preview' : '');
        const use = document.createElement('button'); use.type = 'button'; use.className = 'button'; use.textContent = track.previewOnly ? 'Use short preview' : 'Use song';
        use.onclick = async () => {
          if (!$('.music-rights').checked) { status.textContent = 'Confirm your rights to use this recording before adding it.'; return; }
          await cancelActiveMusicSearch(false);
          const prepController = new AbortController();
          const prepSeq = searchSeq;
          searchController = prepController;
          if (cancelBtn) cancelBtn.hidden = false;
          use.disabled = true; status.textContent = `Preparing “${track.title}” for this Reel…`;
          try {
            const auth = await vault.auth();
            if (prepSeq !== searchSeq || prepController.signal.aborted) return;
            if (fullTrack && track.previewOnly) throw Error('Only a short preview is available. Choose another source or upload the full song.');
            if (track.previewUrl) {
              await streamPreviewTrack(track, auth);
              status.textContent = 'Short preview added. Choose a song section above, preview your Reel, or upload your full audio file.';
              return;
            }
            const prepared = await fetch('/api/music', {
              method: 'POST',
              headers: {'Content-Type': 'application/json', Authorization: auth},
              body: JSON.stringify({
                action: 'prepare',
                id: track.id,
                ...(track.url ? {url: track.url, title: track.title, artist: track.artist} : {}),
                duration: state.duration,
                fullTrack,
              }),
              signal: typeof AbortSignal.any === 'function'
                ? AbortSignal.any([prepController.signal, AbortSignal.timeout(20000)])
                : prepController.signal,
            });
            const job = await prepared.json();
            if (prepSeq !== searchSeq || prepController.signal.aborted) return;
            if (!prepared.ok) throw Error(job.error || 'Could not prepare this track.');
            activeSearchJobId = job.jobId;
            const info = await waitForMusicPreparation({
              jobId: job.jobId,
              auth,
              signal: prepController.signal,
              intervalMs: fullTrack ? 1400 : 900,
              timeoutMs: fullTrack ? 215000 : 65000,
              onProgress: (elapsed, stage) => {
                if (prepSeq !== searchSeq || prepController.signal.aborted) return;
                const secs = Math.floor(elapsed / 1000);
                const stageLabels = {
                  connecting: 'connecting to music source',
                  loading: 'opening track page',
                  retrying: 'this source failed, trying another one',
                  downloading: 'downloading audio',
                  converting: 'converting full MP3',
                };
                if (stage && stageLabels[stage]) {
                  status.textContent = `Preparing “${track.title}” — ${stageLabels[stage]} (${secs}s, click Cancel anytime)…`;
                } else if (elapsed >= 10000) {
                  status.textContent = `Still preparing “${track.title}” (${secs}s, click Cancel anytime)…`;
                }
              },
            });
            if (prepSeq !== searchSeq || prepController.signal.aborted) return;
            activeSearchJobId = null;
            if (fullTrack && info.previewOnly) throw Error('The source returned a short preview instead of the full song. It has not been added.');
            const audio = await fetch(info.downloadUrl, {cache: 'no-store', signal: AbortSignal.timeout(30000)});
            if (!audio.ok || !audio.headers.get('content-type')?.startsWith('audio/')) throw Error('Prepared audio was unavailable. Search again or upload an MP3/WAV below.');
            const blob = await audio.blob();
            if (!blob.size || blob.size > (fullTrack ? 25_000_000 : 5_000_000)) throw Error('Prepared audio was too large.');
            const file = new File([blob], `${(info.title || 'cutline-music').replace(/[^a-z0-9 -]/gi, '').slice(0, 80)}.mp3`, {type: 'audio/mpeg'});
            setMusicFile(file, (info.artist ? `${info.title} · ${info.artist}` : info.title) + (info.previewOnly ? ' · short preview' : ''));
            status.textContent = info.previewOnly
              ? 'Short preview added. Preview the Reel and choose a section within this excerpt, or upload your full audio file.'
              : 'Track added. Preview the Reel, choose a section, adjust volumes, then export.';
          } catch (error) {
            if (prepSeq !== searchSeq || prepController.signal.aborted || error?.aborted || error?.name === 'AbortError') return;
            if (activeSearchJobId) {
              const timedOutJob = activeSearchJobId;
              activeSearchJobId = null;
              vault.auth().then(a => fetch('/api/music', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: a}, body: JSON.stringify({action: 'cancel', jobId: timedOutJob})})).catch(() => {});
            }
            if (fullTrack) {
              status.replaceChildren(document.createTextNode((error.message || 'Full song unavailable. Try another source or upload your audio.') + ' '));
              const prevBtn = document.createElement('button');
              prevBtn.type = 'button'; prevBtn.className = 'button';
              prevBtn.textContent = 'Short previews (<1s, instant)';
              prevBtn.onclick = () => { $('.music-length').value = 'preview'; runMusicSearch(query); };
              status.append(prevBtn);
              return;
            }
            try {
              const auth = await vault.auth();
              const fbRes = await fetch('/api/music', {
                method: 'POST',
                headers: {'Content-Type': 'application/json', Authorization: auth},
                body: JSON.stringify({action: 'fastFallback', query: [track.title, track.artist].filter(Boolean).join(' ')}),
                signal: AbortSignal.timeout(8000),
              });
              const fbData = await fbRes.json().catch(() => ({}));
              const alt = fbData?.tracks?.find(t => t.previewUrl);
              if (fbRes.ok && alt) {
                await streamPreviewTrack(alt, auth);
                status.textContent = `Loaded fast catalog preview for “${alt.title}” (Lucida could not deliver the full file). Choose a section above or upload your own MP3/WAV.`;
                return;
              }
            } catch { /* Fall through to studio bed suggestion */ }
            const msg = error?.name === 'TimeoutError' || /signal timed out/i.test(error?.message || '')
              ? 'Music source timed out. Load an instant Studio Beat Bed above or upload an MP3/WAV below.'
              : (error?.message || 'Could not add this track. Load an instant Studio Beat Bed above or upload an MP3/WAV below.');
            status.textContent = msg;
          } finally {
            use.disabled = false;
            if (prepSeq === searchSeq && cancelBtn) cancelBtn.hidden = true;
          }
        };
        row.append(name, use); results.append(row);
      }
    } catch (error) {
      if (mySeq !== searchSeq || controller.signal.aborted || error?.aborted || error?.name === 'AbortError') return;
      if (activeSearchJobId) {
        const timedOutJob = activeSearchJobId;
        activeSearchJobId = null;
        vault.auth().then(a => fetch('/api/music', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: a}, body: JSON.stringify({action: 'cancel', jobId: timedOutJob})})).catch(() => {});
      }
      const errText = error?.name === 'TimeoutError'
        ? 'Music search took too long.'
        : (error.message || 'Music search is unavailable.');
      status.replaceChildren(document.createTextNode(errText + ' '));
      if (fullTrack) {
        const scBtn = document.createElement('button');
        scBtn.type = 'button'; scBtn.className = 'button';
        scBtn.textContent = 'Try SoundCloud';
        scBtn.onclick = () => { runMusicSearch(query); };
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button'; prevBtn.className = 'button';
        prevBtn.textContent = 'Short previews (<1s, instant)';
        prevBtn.onclick = () => { $('.music-length').value = 'preview'; runMusicSearch(query); };
        status.append(scBtn, document.createTextNode(' '), prevBtn);
      }
    } finally {
      if (mySeq === searchSeq && cancelBtn) cancelBtn.hidden = true;
    }
  }

  $('.music-recommend').onclick = async () => {
    const button = $('.music-recommend'), host = $('.music-recommendations');
    if (!real()) { host.textContent = 'Upload a video first so recommendations fit your clip.'; return; }
    const source = state.file; button.disabled = true; host.textContent = 'Finding music that fits your video…';
    try {
      let frame;
      if (video.readyState >= 2) { const canvas = document.createElement('canvas'); canvas.width = 384; canvas.height = Math.max(1, Math.round(384 * video.videoHeight / video.videoWidth)); canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height); frame = canvas.toDataURL('image/jpeg', .5); if (frame.length > 120000) frame = undefined; }
      const transport = await resolveAiTransport();
      const result = await recommendSongs({...transport, context: {topic: document.getElementById('niche')?.value, goal: document.getElementById('goal')?.value, mood: $('.music-mood').value,
        transcript: cues.map(c => c.text).join(' ').slice(0, 6000), transcriptMayContainErrors: true, telemetry: summarizeTelemetry(state), duration: state.duration, audioStatus: state.audioStatus}, frame, signal: AbortSignal.timeout(30000)});
      if (state.file !== source) { host.textContent = 'Your video changed. Request fresh suggestions.'; return; }
      host.replaceChildren(); const summary = document.createElement('p'); summary.textContent = result.summary; host.append(summary);
      for (const song of result.songs) {
        const row = document.createElement('div'); row.className = 'lucida-track';
        const text = document.createElement('p'); text.textContent = `${song.title} — ${song.artist}. ${song.reason}`;
        const search = document.createElement('button'); search.type = 'button'; search.className = 'button'; search.textContent = 'Find this song';
        search.onclick = () => runMusicSearch(song.title, song.artist);
        row.append(text, search); host.append(row);
      }
    } catch (error) { host.textContent = error.message || 'Could not suggest songs. Try again.'; } finally { button.disabled = false; }
  };

  $('.lucida-search')?.addEventListener('click', () => runMusicSearch());
  $('.lucida-cancel')?.addEventListener('click', () => cancelActiveMusicSearch(true));
  for (const input of [$('.lucida-query'), $('.music-artist')]) {
    input?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runMusicSearch(); } });
  }
  const handleMusicFilterChange = () => {
    const results = $('.lucida-results');
    const status = $('.lucida-status');
    if (results) results.replaceChildren();
    const library = syncMusicSearchFields();
    if ($('.music-length').value === 'instagram' || $('.lucida-query')?.value.trim() || (library && $('.music-artist').value.trim())) {
      runMusicSearch();
    } else if (status) {
      status.textContent = library
        ? 'Search royalty-free full songs by song name, artist, or a mood such as “upbeat summer”.'
        : 'Search a song for instant short previews.';
    }
  };
  $('.music-length')?.addEventListener('change', handleMusicFilterChange);
  $('.music-export').onclick = () => {
    const target = $('.encode');
    if (target.disabled) $('.music-trending-list').textContent = 'Load a video and review it to enable export.';
    else target.focus();
    target.scrollIntoView({block:'center'});
  };
  $('.find-ig-music')?.addEventListener('click', async () => {
    const list = $('.music-trending-list');
    const btn = $('.find-ig-music');
    if (songsAvailable()) {
      $('.music-length').value = 'instagram';
      $('.music-length').scrollIntoView({block:'center'});
      runMusicSearch();
      return;
    }
    $('.music-handoff').hidden = false;
    const owner = vault?.owner || 'local';
    const searchKey = document.querySelector('#reel-benchmark-form [name="searchKey"]')?.value.trim() || readAccountKeys(owner).socialkitKey || '';
    if (!searchKey || !vault) {
      list.textContent = 'Connect Instagram in Insights to search its songs here, or finish the soundtrack in the Instagram app.';
      return;
    }
    const telemetry = summarizeTelemetry(state);
    const brief = buildMusicBrief({
      niche: document.getElementById('niche')?.value || '',
      goal: document.getElementById('goal')?.value || '',
      cutsPer10Seconds: telemetry?.cutsPer10Seconds ?? null,
      audioStatus: state.audioStatus || 'unknown',
      duration: state.duration,
    });
    btn.disabled = true;
    list.textContent = `Searching trending Instagram Reels for “${brief.searchTopic}”…`;
    try {
      const auth = await vault.auth();
      const res = await fetch('/api/instagram/public-reels', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: auth},
        body: JSON.stringify({query: brief.searchTopic, searchKey}),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error || 'Could not load trending Reels.');
      const sounds = extractTrendingSounds(data.reels);
      list.replaceChildren();
      if (sounds.length) {
        for (const s of sounds.slice(0, 6)) {
          const row = document.createElement('p');
          row.className = 'small';
          const link = document.createElement('a');
          link.href = s.reelUrl; link.target = '_blank'; link.rel = 'noopener';
          link.textContent = `${s.title}${s.artist ? ' — ' + s.artist : ''}`;
          row.append(link, document.createTextNode(` · ${(s.views ?? 0).toLocaleString()} views (@${s.username || 'creator'})`));
          list.append(row);
        }
      } else if (data.reels?.length) {
        const note = document.createElement('p');
        note.className = 'small';
        note.textContent = `Found ${data.reels.length} trending Reels for “${brief.searchTopic}” (tap to open & save their audio in IG): `;
        list.append(note);
        for (const r of data.reels.slice(0, 4)) {
          const link = document.createElement('a');
          link.href = r.url; link.target = '_blank'; link.rel = 'noopener';
          link.className = 'button';
          link.textContent = `@${r.username || 'reel'} (${(r.views ?? 0).toLocaleString()} views)`;
          list.append(link);
        }
      } else {
        list.textContent = `No public Reels matched “${brief.searchTopic}”. Try refining your Creator niche.`;
      }
    } catch (error) {
      list.textContent = error.message || 'Could not search trending IG sounds.';
    } finally {
      btn.disabled = false;
    }
  });
  $('.test-music')?.addEventListener('click', () => {
    if (!musicAudio || !real()) return;
    musicStartBlocked = false;
    musicHoldOff = false;
    updateMusicBadges();
    syncMusicState();
    if (!video.paused) stop();
    else preview('Previewing your Reel with music.',0);
  });
  $('.music-file')?.addEventListener('change', event => {
    const file = event.currentTarget.files?.[0];
    setMusicFile(file);
  });
  $('.music-volume')?.addEventListener('input', event => {
    $('.music-volume-out').textContent = volumePercent(event.currentTarget.value);
    syncMusicState();
  });
  $('.voice-volume')?.addEventListener('input', event => {
    $('.voice-volume-out').textContent = volumePercent(event.currentTarget.value);
    syncMusicState();
  });
  async function removeMusicAndUpdateDraft() {
    if (!musicFile) return;
    const key = real() ? draftKey() : null;
    recordHistory('Remove music');
    dropMusic();
    if (!key) { message('Background music removed.'); return; }
    try {
      const saved = await loadEditDraft(key);
      if (saved?.snapshot?.musicFile && real() && draftKey() === key && !musicFile) {
        await saveEditDraft(key, captureSnapshot());
        message('Background music removed from this video and its saved edit.');
        return;
      }
    } catch { /* Keep the in-session removal even if IndexedDB fails. */ }
    message('Background music removed.');
  }
  $('.clear-music')?.addEventListener('click', () => { void removeMusicAndUpdateDraft(); });
  $('.music-restored-remove')?.addEventListener('click', () => { void removeMusicAndUpdateDraft(); });
  $('.music-restored-play')?.addEventListener('click', () => {
    if (!musicAudio || !real()) return;
    musicHoldOff = false;
    musicStartBlocked = false;
    updateMusicBadges();
    syncMusicState();
    syncMusicToVideo(true);
    message(`Background track enabled: ${musicLabel || musicFile?.name || 'song'}.`);
  });
  // Stops and forgets the background track. Each source video keeps its own
  // music: a new clip starts silent, and a restored edit keeps it paused until you choose Play song.
  function dropMusic() {
    musicRevision++;
    musicAudio?.pause();
    previewVolume.remove(musicAudio);
    if (musicUrl) URL.revokeObjectURL(musicUrl);
    musicStartPending = false;
    musicStartBlocked = false;
    musicHoldOff = false;
    musicFile = null; musicAudio = null; musicUrl = null; musicLabel = ''; musicOffset = 0; musicDuration = 0; musicBars = [];
    if ($('.music-window-panel')) $('.music-window-panel').hidden = true;
    showMusicCredit('');
    if ($('.music-file')) $('.music-file').value = '';
    updateMusicBadges();
    if ($('.test-music')) { $('.test-music').disabled = true; $('.test-music').textContent = 'Preview Reel with music'; }
    if ($('.clear-music')) $('.clear-music').disabled = true;
    syncMusicState();
  }
  video.addEventListener('play', () => {
    updatePlayerBar();
    musicStartBlocked = false;
    syncMusicState();
    syncMusicToVideo(true);
    if ($('.test-music') && musicAudio && !musicHoldOff) $('.test-music').textContent = 'Stop preview';
  });
  video.addEventListener('pause', () => { musicAudio?.pause(); updatePlayerBar(); if ($('.test-music')) $('.test-music').textContent = 'Preview Reel with music'; });
  video.addEventListener('ended', () => { musicAudio?.pause(); updatePlayerBar(); });
  video.addEventListener('seeking', () => syncMusicToVideo(true));
  video.addEventListener('timeupdate',()=>{
    updatePlayerBar();
    syncMusicToVideo();
    $('.scrub').value=String(video.currentTime);$('.position').textContent=video.currentTime.toFixed(2)+'s';charts();
  });
  $('.cancel').onclick=()=>{generation++;ffmpeg?.terminate();ffmpeg=null;exporting=false;$('.cancel').disabled=true;message('Export cancelled.');summary()};
  $('.encode').onclick=()=>encode(false);
  $('.pack').onclick=()=>encode(true);
  async function encode(pack, returnBytes=false, overrideSnapshot=null){
    if(!real()||exporting)return;
    if(returnBytes && !state.audio && state.audioStatus==='unverified')throw Error('Audio could not be verified. Export this clip individually.');
    if(!returnBytes && !state.audio&&state.audioStatus!=='no-track'&&!confirm('Audio could not be decoded. Export a silent MP4?'))return;
    const exportSnapshot = overrideSnapshot ? structuredClone(overrideSnapshot) : structuredClone(captureSnapshot());
    const activeCuts = exportSnapshot.cuts || cuts;
    const activeCues = exportSnapshot.cues || cues;
    if(activeCues.some(c=>!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end<=c.start||c.end>state.duration||!c.text.trim())) {
      if (returnBytes) throw Error('Invalid captions in version snapshot.');
      return message('Give each caption text and a valid start and end time before exporting.');
    }
    const exportVersionId = overrideSnapshot ? null : versionLibrary.matchSnapshot(exportSnapshot), exportSourceKey = draftKey();
    const exportAudio = Boolean(state.audio), exportLogo = logo;
    const {width: exportWidth, height: exportHeight} = reelFrame();
    const soundtrack = overrideSnapshot ? (overrideSnapshot.musicFile ?? null) : musicFile;
    const exportMusicDuration = soundtrack === musicFile ? (musicDuration || (Number.isFinite(musicAudio?.duration) ? musicAudio.duration : 0)) : 0;
    const ordered=activeCues.sort((a,b)=>a.start-b.start);
    if(ordered.some((c,i)=>i>0&&ordered[i-1].end>c.start)) {
      if (returnBytes) throw Error('Overlapping caption times in version snapshot.');
      return message('Adjust overlapping caption times before exporting.');
    }
    if (!returnBytes) $('.save-draft').click();
    const credit = overrideSnapshot ? (exportSnapshot.musicCredit || '') : musicCredit;
    const copy = [exportSnapshot.postCopy ?? $('.post-copy').value, credit].filter(Boolean).join('\n\n');
    const exportStyle = sanitizeStyle({...(exportSnapshot.captionStyle || captionStyle), color: exportSnapshot.captionColor ?? captionStyle.color}, CAPTION_PRESETS.clean);
    const burn = typeof exportSnapshot.burn === 'boolean' ? exportSnapshot.burn : $('.burn').checked;
    stop();const segments=retainedSegments(state.duration,activeCuts);if(!segments.length)return;
    const file=state.file, originalDuration=state.duration, version=++generation;exporting=true;summary();$('.cancel').disabled=false;
    try {
      message('Loading local video encoder…');
      const {FFmpeg}=await import('./vendor/ffmpeg/index.js');
      if(version!==generation)return;
      const encoder=new FFmpeg();ffmpeg=encoder;
      encoder.on('progress',({progress})=>{if(version===generation)message(`Encoding MP4 locally… ${Math.min(99,Math.max(0,Math.round(progress*100)))}%`)});
      let startupTimer;
      try {
        await Promise.race([
          encoder.load({coreURL:new URL('./vendor/core/ffmpeg-core.js',import.meta.url).href,wasmURL:new URL('./vendor/core/ffmpeg-core.wasm',import.meta.url).href}),
          new Promise((_,reject)=>{startupTimer=setTimeout(()=>reject(new Error('Encoder startup timed out. Retry export.')),30000)})
        ]);
      } finally {clearTimeout(startupTimer)}
      await encoder.writeFile('input',new Uint8Array(await file.arrayBuffer()));
      const speed=Number(exportSnapshot.speed);
      const audio=exportAudioFilter(segments,speed);
      const subtitles=editedCaptions(ordered,segments).map(c=>speed===1?c:{...c,start:c.start/speed,end:c.end/speed,words:c.words?.map(w=>({...w,start:w.start/speed,end:w.end/speed}))});
      const base=['-i','input'];
      let filter=exportFilter(segments,speed,exportSnapshot.cameraAngles,{width:video.videoWidth,height:video.videoHeight}), output='outv';
      let nextInputIndex = 1;
      if(burn&&subtitles.length&&isFancy(exportStyle)){
        // Animated looks: libass draws the same .ass file the preview used, with Cutline's bundled fonts.
        await encoder.createDir('/fonts').catch(()=>{});
        for(const font of new Set(Object.values(FANCY_FONTS).map(f=>f.file))){
          const response=await fetch(new URL(font,import.meta.url));
          if(!response.ok)throw Error('Could not load the caption font.');
          await encoder.writeFile('/fonts/'+font.split('/').pop(),new Uint8Array(await response.arrayBuffer()));
        }
        await encoder.writeFile('captions.ass',fancyAssFile(subtitles,exportStyle,exportWidth,exportHeight));
        filter+=';['+output+']subtitles=filename=captions.ass:fontsdir=/fonts[captioned]';
        output='captioned';
      }
      else if(burn&&subtitles.length){
        // One image per caption state (line, or line with the spoken word lit), played as a
        // timed image stream so memory stays at one frame however many words there are.
        const states=captionStates(subtitles,exportStyle);
        const names=[];
        await encoder.writeFile('caption-blank.png',await png(captionStateImage({words:[]},exportStyle,exportWidth,exportHeight)));
        for(const [i,item] of states.entries()){
          if(version!==generation)return;
          names.push('caption-'+i+'.png');
          await encoder.writeFile(names[i],await png(captionStateImage(item,exportStyle,exportWidth,exportHeight)));
        }
        await encoder.writeFile('captions.txt',captionOverlayList(states,names,'caption-blank.png'));
        base.push('-f','concat','-safe','0','-i','captions.txt');
        filter+=';['+(nextInputIndex++)+':v]format=rgba,setpts=PTS-STARTPTS[captionstream];['+output+'][captionstream]overlay=eof_action=pass:repeatlast=0[captioned]';
        output='captioned';
      }
      if(exportLogo){
        const stamp=document.createElement('canvas');stamp.width=Math.max(1,Math.round(exportWidth*.15));
        stamp.height=Math.max(1,Math.round(stamp.width*exportLogo.height/exportLogo.width));
        stamp.getContext('2d').drawImage(exportLogo,0,0,stamp.width,stamp.height);
        await encoder.writeFile('logo.png',await png(stamp));base.push('-i','logo.png');
        filter+=';['+output+']['+(nextInputIndex++)+':v]overlay=x=main_w*0.05:y=main_h*0.05[branded]';output='branded';
      }
      const voiceVol = volumeGain(exportSnapshot.voiceVolume);
      const musicVol = volumeGain(exportSnapshot.musicVolume);
      const editedDuration = Math.max(0.1, segments.reduce((sum, s) => sum + s.end - s.start, 0) / speed);
      if (soundtrack) {
        const musicExt = (soundtrack.name.split('.').pop() || 'wav').toLowerCase().replace(/[^a-z0-9]/g, '') || 'wav';
        const musicFileName = `music.${musicExt}`;
        await encoder.writeFile(musicFileName, new Uint8Array(await soundtrack.arrayBuffer()));
        base.push('-i', musicFileName);
        const musicIdx = nextInputIndex++;
        const musicTrackDur = exportMusicDuration;
        if (exportAudio && voiceVol > 0) {
          const musicTrim = musicAudioTrimFilter({
            musicIdx,
            offset: exportSnapshot.musicOffset,
            reelDuration: editedDuration,
            trackDuration: musicTrackDur,
            volume: musicVol,
            outputLabel: 'ma',
          });
          filter += `;${audio};[outa]volume=${voiceVol.toFixed(3)}[va];${musicTrim};[va][ma]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[mixeda]`;
          base.push('-filter_complex', filter, '-map', '[' + output + ']', '-map', '[mixeda]', '-c:a', 'aac');
        } else {
          const musicTrim = musicAudioTrimFilter({
            musicIdx,
            offset: exportSnapshot.musicOffset,
            reelDuration: editedDuration,
            trackDuration: musicTrackDur,
            volume: musicVol,
            outputLabel: 'mixeda',
          });
          filter += `;${musicTrim}`;
          base.push('-filter_complex', filter, '-map', '[' + output + ']', '-map', '[mixeda]', '-c:a', 'aac');
        }
      } else {
        base.push('-filter_complex',filter+(exportAudio?';'+audio+`;[outa]volume=${voiceVol}[voiceout]`:''),'-map','['+output+']');
        if(exportAudio)base.push('-map','[voiceout]','-c:a','aac');
      }
      const result=await encoder.exec([...base,...(credit ? ['-metadata', 'comment=' + credit] : []),'-t',String(editedDuration),'-c:v','libx264','-preset','ultrafast','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart','output.mp4']);
      if(result!==0)throw Error('The encoder could not export this file.');
      const data=await encoder.readFile('output.mp4');if(version!==generation)return;
      let payload=data;
      if(pack){
        const cover=document.createElement('canvas');cover.width=video.videoWidth;cover.height=video.videoHeight;
        cover.getContext('2d').drawImage(video,0,0);
        payload=makePack(data,await png(state.cover?document.querySelector('#reel-canvas'):cover),subtitles,copy,(isFancy(exportStyle)?fancyAssFile:assFile)(subtitles,exportStyle,exportWidth,exportHeight));
      }
      if(version!==generation)return;
      if(returnBytes)return payload;
      let outputHash = '';
      try {
        const hash = await crypto.subtle.digest('SHA-256', data);
        outputHash = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
      } catch {}
      document.dispatchEvent(new CustomEvent('cutline-publish-export', {
        detail: {file:new File([data], 'cutline-edited.mp4', {type:'video/mp4'}), caption:copy, outputHash},
      }));
      const url=URL.createObjectURL(new Blob([payload],{type:pack?'application/zip':'video/mp4'}));const link=document.createElement('a');link.href=url;link.download=pack?'cutline-posting-pack.zip':'cutline-edited.mp4';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
      const trimmed=originalDuration-segments.reduce((sum,s)=>sum+s.end-s.start,0);
      countFinished('export',{files:[file],secondsTrimmed:trimmed>.05?trimmed:0});
      message(soundtrack?'Edited MP4 with background music exported. Review it before publishing.':state.audio?'Edited MP4 exported. Review it before publishing.':state.audioStatus==='no-track'?'Video-only MP4 exported.':'Edited MP4 exported without audio because audio decoding was unavailable.');
      if (outputHash) {
        if (version === generation && state.file === file) {
          await versionLibrary.recordExport(exportVersionId, outputHash, exportSourceKey);
          const edit = normalizePublishedEdit({duration: originalDuration, segments, outputHash});
          if (edit) document.dispatchEvent(new CustomEvent('cutline-edit-exported', {detail: edit}));
        }
      } else if (version === generation) {
        message('MP4 exported. The export receipt was unavailable for tracking.');
      }
    } catch(error) {if(returnBytes)throw error;if(version===generation)message('Export failed: '+error.message)}
    finally {if(version===generation){ffmpeg?.terminate();ffmpeg=null;exporting=false;$('.cancel').disabled=true;summary()}}
  };
  function trimQuietPauses(directives = {}) {
    if (!real() || exporting) return null;
    const selected = state.audioStatus === 'audible' ? selectQuietCuts({
      cuts, duration:state.duration, silent:state.audio?.silent || [], frames:state.frames,
      removalFraction:directives.cutBudgetFraction, protectedRanges:getProtectedRanges(),
    }) : [];
    if (selected.length) {
      recordHistory('Trim quiet pauses');
      stop();
      for (const index of selected) cuts[index].enabled = true;
      render();
    }
    const removed = selected.reduce((sum,index)=>sum + cuts[index].end - cuts[index].start,0);
    return {appliedCuts:selected.length, removed};

  }

  async function applyStressTestEdit(directives = {}) {
    if (!real() || exporting) return null;
    recordHistory('Automate full edit');
    const source = state.file;
    let revision = editRevision;
    const niche = document.getElementById('niche')?.value || '';
    const goal = document.getElementById('goal')?.value || '';
    const seriesNotes = document.getElementById('canon-input')?.value || '';
    const dur = Number.isFinite(state.duration) && state.duration > 0 ? state.duration : 18;

    // 1. Captions generation & appropriateness verification FIRST so spoken speech is protected from auto-cuts
    let verified = null;
    let captionsSkipped = false;
    if (directives.generateCaptions && real() && state.audioStatus === 'audible' && !cues.length) {
      verified = await runTranscribeAndVerify(true);
      if (source !== state.file) return null;
      if (!verified) captionsSkipped = true;
      revision = editRevision;
    }
    if (directives.generateCaptions && cues.length && !verified) {
      verified = await verifyCaptionsWithGemini({cues, niche, goal, seriesNotes});
      if (source !== state.file || revision !== editRevision) return null;
      // Checked captions keep their word timings; only hand-typed lines are re-split.
      if (!cues.some(c => c.words?.length)) cues = verified.cues;
    }
    if ($('.caption-color') && directives.captionColor) { $('.caption-color').value = directives.captionColor; captionStyle = {...captionStyle, color: directives.captionColor}; }
    if (!$('.post-copy').value.trim()) {
      $('.post-copy').value = verified?.postCopy || buildFallbackPostCopy({niche, goal, seriesNotes, cues});
    }

    // 2. Clipping & pacing speed (respecting protected spoken captions & keep-phrases!)
    let appliedCuts = 0;
    if (cuts.length && directives.applyCuts !== false) {
      const selected = state.audioStatus === 'audible' ? selectQuietCuts({cuts, duration:dur, silent:state.audio?.silent || [], frames:state.frames, removalFraction:directives.cutBudgetFraction || 0.25, protectedRanges:getProtectedRanges()}) : [];
      for (const index of selected) cuts[index].enabled = true;
      appliedCuts = selected.length;
    }
    if ($('.speed') && directives.speed) {
      $('.speed').value = String(directives.speed);
      previousSpeed = $('.speed').value;
      video.playbackRate = playbackSpeed();
    }

    // 3. Sentence/emotion-aware 9:16 camera angles (LLM with caption cues, or local fallback)
    const keepPhrases = ($('.keep-phrases')?.value || '').split(',').map(s => s.trim()).filter(Boolean);
    const longestStatic = summarizeTelemetry(state)?.longestStaticSeconds ?? 3.5;
    if (cues.length) {
      const transport = await resolveAiTransport();
      const planned = await recommendCameraAnglesWithLlm({
        duration: dur,
        cues,
        segments: retainedSegments(dur, cuts),
        peaks: state.audio?.peaks || [],
        keepPhrases,
        longestStatic,
        niche,
        goal,
        ...transport,
        signal: AbortSignal.timeout(55000),
      });
      if (source !== state.file || revision!==editRevision || exporting) return null;
      if(planned.source.startsWith('llm'))cameraAngles = planned.angles;
      else planned.summary='AI camera analysis was unavailable; your camera spans are unchanged.';
      if ($('.camera-plan-summary')) $('.camera-plan-summary').textContent = planned.summary || '';
    } else {
      if($('.camera-plan-summary'))$('.camera-plan-summary').textContent='Review captions first for sentence-aware AI camera suggestions. Your current spans are unchanged.';
    }
    loadCameraForm(null, -1);
    renderCameraAngles();
    if (cameraAngles.length && $('.camera-panel')) $('.camera-panel').open = true;
    applyCameraPreview(false);

    // 4. Music selection & mix levels
    if ($('.voice-volume') && Number.isFinite(directives.voiceVolume)) {
      $('.voice-volume').value = String(directives.voiceVolume);
      if ($('.voice-volume-out')) $('.voice-volume-out').textContent = volumePercent(directives.voiceVolume);
    }
    if ($('.music-volume') && Number.isFinite(directives.musicVolume)) {
      $('.music-volume').value = String(directives.musicVolume);
      if ($('.music-volume-out')) $('.music-volume-out').textContent = volumePercent(directives.musicVolume);
    }
    renderCaptions();
    render();
    const firstSeg = retainedSegments(state.duration, cuts)[0];
    if (firstSeg && (video.currentTime < firstSeg.start || video.ended)) {
      try { video.currentTime = firstSeg.start; } catch {}
    }
    applyCameraPreview(false);
    previewOverlay();
    updatePlayerBar();
    if (real()) $('.save-draft')?.click();

    const capText = captionsSkipped ? 'captions skipped (check engine)' : `${cues.length} captions`;
    const statusText = `Auto-edited from stress test: ${appliedCuts} cuts · ${playbackSpeed()}× speed · ${cameraAngles.length} camera angles · ${capText}.`;
    if ($('.caption-verify-status')) $('.caption-verify-status').textContent = statusText;
    message(statusText);

    return {
      appliedCuts,
      speed: playbackSpeed(),
      musicLabel: musicLabel || null,
      cameraAnglesCount: cameraAngles.length,
      captionCount: cues.length,
      captionsSkipped,
      verifiedBy: verified?.verifiedBy || 'local',
      appropriate: verified?.appropriate !== false,
    };
  }

  // Brand Desk, a separate site, reviews the edit once config.json names its address.
  fetch('./config.json').then(r => r.json()).then(({brandDeskNetworkUrl: networkUrl}) => {
    if (!networkUrl) return;
    const panel = $('.brand-check');
    brandCheck = mountBrandCheck($('.brand-check-body'), {
      networkUrl,
      edit: () => real() ? {source: state.file, duration: state.duration, cuts, cues, speed: playbackSpeed(), product: sampleProduct?.file === state.file ? sampleProduct : null} : null,
      playhead: () => video.currentTime,
      // The creator chose each of these from the brand's notes, so they may cut speech.
      applyCuts: (brandCuts, label) => {
        const clean = brandCuts.filter(c => Number.isFinite(c.start) && Number.isFinite(c.end) && c.end - c.start >= 0.05);
        if (!clean.length) throw Error('There is nothing to trim there.');
        recordHistory(label);
        stop();
        cuts = [...cuts, ...clean.map(c => ({...c, enabled: true, manual: true}))];
        render();
      },
    });
    panel.hidden = false;
    panel.addEventListener('toggle', () => brandCheck.later());
    brandCheck.later();
  }).catch(error => console.warn('Brand Desk is unavailable', error));

  refresh();
  return {
    /** The bundled sample arrives with its spoken lines and its product moment filled in. */
    useSampleScript: ({lines, product}) => {
      if (!real()) return;
      sampleProduct = {...product, file: state.file};
      if (!cues.length) {
        cues = lines.map(line => ({...line, sampleText: line.text}));
        renderCaptions(); previewOverlay();
      }
      brandCheck?.later();
    },
    trimQuietPauses,
    refresh,
    restoreDraft,
    encodePack:()=>encode(true,true),
    getPlan:()=>({cuts:cuts.map(c=>({...c})),retainedSegments:retainedSegments(state.duration,cuts)}),
    /** Adds the Story structure step's trims as normal, undoable cuts. */
    applyStoryCuts:(storyCuts, label, fixId) => {
      if (!real()) throw Error('Load and analyze your own video first.');
      const clean = (storyCuts || []).map(c => ({start:Math.max(0, Number(c.start)), end:Math.min(state.duration, Number(c.end)), reason:c.reason || 'Story fix', fixId:c.fixId || fixId}))
        .filter(c => Number.isFinite(c.start) && Number.isFinite(c.end) && c.end - c.start >= 0.1);
      if (!clean.length) throw Error('There is nothing to trim there.');
      const hit = clean.map(c => findProtectedOverlap(c, getProtectedRanges().filter(r => !r.story))).find(Boolean);
      if (hit) throw Error(`That would cut "${String(hit.text).slice(0, 30)}". Untick "Protect speech" to allow it.`);
      recordHistory(label || 'Story fix');
      stop();
      const replacing = new Set(clean.map(c => c.fixId));
      cuts = [...cuts.filter(c => !replacing.has(c.storyFix)), ...clean.map(({fixId:id, ...c}) => ({...c, enabled:true, storyFix:id}))];
      render();
      message(`Added from Story structure: ${label || 'story fix'}. Press Play edited version to watch it.`);
      return clean.length;
    },
    applyStressTestEdit,
    previewEditedTimeline:(label)=>preview(label || 'Previewing full edit on Reel.', 0),
    undoLastEdit: performUndo,
    redoLastEdit: performRedo,
    canUndo: () => history.canUndo(),
    getEditorSnapshot:()=>({
      captionCount: cues.length,
      cues: cues.map(c => ({...c})),
      keepPhrases: ($('.keep-phrases')?.value || '').split(',').map(s => s.trim()).filter(Boolean),
      hasMusic: Boolean(musicFile),
      cameraAngleCount: cameraAngles.length,
      appliedCutsCount: cuts.filter(c => c.enabled).length,
      playbackSpeed: playbackSpeed(),
    }),
  };
}
