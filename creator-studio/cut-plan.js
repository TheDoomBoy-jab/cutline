import {sampleCameraTransformAt} from './camera-plan.js';

export function retainedSegments(duration, cuts) {
  if (!Number.isFinite(duration) || duration <= 0) return [];
  const removed = cuts.filter(c => c.enabled).map(c => ({
    start: Math.max(0, Math.min(duration, Number(c.start))),
    end: Math.max(0, Math.min(duration, Number(c.end))),
  })).filter(c => Number.isFinite(c.start) && Number.isFinite(c.end) && c.end > c.start)
    .sort((a,b) => a.start - b.start);
  const segments = [];
  let cursor = 0;
  for (const cut of removed) {
    if (cut.start > cursor) segments.push({start: cursor, end: cut.start});
    cursor = Math.max(cursor, cut.end);
  }
  if (cursor < duration) segments.push({start: cursor, end: duration});
  return segments;
}

export function suggestCuts(silent, duration, minimum = 1, padding = .15) {
  return silent.filter(gap => gap.end - gap.start >= minimum)
    .map(gap => ({start: Math.min(duration, gap.start + padding),
      end: Math.min(duration, gap.end - padding), enabled: false}))
    .filter(cut => cut.end > cut.start);
}

/**
 * Generates merged, non-overlapping cut suggestions from all analyzed signals:
 * quiet audio intervals, static/low-motion video stretches, and opening lead-ins.
 */
export function suggestAllCuts({silent = [], frames = null, duration = 0, minimum = 1, padding = .15, staticMinimum = 2.5, motionLimit = 8} = {}) {
  if (!Number.isFinite(duration) || duration <= 0.5) return [];
  const raw = [];
  for (const cut of suggestCuts(Array.isArray(silent) ? silent : [], duration, minimum, padding)) {
    raw.push({...cut, reason: 'Quiet pause'});
  }
  const firstSilent = Array.isArray(silent) ? silent[0] : null;
  if (firstSilent && Number.isFinite(firstSilent.start) && Number.isFinite(firstSilent.end) && firstSilent.start <= 0.25 && firstSilent.end >= 0.35) {
    const end = Math.min(duration - 0.5, firstSilent.end);
    if (end >= 0.3) raw.push({start: 0, end, enabled: false, reason: 'Opening lead-in'});
  }
  const motion = Array.isArray(frames?.motion) ? [...frames.motion].sort((a, b) => a.at - b.at) : [];
  const interval = frames?.sampleInterval;
  if (motion.length && Number.isFinite(interval) && interval > 0) {
    let runStart = null;
    let runEnd = null;
    for (const point of motion) {
      if (Number.isFinite(point.difference) && point.difference < motionLimit) {
        if (runStart === null) runStart = Math.max(0, point.at - interval);
        runEnd = Math.min(duration, point.at);
      } else {
        if (runStart !== null && runEnd - runStart >= staticMinimum) {
          const s = Math.min(duration, runStart + padding);
          const e = Math.min(duration, runEnd - padding);
          if (e - s >= 0.3) raw.push({start: s, end: e, enabled: false, reason: 'Static shot'});
        }
        runStart = null;
        runEnd = null;
      }
    }
    if (runStart !== null && runEnd - runStart >= staticMinimum) {
      const s = Math.min(duration, runStart + padding);
      const e = Math.min(duration, runEnd - padding);
      if (e - s >= 0.3) raw.push({start: s, end: e, enabled: false, reason: 'Static shot'});
    }
  }
  const sorted = raw
    .map(c => ({...c, start: Math.round(Math.max(0, c.start) * 100) / 100, end: Math.round(Math.min(duration, c.end) * 100) / 100}))
    .filter(c => c.end - c.start >= 0.2)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const merged = [];
  for (const item of sorted) {
    const prev = merged[merged.length - 1];
    if (prev && item.start <= prev.end + 0.05) {
      prev.end = Math.max(prev.end, item.end);
      if (item.reason && !prev.reason.includes(item.reason)) prev.reason += ' + ' + item.reason;
    } else {
      merged.push({...item});
    }
  }
  return merged;
}

