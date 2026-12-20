// The Story structure step (02 / 05). It reads the clip's measured moments,
// ranks Pattern Atlas's patterns by how close the clip already is, lays the
// ideal beats over where the clip's real moments land, and turns each gap into
// a fix that lands in Review your cuts (undoable) or a payoff-first copy.
import {patterns} from './catalog.js';
import {fetchAtlasPatterns} from './atlas-client.js';
import {measureStory, rankPatterns, findStoryGaps, storyProtectedRanges, reorderedSegments,
  summarizeShapeHistory, simulationInputs, ARC_FOR_PATTERN} from './story-fit.js';
import {readShapeTags, recordShapeExport, guessShapeForReel, tagReelShape, refreshReelOutcome} from './story-learning.js';
import {simulateAudiencePropagation} from './audience-sim.js';
import {assessOpening} from './opening-analysis.js';
import {summarizeTelemetry} from './analyzer.js';
import {exportFilter, exportAudioFilter} from './cut-plan.js';

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const secs = value => `${Number(value).toFixed(1)}s`;
const norm = text => String(text || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();

export function mountStoryStructure({state, editor}) {
  const $ = id => document.getElementById(id);
  const select = $('format-select');
  if (!select || !$('story-rank')) return null;
  let source = 'built-in';
  let lastSig = '';
  let current = null; // {moments, ranked, scored, gaps}
  let reorderUrl = null;
  let encoder = null;
  let pickedFor = null; // the clip the creator (or the assistant) chose a pattern for

  // ---- Live patterns from Pattern Atlas -------------------------------------
  async function askAtlas() {
    const button = $('story-ask-atlas');
    button.disabled = true;
    $('story-source').textContent = 'Asking Pattern Atlas for its patterns…';
    try {
      const {patterns: live, origin} = await fetchAtlasPatterns();
      const keep = select.value;
      patterns.splice(0, patterns.length, ...live);
      select.replaceChildren(...live.map(p => new Option(p.name, p.id)));
      select.value = live.some(p => p.id === keep) ? keep : live[0].id;
      select.dispatchEvent(new CustomEvent('change', {detail: {auto: true}}));
      source = 'live';
      $('story-source').textContent = `Live from Pattern Atlas (${new URL(origin).host}) · ${live.length} patterns · nothing about you was sent.`;
    } catch (error) {
      $('story-source').textContent = `Pattern Atlas did not answer (${error.message || 'no reply'}). Using Cutline’s built-in copy of its patterns.`;
    } finally {
      button.disabled = false;
      update(true);
    }
  }
  $('story-ask-atlas').addEventListener('click', askAtlas);

  // ---- Measure, rank, find gaps ---------------------------------------------
  function speechRanges() {
    const snap = editor.getEditorSnapshot?.() || {};
    return (snap.cues || []).filter(c => Number.isFinite(c.start) && Number.isFinite(c.end))
      .map(c => ({start: c.start, end: c.end, text: c.text || 'a spoken line'}));
  }

  function update(force = false) {
    const snap = editor.getEditorSnapshot?.() || {};
    const moments = measureStory({duration: state.duration, audio: state.audio, frames: state.frames, cues: snap.cues || []});
    const history = summarizeShapeHistory(readShapeTags());
    const ranked = rankPatterns(patterns, moments, history);
    // A new clip starts on its best-fitting pattern until someone picks another.
    if (moments && ranked.length && state.file && pickedFor !== state.file && select.value !== ranked[0].id) {
      select.value = ranked[0].id;
      select.dispatchEvent(new CustomEvent('change', {detail: {auto: true}}));
      return;
    }
    const scored = ranked.find(r => r.id === select.value) || null;
    const storyProtected = storyProtectedRanges(scored, moments);
    const gaps = findStoryGaps(scored, moments, [...speechRanges(), ...storyProtected]);
    const pattern = patterns.find(p => p.id === select.value);
    current = {moments, ranked, scored, gaps, history};
    const reorder = gaps.find(g => g.fix?.type === 'reorder')?.fix || null;
    state.story = pattern ? {
      patternId: pattern.id, patternName: pattern.name, arc: ARC_FOR_PATTERN[pattern.id] || null, source,
      fit: scored?.fit ?? null, gaps: gaps.map(g => g.title), protected: storyProtected, reorder,
      beats: scored?.beats.map(b => ({label: b.label, wantedAt: b.targetSeconds, foundAt: b.foundAt})) || [],
    } : null;
    const sig = JSON.stringify([state.story, ranked.map(r => [r.id, r.fit, r.account?.reels])]);
    if (!force && sig === lastSig) return;
    lastSig = sig;
    render();
    document.dispatchEvent(new CustomEvent('cutline-story-changed', {detail: state.story}));
  }

  // ---- Rendering --------------------------------------------------------------
  function render() {
    const {moments, ranked, scored, gaps, history} = current;
    const hasClip = Boolean(moments);
    $('story-empty').hidden = hasClip;
    $('story-work').hidden = !hasClip;
    renderRank(ranked, hasClip);
    renderHistory(history);
    if (!hasClip) return;
    renderMap(moments, scored);
    renderGaps(gaps);
    renderSimulation(moments, gaps);
  }

  function renderRank(ranked, hasClip) {
    const host = $('story-rank');
    host.replaceChildren();
    const list = hasClip ? ranked : patterns.map(p => ({id: p.id, name: p.name, fit: null, account: current?.history?.[p.id] || null}));
    for (const item of list) {
      const row = el('button', 'story-rank-row');
      row.type = 'button';
      row.setAttribute('aria-pressed', String(item.id === select.value));
      const name = el('strong', '', item.name);
      const bar = el('span', 'story-fit-bar');
      const fill = el('span', 'story-fit-fill');
      fill.style.width = `${item.fit ?? 0}%`;
      bar.append(fill);
      const pct = el('span', 'story-fit-pct', item.fit === null ? '—' : `fits ${item.fit}%`);
      row.append(name, bar, pct);
      if (item.account) {
        const watch = item.account.avgWatchSeconds !== null ? `avg watch ${secs(item.account.avgWatchSeconds)}` : '';
        const skip = item.account.skipRate !== null ? `${item.account.skipRate}% skipped in 3s` : '';
        row.append(el('span', 'story-account small', `${item.account.best ? '★ Best on your account · ' : 'Your account · '}${item.account.reels} Reel${item.account.reels === 1 ? '' : 's'}${watch ? ' · ' + watch : ''}${skip ? ' · ' + skip : ''}`));
      }
      row.addEventListener('click', () => {
        select.value = item.id;
        select.dispatchEvent(new Event('change'));
      });
      host.append(row);
    }
    $('story-rank-note').textContent = hasClip
      ? 'Fit = how close your clip already is to each pattern’s beats, measured from its sound, movement and scene changes.'
      : 'Load and analyze a video to see how well each pattern fits it.';
  }

  function renderMap(moments, scored) {
    const host = $('story-map');
    host.replaceChildren();
    if (!scored) return;
    const track = el('div', 'story-track');
    const curve = el('div', 'story-curve');
    curve.setAttribute('aria-hidden', 'true');
    const step = Math.max(1, Math.floor(moments.curve.length / 80));
    for (let i = 0; i < moments.curve.length; i += step) {
      const bar = el('span');
      bar.style.height = `${Math.round(8 + moments.curve[i].value * 92)}%`;
      curve.append(bar);
    }
    track.append(curve);
    const pos = at => `${Math.min(100, Math.max(0, (at / moments.duration) * 100))}%`;
    scored.beats.forEach((beat, i) => {
      const ideal = el('span', 'story-pin story-pin-ideal', String(i + 1));
      ideal.style.left = pos(beat.targetSeconds);
      ideal.title = `${beat.label}: wanted at ${secs(beat.targetSeconds)}`;
      track.append(ideal);
      if (beat.foundAt !== null) {
        const found = el('span', 'story-pin story-pin-found', String(i + 1));
        found.style.left = pos(beat.foundAt);
        found.title = `${beat.label}: yours at ${secs(beat.foundAt)}`;
        track.append(found);
      }
    });
    const peak = el('span', 'story-peak');
    peak.style.left = pos(moments.strongestAt);
    peak.title = `Your biggest moment: ${secs(moments.strongestAt)}`;
    track.append(peak);
    const axis = el('div', 'story-axis small muted');
    axis.append(el('span', '', '0s'), el('span', '', secs(moments.duration)));
    const legend = el('p', 'small muted story-legend', 'Top pins: where the pattern wants each beat. Bottom pins: where your clip has that kind of moment. Bars: how much is happening (sound + movement). ★ marks your biggest moment.');
    const list = el('ol', 'story-beat-list');
    for (const beat of scored.beats) {
      const item = el('li');
      const status = beat.foundAt === null ? 'not found' : Math.abs(beat.foundAt - beat.targetSeconds) <= Math.max(0.5, moments.duration * 0.06) ? 'on time' : beat.foundAt > beat.targetSeconds ? 'late' : 'early';
      item.dataset.status = status.replace(' ', '-');
      item.append(el('strong', '', beat.label), el('span', 'small muted',
        ` · wanted ${secs(beat.targetSeconds)} · ${beat.foundAt === null ? 'not found' : `yours ${secs(beat.foundAt)} (${status}${beat.evidence ? ', ' + beat.evidence : ''})`}`));
      list.append(item);
    }
    host.append(track, axis, legend, list);
    $('story-fit-line').textContent = `${scored.name} fits this clip ${scored.fit}%.`;
  }

  function fixButton(gap) {
    const button = el('button', 'button', gap.fix.label);
    button.type = 'button';
    const real = Boolean(state.file && state.frames && !state.sample && !state.analyzing);
    button.disabled = !real;
    if (!real) button.title = 'Load and analyze your own video to apply fixes.';
    button.addEventListener('click', () => {
      if (gap.fix.type === 'reorder') return buildReorder();
      try {
        editor.applyStoryCuts(gap.fix.cuts.map(c => ({...c, fixId: gap.id})), gap.fix.label, gap.id);
        say(`${gap.fix.label}: added to Review your cuts. Undo works there as usual.`);
      } catch (error) { say(error.message); }
    });
    return button;
  }

  function renderGaps(gaps) {
    const host = $('story-gaps');
    host.replaceChildren();
    if (!gaps.length) {
      host.append(el('p', 'small', 'No gaps found: your clip already follows this shape.'));
      $('story-apply-all').hidden = true;
      return;
    }
    const minor = gaps.filter(g => g.severity === 'low');
    for (const gap of gaps.filter(g => g.severity !== 'low')) {
      const card = el('div', `story-gap story-gap-${gap.severity}`);
      card.append(el('strong', '', gap.title), el('p', 'small', gap.detail));
      if (gap.note) card.append(el('p', 'small muted', gap.note));
      if (gap.fix) {
        const actions = el('div', 'edit-actions');
        actions.append(fixButton(gap));
        if (gap.fix.type === 'reorder') card.append(el('p', 'small muted', gap.fix.summary));
        card.append(actions);
      }
      host.append(card);
    }
    if (minor.length) {
      const card = el('div', 'story-gap story-gap-low');
      card.append(el('strong', '', 'Beats Cutline could not find'));
      const list = el('ul', 'small');
      for (const gap of minor) list.append(el('li', '', gap.title.replace(/^No clear /, '')));
      card.append(list, el('p', 'small muted', 'There may be no moment like that, or it is quiet and still. A different shot or a line that says it would help.'));
      host.append(card);
    }
    const cutFixes = gaps.filter(g => g.fix?.type === 'cut');
    const allButton = $('story-apply-all');
    allButton.hidden = cutFixes.length < 2;
    allButton.disabled = !(state.file && state.frames && !state.sample);
    allButton.onclick = () => {
      try {
        const n = editor.applyStoryCuts(cutFixes.flatMap(g => g.fix.cuts.map(c => ({...c, fixId: g.id}))), 'Story fixes', 'story-all');
        say(`Added ${n} story trims to Review your cuts. Undo removes them together.`);
      } catch (error) { say(error.message); }
    };
  }

  function renderSimulation(moments, gaps) {
    const host = $('story-sim');
    host.replaceChildren();
    const fixes = gaps.map(g => g.fix).filter(Boolean);
    if (!fixes.length) { host.hidden = true; return; }
    host.hidden = false;
    const snap = editor.getEditorSnapshot?.() || {};
    const inputs = simulationInputs({moments, fixes, appliedCutsCount: snap.appliedCutsCount || 0});
    const opening = assessOpening(state);
    const base = {
      duration: state.duration, telemetry: summarizeTelemetry(state), audioStatus: state.audioStatus || 'unknown',
      niche: $('niche')?.value || '', goal: $('goal')?.value || '', formatName: state.story?.patternName || '',
      captionCount: snap.captionCount || 0, hasMusic: Boolean(snap.hasMusic), cameraAngleCount: snap.cameraAngleCount || 0,
      playbackSpeed: snap.playbackSpeed || 1, count: 100, seed: 4242,
    };
    const run = v => simulateAudiencePropagation({...base, ...v, opening: {...(opening || {}), initialSilenceSeconds: v.initialSilenceSeconds}});
    const before = run(inputs.original), after = run(inputs.restructured);
    host.append(el('h4', '', 'Simulated test: your order vs. the fixed story'));
    const row = (label, a, b) => {
      const line = el('p', 'story-sim-row');
      const diff = b - a;
      line.append(el('span', '', label), el('strong', '', `${a}% → ${b}%`),
        el('span', `small ${diff > 0 ? 'story-up' : diff < 0 ? 'story-down' : 'muted'}`, diff === 0 ? 'no change' : `${diff > 0 ? '+' : ''}${diff} points`));
      return line;
    };
    host.append(row('Stayed past 3 seconds', before.holdPct, after.holdPct), row('Watched to the end', before.watchPct, after.watchPct));
    host.append(el('p', 'small muted', 'Same 100 simulated viewers both times. Only where your biggest moment lands, the silent start and the trims change. This is a rough model, not a prediction of real views.'));
  }

  function renderHistory(history) {
    const host = $('story-history');
    host.replaceChildren();
    const entries = Object.entries(history || {});
    if (!entries.length) {
      host.append(el('p', 'small muted', 'When you open a posted Reel in Insights, pick the story shape it used. Cutline then shows which shapes keep your viewers longest and suggests those first.'));
      return;
    }
    const list = el('ul', 'story-history-list');
    for (const [id, h] of entries.sort((a, b) => (a[1].skipRate ?? 999) - (b[1].skipRate ?? 999))) {
      const name = patterns.find(p => p.id === id)?.name || id;
      list.append(el('li', '', `${h.best ? '★ ' : ''}${name}: ${h.reels} Reel${h.reels === 1 ? '' : 's'}${h.avgWatchSeconds !== null ? ` · avg watch ${secs(h.avgWatchSeconds)}` : ''}${h.skipRate !== null ? ` · ${h.skipRate}% skipped in 3s` : ''}`));
    }
    host.append(list, el('p', 'small muted', 'From the Instagram insights of Reels you tagged. A few Reels are an early signal, not proof.'));
  }

  const say = text => { $('story-status').textContent = text; };

  // ---- Payoff-first copy -------------------------------------------------------
  async function buildReorder() {
    const fix = state.story?.reorder;
    if (!fix || !state.file) return;
    const segments = reorderedSegments(editor.getPlan().retainedSegments, fix.scene);
    if (!segments) { say('Your cuts already removed that moment, so there is nothing to move.'); return; }
    const box = $('story-reorder');
    box.hidden = false;
    box.scrollIntoView({block: 'nearest'});
    const status = $('story-reorder-status');
    const cancel = $('story-reorder-cancel');
    cancel.hidden = false;
    $('story-reorder-video').hidden = true;
    $('story-reorder-download').hidden = true;
    status.textContent = 'Building the payoff-first version in your browser…';
    try {
      const {FFmpeg} = await import('./vendor/ffmpeg/index.js');
      encoder?.terminate();
      encoder = new FFmpeg();
      encoder.on?.('progress', ({progress}) => { if (progress > 0 && progress <= 1) status.textContent = `Building the payoff-first version… ${Math.round(progress * 100)}%`; });
      await encoder.load({
        coreURL: new URL('./vendor/core/ffmpeg-core.js', import.meta.url).href,
        wasmURL: new URL('./vendor/core/ffmpeg-core.wasm', import.meta.url).href,
      });
      await encoder.writeFile('source', new Uint8Array(await state.file.arrayBuffer()));
      const hasAudio = state.audioStatus !== 'no-track' && state.audioStatus !== 'silent';
      const filters = exportFilter(segments) + (hasAudio ? ';' + exportAudioFilter(segments) : '');
      const args = ['-i', 'source', '-filter_complex', filters, '-map', '[outv]'];
      if (hasAudio) args.push('-map', '[outa]', '-c:a', 'aac');
      args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'story.mp4');
      const code = await encoder.exec(args);
      if (code !== 0) throw Error('FFmpeg could not build this version.');
      if (reorderUrl) URL.revokeObjectURL(reorderUrl);
      reorderUrl = URL.createObjectURL(new Blob([await encoder.readFile('story.mp4')], {type: 'video/mp4'}));
      const player = $('story-reorder-video');
      player.src = reorderUrl;
      player.hidden = false;
      const link = $('story-reorder-download');
      link.href = reorderUrl;
      link.hidden = false;
      status.textContent = `Ready: ${fix.summary} Your trims are kept. Captions and music are not in this copy yet.`;
    } catch (error) {
      status.textContent = error?.message?.includes('terminate') ? 'Stopped.' : (error?.message || 'The payoff-first version could not be built.');
    } finally {
      cancel.hidden = true;
      encoder?.terminate();
      encoder = null;
    }
  }
  $('story-reorder-cancel').addEventListener('click', () => { encoder?.terminate(); encoder = null; $('story-reorder-status').textContent = 'Stopped.'; });
  $('story-reorder-discard').addEventListener('click', () => {
    if (reorderUrl) URL.revokeObjectURL(reorderUrl);
    reorderUrl = null;
    $('story-reorder-video').removeAttribute('src');
    $('story-reorder').hidden = true;
    say('Payoff-first version discarded. Your edit is unchanged.');
  });
  $('story-reorder-download').addEventListener('click', () => recordShapeExport(state.story?.patternId));
  document.addEventListener('cutline-story-reorder', () => {
    document.querySelector('button[data-stage="format"]')?.click();
    buildReorder();
  });

  // ---- The assistant's Pattern Atlas answer lands here --------------------------
  document.addEventListener('cutline-atlas-answer', ({detail}) => {
    const text = norm(detail?.text);
    if (!text) return;
    const hit = patterns.find(p => text.includes(norm(p.name)) || (ARC_FOR_PATTERN[p.id] && text.includes(norm(ARC_FOR_PATTERN[p.id]))));
    if (!hit) return;
    if (select.value !== hit.id) {
      select.value = hit.id;
      select.dispatchEvent(new Event('change'));
    }
    say(`Pattern Atlas suggested ${hit.name} in the chat. It is selected here, with its fit and fixes.`);
  });

  // ---- Learning from posted Reels --------------------------------------------------
  function mountReelTag(reel) {
    const host = document.querySelector('#live-insights-result');
    if (!host || !reel?.mediaId) return;
    if (reel.metrics) refreshReelOutcome(reel.mediaId, reel.metrics);
    let box = host.querySelector('.story-reel-tag');
    if (!box) {
      box = el('div', 'story-reel-tag');
      host.prepend(box);
    }
    box.replaceChildren();
    const tags = readShapeTags();
    const guess = tags[reel.mediaId]?.patternId ? null : guessShapeForReel(reel.publishedDate);
    const label = el('label', '', 'Story shape this Reel used');
    const picker = el('select');
    picker.append(new Option('Not sure / none', ''), ...patterns.map(p => new Option(p.name, p.id)));
    picker.value = tags[reel.mediaId]?.patternId || '';
    label.append(picker);
    const hint = el('p', 'small muted', guess
      ? `Your last export before this Reel used ${patterns.find(p => p.id === guess)?.name || guess}. Pick it if that is this Reel.`
      : 'Tagging Reels lets the Story structure step suggest the shapes that work best for you.');
    picker.addEventListener('change', () => {
      tagReelShape(reel.mediaId, picker.value, reel.metrics);
      hint.textContent = picker.value ? 'Saved on this device. Story structure now counts this Reel.' : 'Tag removed.';
      update(true);
    });
    box.append(label, hint);
  }
  document.addEventListener('cutline-view-reel', ({detail}) => mountReelTag(detail));
  document.addEventListener('cutline-open-reel', ({detail}) => mountReelTag(detail));
  document.addEventListener('cutline-publish-export', () => recordShapeExport(state.story?.patternId));

  // ---- When to re-measure -------------------------------------------------------------
  select.addEventListener('change', event => {
    if (!event.detail?.auto) pickedFor = state.file;
    update();
  });
  document.addEventListener('cutline-analysis-updated', () => setTimeout(() => update(), 0));
  document.querySelector('button[data-stage="format"]')?.addEventListener('click', () => {
    update();
    if (source !== 'live' && !$('story-ask-atlas').disabled && !askAtlas.started) { askAtlas.started = true; askAtlas(); }
  });
  update(true);
  return {update, askAtlas};
}
