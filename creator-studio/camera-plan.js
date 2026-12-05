const BULLET_RE = /(\bfirst\b|\bsecond\b|\bthird\b|\bfourth\b|\bstep\s*\d+|\bpoint\s*(?:one|two|three|\d+)|\bnumber\s*(?:one|two|three|1|2|3)\b|(?:^|\s)[1-5][.)]\s|\bnext\b|\banother\s+(?:thing|tip|point)\b|\bpehla\b|\bdoosra\b|\bteesra\b)/i;
const KEY_POINT_RE = /(\bimportant\b|\bremember\b|\bkey\b|\bsecret\b|\bmistake\b|\bnever\b|\balways\b|\breason\b|\bactually\b|\btrick\b|\bfix\b|\bhack\b|\bmain\b|\bwhy\b|\bexactly\b|\bdm\b|\bcomment\b|\bsave\b|\blink\b|\bzaroori\b|\bdhyan\b|\bsuno\b|\bmatlab\b)/i;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function easeInOutSine(t) {
  const x = clamp(t, 0, 1);
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

export function scoreCueForCamera(text = '') {
  const clean = String(text || '').trim();
  if (!clean) return {score: 0, kind: 'speech'};
  if (BULLET_RE.test(clean)) return {score: 3, kind: 'bullet'};
  if (KEY_POINT_RE.test(clean)) return {score: 2, kind: 'key-point'};
  return {score: clean.split(/\s+/).length >= 4 ? 1 : 0, kind: 'speech'};
}

/**
 * Generates fluid, non-abrupt 9:16 camera spans aligned with speaker bullet points,
 * key takeaways, keep-phrases, and audio emphasis peaks.
 */
export function planSpeakerCameraAngles({
  duration = 0,
  cues = [],
  peaks = [],
  keepPhrases = [],
  longestStatic = 3.5,
} = {}) {
  const dur = Number.isFinite(duration) && duration > 0 ? duration : 18;
  const cleanCues = Array.isArray(cues)
    ? cues.filter(c => Number.isFinite(c?.start) && Number.isFinite(c?.end) && c.end > c.start && c.text?.trim())
    : [];
  const phraseList = (Array.isArray(keepPhrases) ? keepPhrases : [])
    .map(s => String(s || '').trim().toLowerCase())
    .filter(Boolean);

  const candidates = [];
  let bulletIdx = 0;

  for (const cue of cleanCues) {
    const scored = scoreCueForCamera(cue.text);
    const hasKeepPhrase = phraseList.some(p => cue.text.toLowerCase().includes(p));
    const priority = hasKeepPhrase ? 4 : scored.score;
    if (priority < 2) continue;

    // Expand slightly so each span lasts at least 2.2s and ends cleanly without abrupt snaps
    const rawStart = Math.max(0, cue.start - 0.25);
    const rawEnd = Math.min(dur, Math.max(cue.end + 0.45, rawStart + 2.4));
    if (rawEnd - rawStart < 1.6) continue;

    bulletIdx++;
    const isBullet = scored.kind === 'bullet';
    const zoom = hasKeepPhrase ? 1.11 : isBullet ? (bulletIdx % 2 === 1 ? 1.09 : 1.11) : 1.08;
    const panX = isBullet ? (bulletIdx % 2 === 1 ? -0.01 : 0.01) : 0;
    const snippet = cue.text.trim().slice(0, 38);
    candidates.push({
      start: Number(rawStart.toFixed(2)),
      end: Number(rawEnd.toFixed(2)),
      zoom,
      driftZoom: 0.012,
      panX,
      panY: -0.035,
      easeSeconds: 0.85,
      priority,
      reason: hasKeepPhrase ? 'Pinned phrase' : isBullet ? 'Bullet point' : 'Key speaker point',
      cueText: snippet,
      label: hasKeepPhrase
        ? `Pinned 9:16 emphasis (${zoom.toFixed(2)}×) — "${snippet}"`
        : isBullet
          ? `Bullet angle 9:16 (${zoom.toFixed(2)}×) — "${snippet}"`
          : `Key-point glide 9:16 (${zoom.toFixed(2)}×) — "${snippet}"`,
    });
  }

  // Filter non-overlapping spans with >= 1.1s breathing room so camera never ping-pongs
  candidates.sort((a, b) => b.priority - a.priority || a.start - b.start);
  const chosen = [];
  for (const cand of candidates) {
    const overlaps = chosen.some(c => cand.start < c.end + 1.1 && cand.end + 1.1 > c.start);
    if (!overlaps) chosen.push(cand);
    if (chosen.length >= 4) break;
  }
  chosen.sort((a, b) => a.start - b.start);

  // If few or no speech cues matched, supplement smoothly with opening hook / audio peaks / payoff
  const canPlace = (start, end) =>
    end - start >= 1.8 && !chosen.some(c => start < c.end + 1.1 && end + 1.1 > c.start);

  if (chosen.length < 3 && Array.isArray(peaks) && peaks.length) {
    for (const peakAt of peaks) {
      if (!Number.isFinite(peakAt)) continue;
      const start = Number(Math.max(0, peakAt - 0.8).toFixed(2));
      const end = Number(Math.min(dur, start + Math.max(2.4, Math.min(3.6, longestStatic))).toFixed(2));
      if (canPlace(start, end)) {
        chosen.push({
          start,
          end,
          zoom: 1.09,
          driftZoom: 0.012,
          panX: chosen.length % 2 === 0 ? 0.01 : -0.01,
          panY: -0.035,
          easeSeconds: 0.85,
          reason: 'Audio emphasis peak',
          label: `Emphasis glide 9:16 (1.09×)`,
        });
      }
      if (chosen.length >= 3) break;
    }
  }

  if (!chosen.length && dur >= 2.6) {
    const hookEnd = Number(Math.min(dur, cleanCues[0]?.end ? Math.max(2.6, Math.min(4.0, cleanCues[0].end + 0.3)) : 3.0).toFixed(2));
    chosen.push({
      start: 0,
      end: hookEnd,
      zoom: 1.07,
      driftZoom: 0.012,
      panX: 0,
      panY: -0.03,
      easeSeconds: 0.85,
      reason: 'Opening hook',
      label: `Hook glide 9:16 (1.07×)`,
    });
  }

  if (chosen.length < 2 && dur >= 6) {
    const midStart = Number(Math.min(dur * 0.38, Math.max(2.8, dur - 3.2)).toFixed(2));
    const midEnd = Number(Math.min(dur, midStart + Math.max(2.5, Math.min(4.2, longestStatic))).toFixed(2));
    if (canPlace(midStart, midEnd)) {
      chosen.push({
        start: midStart,
        end: midEnd,
        zoom: 1.1,
        driftZoom: 0.012,
        panX: 0.01,
        panY: -0.04,
        easeSeconds: 0.85,
        reason: 'Mid-clip focus',
        label: `Mid-clip 9:16 glide (1.10×)`,
      });
    }
  }

  if (chosen.length < 3 && dur >= 9) {
    const payStart = Number((dur * 0.74).toFixed(2));
    const payEnd = Number(Math.min(dur, payStart + 2.8).toFixed(2));
    if (canPlace(payStart, payEnd)) {
      chosen.push({
        start: payStart,
        end: payEnd,
        zoom: 1.08,
        driftZoom: 0.015,
        panX: -0.01,
        panY: -0.025,
        easeSeconds: 0.85,
        reason: 'Closing takeaway',
        label: `Payoff 9:16 glide (1.08×)`,
      });
    }
  }

  return chosen.sort((a, b) => a.start - b.start);
}

/**
 * Evaluates the eased zoom & 9:16 pan at timestamp `t` so browser playback
 * glides continuously instead of snapping between keyframes.
 */
export function sampleCameraTransformAt(t, cameraAngles = []) {
  if (!Number.isFinite(t) || !Array.isArray(cameraAngles) || !cameraAngles.length) {
    return {zoom: 1, panX: 0, panY: 0, active: null};
  }
  const active = cameraAngles.find(a => t >= a.start && t <= a.end);
  if (!active || !(active.zoom > 1.005)) {
    return {zoom: 1, panX: 0, panY: 0, active: null};
  }
  const span = Math.max(0.2, active.end - active.start);
  const ease = Math.min(span * 0.35, Number(active.easeSeconds) || 0.55);
  const elapsed = t - active.start;
  const remaining = active.end - t;
  const inFactor = elapsed < ease ? easeInOutSine(elapsed / ease) : 1;
  const outFactor = remaining < ease ? easeInOutSine(remaining / ease) : 1;
  const envelope = Math.min(inFactor, outFactor);
  const progress = clamp(elapsed / span, 0, 1);
  const peakZoom = active.zoom + (Number(active.driftZoom) || 0) * progress;
  const zoom = 1 + (peakZoom - 1) * envelope;
  return {
    zoom: Number(zoom.toFixed(4)),
    panX: Number(((active.panX || 0) * envelope).toFixed(4)),
    panY: Number(((active.panY || 0) * envelope).toFixed(4)),
    active,
  };
}
