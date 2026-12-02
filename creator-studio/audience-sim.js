const PERSONA_NAMES = [
  'Priya Nair', 'Aarsh Mehta', 'Rosario Vega', 'Marcus Cole', 'Elena Rostova',
  'Devon Brooks', 'Sora Takahashi', 'Liam O’Connor', 'Nadia Al-Mansoor', 'Kai Lindqvist',
  'Zara Patel', 'Mateo Silva', 'Chloe Kim', 'Noah Vance', 'Ananya Rao',
  'Lucas Weber', 'Maya Lin', 'Tariq Hassan', 'Hannah Park', 'Owen Wright',
];

const ARCHETYPES = [
  {role: 'Cold scroller', weight: 0.42, patienceBias: -0.22, shareBias: -0.05},
  {role: 'Niche peer', weight: 0.28, patienceBias: 0.18, shareBias: 0.15},
  {role: 'Builder / Creator', weight: 0.18, patienceBias: 0.25, shareBias: 0.22},
  {role: 'Skeptical viewer', weight: 0.12, patienceBias: -0.1, shareBias: 0.05},
];

function clamp(val, min = 0, max = 1) {
  return Math.max(min, Math.min(max, val));
}

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * MiroFish-style multi-round social graph & AI persona propagation simulator
 * grounded strictly in measured video/audio telemetry.
 */