export function findProtectedOverlap(cut, protectedRanges = [], buffer = 0.1) {
  if (!cut || !Array.isArray(protectedRanges) || !protectedRanges.length) return null;
  for (const range of protectedRanges) {
    if (!Number.isFinite(range?.start) || !Number.isFinite(range?.end)) continue;
    const rStart = Math.max(0, range.start - buffer);
    const rEnd = range.end + buffer;
    if (cut.start < rEnd && cut.end > rStart) {
      return range;
    }
  }
  return null;
}

/** Robustly enables multiple suggested cuts up to a safe maximum fraction of duration, skipping protected speech ranges. */
export function applyCutSuggestions(cuts, duration, maxFraction = 0.35, protectedRanges = []) {
  if (!Array.isArray(cuts) || !Number.isFinite(duration) || duration <= 0) return 0;
  const budget = duration * Math.min(0.8, Math.max(0.05, maxFraction));
  let removed = retainedSegments(duration, cuts).reduce((sum, s) => sum + s.end - s.start, 0);
  removed = duration - removed;
  let applied = 0;
  for (const cut of cuts) {
    if (cut.enabled) continue;
    if (findProtectedOverlap(cut, protectedRanges)) continue;
    const len = Math.max(0, cut.end - cut.start);
    if (len < 0.1 || removed + len > budget + 0.001) continue;
    cut.enabled = true;
    removed += len;
    applied++;
  }
  return applied;
}

/** Maps a source-video timestamp to the edited & speed-adjusted timeline time. */
export function editedTimeFromSource(sourceTime, segments, speed = 1) {
  if (!Array.isArray(segments) || !segments.length || !Number.isFinite(sourceTime)) return 0;
  const safeSpeed = Number.isFinite(speed) && speed >= 0.5 && speed <= 2 ? speed : 1;
  let elapsed = 0;
  for (const seg of segments) {
    if (sourceTime <= seg.start) break;
    if (sourceTime >= seg.end) elapsed += seg.end - seg.start;
    else { elapsed += sourceTime - seg.start; break; }
  }
  return elapsed / safeSpeed;
}

/** Maps an edited & speed-adjusted timeline timestamp back to the source video time. */
export function sourceTimeFromEdited(editedTime, segments, speed = 1) {
  if (!Array.isArray(segments) || !segments.length || !Number.isFinite(editedTime) || editedTime <= 0) {
    return segments?.[0]?.start ?? 0;
  }
  const safeSpeed = Number.isFinite(speed) && speed >= 0.5 && speed <= 2 ? speed : 1;
  let remaining = editedTime * safeSpeed;
  for (const seg of segments) {
    const len = seg.end - seg.start;
    if (remaining <= len) return seg.start + remaining;
    remaining -= len;
  }
  return segments[segments.length - 1].end;
}

