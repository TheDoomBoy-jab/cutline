import {simulateAudiencePropagation} from './audience-sim.js';
import {assessOpening} from './opening-analysis.js';
import {summarizeTelemetry} from './analyzer.js';

let latestReport = null;

export function getAudienceSimReport() {
  return latestReport;
}

export function setupAudienceSim(state, editor = null) {
  const runBtn = document.getElementById('sim-run');
  const autoEditBtn = document.getElementById('sim-auto-edit');
  const undoEditBtn = document.getElementById('sim-undo-edit');
  const autoStatusEl = document.getElementById('sim-auto-status');
  const countSelect = document.getElementById('sim-count');
  const statusEl = document.getElementById('sim-status');
  const canvas = document.getElementById('sim-canvas');
  const inspector = document.getElementById('sim-inspector');
  const reportHost = document.getElementById('sim-report');
  if (!runBtn || !canvas) return;

  const ctx = canvas.getContext('2d');
  let animTimer = 0;
  let currentRound = 4;
  let hoveredId = null;

  function drawNetwork(report, maxRound = 4) {
    if (!report) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, w, h);

    // Draw social graph edges; highlight active propagation links
    for (const edge of report.edges || []) {
      const a = report.personas[edge.from];
      const b = report.personas[edge.to];
      const active = a?.shared && a.reachedRound <= maxRound && b?.reachedRound <= maxRound;
      ctx.strokeStyle = active ? 'rgba(46, 125, 50, 0.45)' : 'rgba(50, 35, 12, 0.08)';
      ctx.lineWidth = active ? 1.5 : 0.8;
      ctx.beginPath();
      ctx.moveTo(a.x * w, a.y * h);
      ctx.lineTo(b.x * w, b.y * h);
      ctx.stroke();
    }

    for (const p of report.personas) {
      const reached = p.reachedRound !== null && p.reachedRound <= maxRound;
      const px = p.x * w;
      const py = p.y * h;
      const isHovered = p.id === hoveredId;
      ctx.beginPath();
      ctx.arc(px, py, isHovered ? 8.5 : (reached && p.shared ? 6 : 4.2), 0, Math.PI * 2);
      if (!reached) {
        ctx.fillStyle = 'rgba(50, 35, 12, 0.16)';
      } else {
        ctx.fillStyle = p.shared || p.saved ? '#2e7d32' : p.held3s ? '#ef6c00' : '#c62828';
      }
      ctx.fill();
      if (isHovered) {
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#32230c';
        ctx.stroke();
      }
    }
  }

  function renderReport(report) {
    reportHost.replaceChildren();
    const title = document.createElement('h3');
    title.textContent = report.classification;
    const detail = document.createElement('p');
    detail.textContent = report.verdictDetail;

    const metrics = document.createElement('div');
    metrics.className = 'sim-metrics';
    for (const [label, val] of [
      ['3s hold (sim)', `${report.holdPct}%`],
      ['Full watch (sim)', `${report.watchPct}%`],
      ['Share trigger', `${report.sharePct}%`],
      ['2nd-ring reach', `+${report.reachedSecondRing}`],
    ]) {
      const box = document.createElement('div');
      box.className = 'metric';
      const strong = document.createElement('strong');
      strong.textContent = val;
      const span = document.createElement('span');
      span.textContent = label;
      box.append(strong, span);
      metrics.append(box);
    }

    const roundsList = document.createElement('ul');
    roundsList.className = 'small';
    for (const r of report.rounds || []) {
      const li = document.createElement('li');
      li.textContent = `Round ${r.round}: ${r.reached} reached · ${r.held} held 3s · ${r.shared} shared`;
      roundsList.append(li);
    }

    const planBox = document.createElement('div');
    planBox.className = 'small';
    if (report.editDirectives) {
      const d = report.editDirectives;
      const planTitle = document.createElement('strong');
      planTitle.textContent = 'Suggested edit: ';
      const planBody = document.createElement('span');
      planBody.textContent = `Check quiet pauses for low motion and protect captioned speech. Removal limit: ${Math.round(d.cutBudgetFraction * 100)}% of the clip.`;

      planBox.append(planTitle, planBody);
    }

    const note = document.createElement('p');
    note.className = 'small muted';
    note.textContent = report.disclaimer;
    const breakdown = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Compare simulated viewers';
    breakdown.append(summary);
    for (const mode of ['Sound off', 'Sound on']) {
      const group = report.personas.filter(person => person.listening === mode);
      const held = group.filter(person => person.held3s).length;
      const row = document.createElement('p');
      row.textContent = mode + ': ' + held + ' of ' + group.length + ' simulated viewers stayed through the opening.';
      breakdown.append(row);
    }
    breakdown.append(metrics, roundsList);
    reportHost.append(title, detail, planBox, note, breakdown);
  }

  function runSimulation() {
    clearTimeout(animTimer);
    const snap = editor?.getEditorSnapshot?.() || {};
    const formatSelect = document.getElementById('format-select');
    const formatName = formatSelect?.selectedOptions?.[0]?.textContent || '';
    const report = simulateAudiencePropagation({
      duration: state.duration,
      opening: assessOpening(state),
      telemetry: summarizeTelemetry(state),
      audioStatus: state.audioStatus || 'unknown',
      niche: document.getElementById('niche')?.value || '',
      goal: document.getElementById('goal')?.value || '',
      seriesNotes: document.getElementById('canon-input')?.value || '',
      formatName,
      captionCount: snap.captionCount || 0,
      hasMusic: Boolean(snap.hasMusic),
      cameraAngleCount: snap.cameraAngleCount || 0,
      appliedCutsCount: snap.appliedCutsCount || 0,
      playbackSpeed: snap.playbackSpeed || 1,
      cues: snap.cues || [],
      peaks: state.audio?.peaks || [],
      keepPhrases: snap.keepPhrases || [],
      count: Number(countSelect?.value || 100),
    });
    latestReport = report;
    currentRound = 1;
    hoveredId = null;
    renderReport(report);

    function stepRound() {
      drawNetwork(report, currentRound);
      if (currentRound < 4) {
        statusEl.textContent = `Round ${currentRound}/4: Propagating across ${report.population}-persona graph…`;
        currentRound++;
        animTimer = setTimeout(stepRound, 280);
      } else {
        statusEl.textContent = `Simulated 4 rounds across ${report.reachedCount}/${report.population} reached personas · Hover or click any node to interview.`;
      }
    }
    stepRound();
    return report;
  }

  if (autoEditBtn) {
    autoEditBtn.onclick = async () => {
      if (!editor?.applyStressTestEdit) return;
      autoEditBtn.disabled = true;
      const before = runSimulation();

      if (autoStatusEl) autoStatusEl.textContent = `Checking the current edit for quiet pauses…`;
      try {
        const result = await editor.trimQuietPauses(before.editDirectives);
        if (!result) {
          if (autoStatusEl) autoStatusEl.textContent = 'Load and review your own video first.';
        } else {
          const after = runSimulation();
          if (autoStatusEl) {
            const msg = result.appliedCuts
              ? `Trimmed ${result.appliedCuts} quiet pauses · Sim 3s hold: ${before.holdPct}% → ${after.holdPct}%.`
              : 'No new pauses met the sound, motion and speech checks. Your edit is unchanged.';
            autoStatusEl.replaceChildren(document.createTextNode(msg + ' '));
            if (result.appliedCuts) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'button';
              btn.textContent = 'Preview on Reel →';
              btn.onclick = () => {
                document.querySelector('[data-stage="timeline"]')?.click();
                editor.previewEditedTimeline?.(msg);
              };
              autoStatusEl.append(btn);
            }
          }
        }
        if (undoEditBtn) undoEditBtn.disabled = !editor?.canUndo?.();
      } catch (err) {
        if (autoStatusEl) autoStatusEl.textContent = `Auto-edit failed: ${err?.message || 'Unexpected error'}`;
      } finally {
        autoEditBtn.disabled = false;
      }
    };
  }
  const fullEdit = document.getElementById('sim-full-edit');
  fullEdit.onclick = async () => {
    fullEdit.disabled = true;
    autoEditBtn.disabled = true;
    autoStatusEl.textContent = 'Preparing captions, pacing, framing and sound…';
    try {
      const before = runSimulation();
      const result = await editor.applyStressTestEdit({
        ...before.editDirectives,
        generateCaptions: Boolean(document.getElementById('sim-generate-captions')?.checked),
      });
      if (!result) {
        autoStatusEl.textContent = 'Load and analyze a video first, or load the studio sample.';
        return;
      }
      const after = runSimulation();
      const msg = `Full edit applied · Sim 3s hold: ${before.holdPct}% → ${after.holdPct}% · ${result.appliedCuts} cuts · ${result.speed}× · ${result.cameraAnglesCount} camera angles · ${result.captionCount} captions${result.captionsSkipped ? ' (captions skipped)' : ''}.`;
      autoStatusEl.replaceChildren(document.createTextNode(msg + ' '));
      const watchBtn = document.createElement('button');
      watchBtn.type = 'button';
      watchBtn.className = 'button primary';
      watchBtn.textContent = 'Watch full edit on Reel →';
      const jumpAndPreview = () => {
        document.querySelector('[data-stage="timeline"]')?.click();
        editor.previewEditedTimeline?.(msg);
      };
      watchBtn.onclick = jumpAndPreview;
      autoStatusEl.append(watchBtn);
      jumpAndPreview();
    } catch {
      autoStatusEl.textContent = 'The full edit could not finish. Review the timeline before retrying.';
    } finally {
      fullEdit.disabled = false;
      autoEditBtn.disabled = false;
    }
  };
  if (undoEditBtn) {
    document.addEventListener('cutline-history-updated', ({detail}) => {
      undoEditBtn.disabled = !detail?.canUndo;
      undoEditBtn.textContent = detail?.canUndo ? `Undo (${detail.lastLabel})` : 'Undo edit';
    });
    undoEditBtn.onclick = () => {
      if (editor?.undoLastEdit?.()) {
        runSimulation();
        if (autoStatusEl) autoStatusEl.textContent = 'Undid last edit and re-evaluated persona stress test.';
      }
    };
  }

  function inspectAt(clientX, clientY, askDirector = false) {
    if (!latestReport) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    let closest = null;
    let minDist = 0.045;
    for (const p of latestReport.personas) {
      const d = Math.hypot(p.x - nx, p.y - ny);
      if (d < minDist) { minDist = d; closest = p; }
    }
    hoveredId = closest ? closest.id : null;
    if (closest) {
      const roundTag = closest.reachedRound ? `Round ${closest.reachedRound}` : 'Unreached';
      const via = closest.referredBy ? ` via ${closest.referredBy}` : '';
      inspector.textContent = `${closest.name} (${closest.role}, ${closest.listening || 'unreached'}, ${roundTag}${via}) — ${closest.reaction}. ${closest.why}`;
      if (askDirector) {
        let voice = document.getElementById('sim-voice');
        if (!voice) {
          voice = document.createElement('p');
          voice.id = 'sim-voice';
          voice.className = 'sim-voice small';
          voice.setAttribute('aria-live', 'polite');
          voice.hidden = true;
          inspector.after(voice);
        }
        import('./persona-voice.js').then(({voicePersona}) => voicePersona(closest, voice)).catch(() => {});
        const chatInput = document.getElementById('ns-input');
        if (chatInput) {
          chatInput.value = `Persona "${closest.name}" (${closest.role}) reacted: "${closest.reaction}" (${closest.why}). How should I edit the video to win them over?`;
          chatInput.focus();
        }
      }
    } else {
      inspector.textContent = 'Hover or click any persona node to inspect or interview.';
    }
    drawNetwork(latestReport, currentRound);
  }

  canvas.addEventListener('pointermove', e => inspectAt(e.clientX, e.clientY, false));
  canvas.addEventListener('click', e => inspectAt(e.clientX, e.clientY, true));
  runBtn.addEventListener('click', runSimulation);
}
