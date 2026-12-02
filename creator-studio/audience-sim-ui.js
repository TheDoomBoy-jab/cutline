import {simulateAudiencePropagation} from './audience-sim.js';
import {assessOpening} from './opening-analysis.js';
import {summarizeTelemetry} from './analyzer.js';

let latestReport = null;

export function getAudienceSimReport() {
  return latestReport;
}

export function setupAudienceSim(state) {
  const runBtn = document.getElementById('sim-run');
  const countSelect = document.getElementById('sim-count');
  const statusEl = document.getElementById('sim-status');
  const canvas = document.getElementById('sim-canvas');
  const inspector = document.getElementById('sim-inspector');
  const reportHost = document.getElementById('sim-report');
  if (!runBtn || !canvas) return;

  const ctx = canvas.getContext('2d');
  let animFrame = 0;
  let revealed = 0;
  let hoveredId = null;

  function drawNetwork(report) {
    if (!report) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, w, h);

    const visible = report.personas.slice(0, revealed);
    const sharers = visible.filter(p => p.shared);
    ctx.strokeStyle = 'rgba(46, 125, 50, 0.25)';
    ctx.lineWidth = 1.2;
    for (const sharer of sharers) {
      const sx = sharer.x * w;
      const sy = sharer.y * h;
      for (const peer of visible) {
        if (peer.id === sharer.id) continue;
        const dist = Math.hypot(peer.x - sharer.x, peer.y - sharer.y);
        if (dist < 0.19) {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(peer.x * w, peer.y * h);
          ctx.stroke();
        }
      }
    }

    for (const p of visible) {
      const px = p.x * w;
      const py = p.y * h;
      const isHovered = p.id === hoveredId;
      ctx.beginPath();
      ctx.arc(px, py, isHovered ? 8 : (p.shared ? 6 : 4.5), 0, Math.PI * 2);
      ctx.fillStyle = p.shared || p.saved ? '#2e7d32' : p.held3s ? '#ef6c00' : '#c62828';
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

    const note = document.createElement('p');
    note.className = 'small muted';
    note.textContent = report.disclaimer;
    reportHost.append(title, detail, metrics, note);
  }

  function runSimulation() {
    cancelAnimationFrame(animFrame);
    const report = simulateAudiencePropagation({
      duration: state.duration,
      opening: assessOpening(state),
      telemetry: summarizeTelemetry(state),
      audioStatus: state.audioStatus || 'unknown',
      niche: document.getElementById('niche')?.value || '',
      goal: document.getElementById('goal')?.value || '',
      count: Number(countSelect?.value || 100),
    });
    latestReport = report;
    revealed = 0;
    hoveredId = null;
    statusEl.textContent = `Seeding persona population (0 of ${report.population})…`;
    renderReport(report);

    function step() {
      revealed = Math.min(report.population, revealed + 4);
      drawNetwork(report);
      if (revealed < report.population) {
        statusEl.textContent = `Seeding persona population (${revealed} of ${report.population})…`;
        animFrame = requestAnimationFrame(step);
      } else {
        statusEl.textContent = `Simulated ${report.population} personas · Hover or click any node to inspect.`;
      }
    }
    step();
  }

  function inspectAt(clientX, clientY) {
    if (!latestReport) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    let closest = null;
    let minDist = 0.045;
    for (const p of latestReport.personas.slice(0, revealed)) {
      const d = Math.hypot(p.x - nx, p.y - ny);
      if (d < minDist) { minDist = d; closest = p; }
    }
    hoveredId = closest ? closest.id : null;
    inspector.textContent = closest
      ? `${closest.name} (${closest.role}) — ${closest.reaction}`
      : 'Hover or click any persona node to inspect their reaction.';
    drawNetwork(latestReport);
  }

  canvas.addEventListener('pointermove', e => inspectAt(e.clientX, e.clientY));
  canvas.addEventListener('click', e => inspectAt(e.clientX, e.clientY));
  runBtn.addEventListener('click', runSimulation);
}