export function splitSegmentsByAngles(segments, cameraAngles = []) {
  if (!Array.isArray(segments) || !segments.length) return [];
  if (!Array.isArray(cameraAngles) || !cameraAngles.length) {
    return segments.map(s => ({...s, zoom: 1, panX: 0, panY: 0}));
  }
  const out = [];
  for (const seg of segments) {
    const pts = new Set([seg.start, seg.end]);
    for (const a of cameraAngles) {
      if (a.start > seg.start && a.start < seg.end) pts.add(a.start);
      if (a.end > seg.start && a.end < seg.end) pts.add(a.end);
      const ease = Math.min((a.end - a.start) * 0.35, Number(a.easeSeconds) || 0.55);
      for (const boundary of [a.start + ease, a.end - ease]) {
        if (boundary > seg.start && boundary < seg.end) pts.add(boundary);
      }
    }
    const sorted = [...pts].sort((a, b) => a - b);
    for (let i = 0; i < sorted.length - 1; i++) {
      const start = sorted[i];
      const end = sorted[i + 1];
      if (end - start < 0.04) continue;
      const mid = (start + end) / 2;
      const active = cameraAngles.find(a => mid >= a.start && mid <= a.end);
      if (!active || !(active.zoom > 1.005)) {
        out.push({start, end, zoom: 1, panX: 0, panY: 0});
        continue;
      }
      // Keep short spans fluid while bounding FFmpeg's filter graph on long videos.
      const ease = Math.min((active.end - active.start) * 0.35, Number(active.easeSeconds) || 0.55);
      const easing = mid <= active.start + ease || mid >= active.end - ease;
      const count = Math.max(1, Math.min(64, Math.ceil((end - start) / (easing ? 0.07 : 0.4))));
      for (let j = 0; j < count; j++) {
        const from = start + (end - start) * j / count;
        const to = j === count - 1 ? end : start + (end - start) * (j + 1) / count;
        const transform = sampleCameraTransformAt((from + to) / 2, cameraAngles);
        out.push({start: Number(from.toFixed(4)), end: Number(to.toFixed(4)),
          zoom: transform.zoom, panX: transform.panX, panY: transform.panY});
      }
    }
  }
  return out.length ? out : segments.map(s => ({...s, zoom: 1, panX: 0, panY: 0}));
}