export function simulateAudiencePropagation({
  duration = 0,
  opening = null,
  telemetry = null,
  audioStatus = 'unknown',
  niche = '',
  goal = '',
  seriesNotes = '',
  formatName = '',
  captionCount = 0,
  hasMusic = false,
  cameraAngleCount = 0,
  appliedCutsCount = 0,
  playbackSpeed = 1,
  count = 100,
} = {}) {
  const safeCount = Math.max(20, Math.min(1000, Math.floor(Number(count)) || 100));
  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 18;
  const initialSilence = Number.isFinite(opening?.initialSilenceSeconds) ? opening.initialSilenceSeconds : 0;
  const cadence = telemetry?.cutsPer10s ?? telemetry?.cutsPer10Seconds;
  const cutsPer10 = Number.isFinite(cadence) ? cadence : 2.5;
  const longestShot = telemetry?.maxStaticSeconds ?? telemetry?.longestStaticSeconds;
  const longestStatic = Number.isFinite(longestShot) ? longestShot : 3.5;

  const captionBoost = captionCount > 0 ? 0.08 : 0;
  const musicBoost = hasMusic ? 0.06 : 0;
  const cameraBoost = cameraAngleCount > 0 ? Math.min(0.09, cameraAngleCount * 0.025) : 0;
  const cutBoost = appliedCutsCount > 0 ? Math.min(0.08, appliedCutsCount * 0.02) : 0;
  const speedBoost = playbackSpeed > 1 && playbackSpeed <= 1.25 ? 0.04 : 0;
  const contextBoost = seriesNotes?.trim() ? 0.04 : 0;

  const hookScore = clamp(
    0.68
    - Math.max(0, initialSilence - 0.2) * 0.28
    + (cutsPer10 >= 3.5 ? 0.1 : cutsPer10 < 1.5 ? -0.1 : 0)
    + (audioStatus === 'audible' ? 0.07 : 0)
    + captionBoost
    + (cameraAngleCount > 0 ? 0.04 : 0)
    + cutBoost * 0.5,
    0.15,
    0.96,
  );

  const effectiveStatic = Math.max(0.5, longestStatic - (cameraAngleCount > 0 ? 1.4 : 0) - (appliedCutsCount > 0 ? 0.7 : 0));
  const retentionScore = clamp(
    hookScore * 0.78
    - Math.max(0, effectiveStatic - 2.5) * 0.07
    + (safeDuration <= 35 ? 0.1 : safeDuration > 60 ? -0.12 : 0)
    + musicBoost
    + cameraBoost
    + speedBoost,
    0.1,
    0.93,
  );

  const shareBase = clamp(
    0.04 + (retentionScore * 0.14) + (goal ? 0.03 : 0) + (niche ? 0.02 : 0) + contextBoost + (hasMusic ? 0.02 : 0),
    0.02,
    0.34,
  );

  const rand = seededRandom(Math.round(safeDuration * 100 + cutsPer10 * 37 + initialSilence * 91 + safeCount));
  const personas = [];
  for (let i = 0; i < safeCount; i++) {
    const r = rand();
    let acc = 0;
    let archetype = ARCHETYPES[0];
    for (const a of ARCHETYPES) {
      acc += a.weight;
      if (r <= acc) { archetype = a; break; }
    }
    const name = PERSONA_NAMES[i % PERSONA_NAMES.length] + (i >= PERSONA_NAMES.length ? ` #${Math.floor(i / PERSONA_NAMES.length) + 1}` : '');
    const influence = 1 + Math.floor(rand() * 5);
    personas.push({
      id: i,
      name,
      role: archetype.role,
      patienceBias: archetype.patienceBias,
      shareBias: archetype.shareBias,
      influence,
      x: 0.08 + rand() * 0.84,
      y: 0.1 + rand() * 0.8,
      reachedRound: null,
      referredBy: null,
      held3s: false,
      watched: false,
      shared: false,
      saved: false,
      reaction: 'Not reached in this simulation',
      why: '',
    });
  }

  // Build social graph edges using a 6x6 spatial grid for fast scaling up to 1000+ personas
  const gridCols = 6;
  const grid = Array.from({length: gridCols * gridCols}, () => []);
  const cellOf = (p) => Math.min(gridCols - 1, Math.max(0, Math.floor(p.y * gridCols))) * gridCols + Math.min(gridCols - 1, Math.max(0, Math.floor(p.x * gridCols)));
  for (const p of personas) grid[cellOf(p)].push(p);

  const edges = [];
  for (let i = 0; i < safeCount; i++) {
    const a = personas[i];
    const cx = Math.min(gridCols - 1, Math.max(0, Math.floor(a.x * gridCols)));
    const cy = Math.min(gridCols - 1, Math.max(0, Math.floor(a.y * gridCols)));
    const neighbors = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= gridCols || ny < 0 || ny >= gridCols) continue;
        for (const b of grid[ny * gridCols + nx]) {
          if (b.id === i) continue;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 0.22) neighbors.push({j: b.id, d});
        }
      }
    }
    neighbors.sort((u, v) => u.d - v.d);
    for (const {j} of neighbors.slice(0, Math.min(3, a.influence))) {
      edges.push({from: i, to: j});
    }
  }

  const adj = Array.from({length: safeCount}, () => []);
  for (const e of edges) adj[e.from].push(e.to);

  function evaluatePersona(p, round, referrerName = null) {
    p.reachedRound = round;
    p.referredBy = referrerName;
    const socialBoost = referrerName ? 0.08 : 0;
    const muted = p.id % 2 === 0;
    p.listening = muted ? 'Sound off' : 'Sound on';
    const visualOpening = Number.isFinite(opening?.averageMotion) ? clamp(opening.averageMotion / 20) : 0.5;
    const viewingAdjustment = muted ? (visualOpening - 0.5) * 0.24 + (captionCount ? 0.08 : 0) : 0;
    const readingPenalty = p.role === 'Niche peer' && cutsPer10 * playbackSpeed > 6 ? 0.12 : 0;
    const pHold = clamp(hookScore + viewingAdjustment - readingPenalty + p.patienceBias + socialBoost + (rand() - 0.5) * 0.2);
    p.held3s = rand() < pHold;
    p.watched = p.held3s && rand() < clamp(retentionScore + p.patienceBias * 0.6 + (rand() - 0.5) * 0.18);
    p.shared = p.watched && rand() < clamp(shareBase + p.shareBias * 0.35 + (p.influence >= 4 ? 0.05 : 0));
    p.saved = p.held3s && rand() < clamp(shareBase * 1.35 + (p.role === 'Builder / Creator' ? 0.12 : 0));

    if (p.shared) {
      p.reaction = 'Watched & shared to peers';
      p.why = `This viewer reached the end and shared in the simulation. The clip averaged ${cutsPer10.toFixed(1)} cuts per 10 seconds.`;
    } else if (p.saved) {
      p.reaction = 'Saved for reference';
      p.why = 'The simulated viewer saved the clip under this scenario’s assumptions.';
    } else if (p.watched) {
      p.reaction = 'Watched to payoff';
      p.why = 'Held attention through the full clip without sharing.';
    } else if (p.held3s) {
      p.reaction = 'Held past 3s, dropped mid-clip';
      p.why = longestStatic >= 2.5
        ? `Lost momentum during a ${longestStatic.toFixed(1)}s static stretch.`
        : 'Watched the hook but dropped before the final payoff.';
    } else {
      p.reaction = 'Skipped in first 3s';
      p.why = initialSilence > 0.35
        ? `Skipped during the ${initialSilence.toFixed(1)}s opening quietness.`
        : 'Cold scroll past the opening frame.';
    }
  }

  // Multi-round propagation (4 MiroFish rounds)
  const seedCount = Math.max(8, Math.round(safeCount * 0.25));
  const rounds = [];
  let frontier = personas.slice(0, seedCount);
  for (let round = 1; round <= 4; round++) {
    let roundHeld = 0;
    let roundShared = 0;
    const nextFrontier = [];
    for (const p of frontier) {
      if (p.reachedRound !== null) continue;
      evaluatePersona(p, round, p._referrer || null);
      if (p.held3s) roundHeld++;
      if (p.shared) {
        roundShared++;
        for (const targetIdx of adj[p.id]) {
          const target = personas[targetIdx];
          if (target.reachedRound === null && !target._queued) {
            target._queued = true;
            target._referrer = p.name;
            nextFrontier.push(target);
          }
        }
      }
    }
    // Cold-explore trickle for unreached nodes in later rounds if engagement is healthy
    if (round < 4 && roundHeld > 0) {
      for (const candidate of personas) {
        if (nextFrontier.length >= Math.round(safeCount * 0.28)) break;
        if (candidate.reachedRound === null && !candidate._queued && rand() < 0.22) {
          candidate._queued = true;
          nextFrontier.push(candidate);
        }
      }
    }
    rounds.push({round, reached: frontier.length, held: roundHeld, shared: roundShared});
    frontier = nextFrontier;
  }

  const reached = personas.filter(p => p.reachedRound !== null);
  const denom = Math.max(1, reached.length);
  const held3s = reached.filter(p => p.held3s).length;
  const watchedFull = reached.filter(p => p.watched).length;
  const shared = reached.filter(p => p.shared).length;
  const saved = reached.filter(p => p.saved).length;
  const secondRing = reached.filter(p => p.referredBy !== null).length;

  const holdPct = Math.round((held3s / denom) * 100);
  const watchPct = Math.round((watchedFull / denom) * 100);
  const sharePct = Math.round((shared / denom) * 100);
  const savePct = Math.round((saved / denom) * 100);

  let classification = 'Mixed response in this simulation.';
  let verdictDetail = 'Solid in-niche engagement; tighten static stretches to break out to cold scrollers.';
  if (holdPct >= 70 && sharePct >= 10) {
    classification = 'Strong response in this simulation.';
    verdictDetail = 'Strong 3-second hold and multi-round share propagation across both niche peers and cold scrollers.';
  } else if (holdPct < 52) {
    classification = 'Early drop in this simulation.';
    verdictDetail = initialSilence > 0.4
      ? `Simulated cold scrollers dropped during the ${initialSilence.toFixed(1)}s opening lead-in. Trim the start before posting.`
      : 'Simulated cold scrollers dropped early; lead with a visual payoff or faster first cut.';
  }

  // Synthesize automated edit directives from the persona stress test & creator context
  const needsPaceBoost = cutsPer10 < 2.4 || longestStatic >= 2.8 || holdPct < 68;
  const recommendedSpeed = cutsPer10 < 1.8 ? 1.15 : needsPaceBoost ? 1.1 : 1;
  const cutBudgetFraction = initialSilence > 0.35 || longestStatic > 3 ? 0.28 : 0.18;

  const lowerContext = `${niche} ${goal} ${seriesNotes} ${formatName}`.toLowerCase();
  let musicPresetId = 'tech-120';
  let musicReason = 'Clean rhythmic pulse to bridge cuts without distracting from speech.';
  if (/story|vlog|day|behind|journal|calm|lofi|personal/.test(lowerContext)) {
    musicPresetId = 'lofi-85';
    musicReason = 'Warm 85 BPM bed keeps story pacing natural for niche peers.';
  } else if (/reveal|secret|mistake|warning|suspense|hook|fix|hack/.test(lowerContext)) {
    musicPresetId = 'suspense-110';
    musicReason = '110 BPM tension build holds cold scrollers through the 3s hook.';
  } else if (/fast|edit|challenge|gym|hype|sprint|phonk|energy/.test(lowerContext) || cutsPer10 >= 4) {
    musicPresetId = 'phonk-140';
    musicReason = '140 BPM high-energy drive matches rapid cut cadence.';
  }

  const cameraAngles = [];
  if (safeDuration >= 2.5) {
    cameraAngles.push({start: 0, end: Math.min(3, safeDuration), zoom: 1.12, panX: 0, panY: -0.04, label: 'Hook punch-in 9:16 (1.12×)'});
  }
  const midStart = Math.min(safeDuration * 0.35, Math.max(3, safeDuration - 3));
  const midEnd = Math.min(safeDuration, midStart + Math.max(2.2, Math.min(4.5, longestStatic)));
  if (midEnd - midStart >= 1.2) {
    cameraAngles.push({start: Number(midStart.toFixed(2)), end: Number(midEnd.toFixed(2)), zoom: 1.18, panX: 0.015, panY: -0.05, label: 'Mid-clip 9:16 tight angle (1.18×)'});
  }
  if (safeDuration >= 8) {
    const payoffStart = Number((safeDuration * 0.72).toFixed(2));
    const payoffEnd = Number(Math.min(safeDuration, payoffStart + 3).toFixed(2));
    if (payoffEnd - payoffStart >= 1.2) {
      cameraAngles.push({start: payoffStart, end: payoffEnd, zoom: 1.08, panX: -0.015, panY: -0.02, label: 'Payoff 9:16 angle (1.08×)'});
    }
  }

  const editDirectives = {
    applyCuts: true,
    cutBudgetFraction,
    speed: recommendedSpeed,
    musicPresetId,
    musicReason,
    voiceVolume: audioStatus === 'no-track' ? 0 : 1,
    musicVolume: audioStatus === 'audible' ? 0.25 : 0.55,
    cameraAngles,
    captionColor: holdPct < 60 ? '#ffe66d' : '#ffffff',
    burnCaptions: true,
    contextSummary: [niche, goal, formatName].filter(Boolean).join(' · ') || 'General short-form Reel',
  };

  return {
    population: safeCount,
    reachedCount: reached.length,
    holdPct,
    watchPct,
    sharePct,
    savePct,
    reachedSecondRing: secondRing,
    classification,
    verdictDetail,
    rounds,
    edges,
    personas,
    editDirectives,
    disclaimer: 'Illustration based on assumed viewer behaviors and simple rules. These numbers are not calibrated predictions of Instagram performance or real audience reactions.',
  };
}