export function vertical916Target(size) {
  const w = Number(size?.width);
  const h = Number(size?.height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;
  const evenH = Math.ceil(h / 2) * 2;
  const evenW = Math.abs(w / h - 9 / 16) < 0.02
    ? Math.ceil(w / 2) * 2
    : Math.max(2, Math.floor((evenH * 9) / 16 / 2) * 2);
  return {width: evenW, height: evenH};
}

/** The camera framing the export crops to, as CSS for a 9:16 preview box that uses object-fit: cover. */
export function previewFraming({zoom = 1, panX = 0, panY = 0} = {}) {
  const z = zoom > 1.0005 ? zoom : 1;
  const px = Math.min(0.45, Math.max(-0.45, panX)), py = Math.min(0.45, Math.max(-0.45, panY));
  const percent = value => Number((value * 100).toFixed(2)) + 0;
  return {
    objectPosition: `${percent(0.5 + px)}% ${percent(0.5 + py)}%`,
    transform: z > 1 ? `scale(${z}) translate(${percent(-(1 - 1 / z) * px)}%, ${percent(-(1 - 1 / z) * py)}%)` : '',
  };
}

/** Fresh suggestions beside the cuts the creator made or switched on, which always stay. */
export function mergeFoundCuts(existing, found) {
  const kept = existing.filter(c => c.enabled || c.manual || c.storyFix || c.openingVariant);
  const fresh = found.filter(cut => !kept.some(c =>
    Math.min(c.end, cut.end) - Math.max(c.start, cut.start) > (cut.end - cut.start) / 2));
  return [...kept, ...fresh].sort((a, b) => a.start - b.start);
}

export function exportFilter(segments, speed = 1, cameraAngles = [], size = null) {
  const safeSpeed = Number.isFinite(speed) && speed >= 0.5 && speed <= 2 ? speed : 1;
  const target916 = vertical916Target(size);
  const hasAngles = Array.isArray(cameraAngles) && cameraAngles.some(a => a && a.zoom > 1);
  const pieces = hasAngles ? splitSegmentsByAngles(segments, cameraAngles)
    : segments.map(s => ({...s, zoom: 1, panX: 0, panY: 0}));
  // Keep absolute edited timestamps: concatenating tiny camera slices infers a
  // duration from their last frame and accumulates rounding error against audio.
  let elapsed = 0;
  const filters = pieces.map(({start, end, zoom, panX, panY}, i) => {
    const offset = elapsed - start;
    elapsed += end - start;
    let geometry = '';
    if (hasAngles || target916) {
      const z = zoom > 1.0005 ? zoom : 1;
      const cx = Math.min(0.95, Math.max(0.05, 0.5 + panX));
      const cy = Math.min(0.95, Math.max(0.05, 0.5 + panY));
      const scale = target916 ? `scale=${target916.width}:${target916.height}:flags=bicubic`
        : `scale=ceil(iw*${z}/2)*2:ceil(ih*${z}/2)*2:flags=bicubic`;
      geometry = `,crop='min(iw,ih*9/16)/${z}':'min(ih,iw*16/9)/${z}':(iw-ow)*${cx}:(ih-oh)*${cy},${scale}`;
    }
    return `[0:v]trim=start=${start}:end=${end},settb=AVTB,setpts=(PTS+(${offset})/TB)/${safeSpeed}${geometry},pad=ceil(iw/2)*2:ceil(ih/2)*2,setsar=1[v${i}]`;
  });
  return filters.join(';') + ';' + pieces.map((_, i) => `[v${i}]`).join('') +
    `interleave=nb_inputs=${pieces.length}:duration=longest,fps=30:start_time=0[outv]`;
}

export function exportAudioFilter(segments, speed = 1) {
  const rate = Number.isFinite(speed) && speed >= 0.5 && speed <= 2 ? speed : 1;
  const duration = segments.reduce((sum, s) => sum + s.end - s.start, 0) / rate;
  // Tempo once, after joining source intervals, avoids restarting its window at
  // each cut. Pad only its short filter tail to the shared exact edit duration.
  return segments.map((s, i) => `[0:a]atrim=start=${s.start}:end=${s.end},asetpts=PTS-STARTPTS[a${i}]`).join(';') +
    ';' + segments.map((_, i) => `[a${i}]`).join('') +
    `concat=n=${segments.length}:v=0:a=1,atempo=${rate},apad,atrim=duration=${duration},asetpts=N/SR/TB[outa]`;
}

/** Extend the current edit using quiet intervals with sampled visual continuity. */
export function selectQuietCuts({cuts, duration, silent, frames, removalFraction, motionLimit = 8, protectedRanges = []}) {
  const motion = frames?.motion ?? [];
  const interval = frames?.sampleInterval;
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(interval) || interval <= 0 ||
      !Number.isFinite(removalFraction) || removalFraction <= 0 || removalFraction > .5 ||
      !Number.isFinite(motionLimit) || motionLimit <= 0) return [];
  const budget = duration * removalFraction;
  const plan = cuts.map(cut => ({...cut}));
  const candidates = cuts.map((cut, index) => ({cut, index}))
    .filter(({cut}) => !cut.enabled && !findProtectedOverlap(cut, protectedRanges)
      && Number.isFinite(cut.start) && Number.isFinite(cut.end)
      && cut.start >= 0 && cut.end <= duration && cut.end > cut.start
      && silent.some(gap => gap.start <= cut.start && gap.end >= cut.end))
    .sort((a, b) => (b.cut.end - b.cut.start) - (a.cut.end - a.cut.start) || a.cut.start - b.cut.start);
  const selected = [];
  for (const {cut, index} of candidates) {
    const evidence = motion.filter(point => point.at > cut.start && point.at - interval < cut.end)
      .sort((a, b) => a.at - b.at);
    let covered = cut.start;
    for (const point of evidence) {
      if (!Number.isFinite(point.difference) || point.difference >= motionLimit || point.at - interval > covered + .0001) break;
      covered = Math.max(covered, point.at);
    }
    if (covered + .0001 < cut.end) continue;
    const before = retainedSegments(duration, plan).reduce((seconds, segment) => seconds + segment.end - segment.start, 0);
    plan[index].enabled = true;
    const after = retainedSegments(duration, plan).reduce((seconds, segment) => seconds + segment.end - segment.start, 0);
    if (duration - after > budget + .0001 || before - after < .05) {
      plan[index].enabled = false;
      continue;
    }
    selected.push(index);
  }
  return selected;
}
