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
  count = 100,
} = {}) {
  const safeCount = Math.max(20, Math.min(200, Number(count) || 100));
  const initialSilence = Number.isFinite(opening?.initialSilenceSeconds) ? opening.initialSilenceSeconds : 0.6;
  const cutsPer10 = Number.isFinite(telemetry?.cutsPer10Seconds) ? telemetry.cutsPer10Seconds : 2.5;
  const longestStatic = Number.isFinite(telemetry?.longestStaticSeconds) ? telemetry.longestStaticSeconds : 3.5;

  const hookScore = clamp(
    0.72
    - Math.max(0, initialSilence - 0.2) * 0.28
    + (cutsPer10 >= 3.5 ? 0.1 : cutsPer10 < 1.5 ? -0.1 : 0)
    + (audioStatus === 'audible' ? 0.08 : -0.08),
    0.15,
    0.94,
  );

  const retentionScore = clamp(
    hookScore * 0.78
    - Math.max(0, longestStatic - 2.5) * 0.07
    + (duration > 0 && duration <= 35 ? 0.1 : duration > 60 ? -0.12 : 0),
    0.1,
    0.9,
  );

  const shareBase = clamp(
    0.04 + (retentionScore * 0.14) + (goal ? 0.03 : 0) + (niche ? 0.02 : 0),
    0.02,
    0.28,
  );

  const rand = seededRandom(Math.round((duration || 18) * 100 + cutsPer10 * 37 + initialSilence * 91));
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

  // Build social graph edges between nearby / cluster peers
  const edges = [];
  for (let i = 0; i < safeCount; i++) {
    const a = personas[i];
    const neighbors = [];
    for (let j = 0; j < safeCount; j++) {
      if (i === j) continue;
      const b = personas[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 0.22) neighbors.push({j, d});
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
    const pHold = clamp(hookScore + p.patienceBias + socialBoost + (rand() - 0.5) * 0.2);
    p.held3s = rand() < pHold;
    p.watched = p.held3s && rand() < clamp(retentionScore + p.patienceBias * 0.6 + (rand() - 0.5) * 0.18);
    p.shared = p.watched && rand() < clamp(shareBase + p.shareBias * 0.35 + (p.influence >= 4 ? 0.05 : 0));
    p.saved = p.held3s && rand() < clamp(shareBase * 1.35 + (p.role === 'Builder / Creator' ? 0.12 : 0));

    if (p.shared) {
      p.reaction = 'Watched & shared to peers';
      p.why = `Strong payoff in ${niche || 'this niche'} + ${cutsPer10.toFixed(1)} cuts/10s kept attention through the end.`;
    } else if (p.saved) {
      p.reaction = 'Saved for reference';
      p.why = 'Useful structure/demo worth revisiting later.';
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

  let classification = 'Niche hit.';
  let verdictDetail = 'Solid in-niche engagement; tighten static stretches to break out to cold scrollers.';
  if (holdPct >= 70 && sharePct >= 10) {
    classification = 'Breakout candidate.';
    verdictDetail = 'Strong 3-second hold and multi-round share propagation across both niche peers and cold scrollers.';
  } else if (holdPct < 52) {
    classification = 'Early drop risk.';
    verdictDetail = initialSilence > 0.4
      ? `Simulated cold scrollers dropped during the ${initialSilence.toFixed(1)}s opening lead-in. Trim the start before posting.`
      : 'Simulated cold scrollers dropped early; lead with a visual payoff or faster first cut.';
  }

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
    disclaimer: 'Illustrative MiroFish-style multi-round heuristic stress-test grounded in your video’s measured signals—not a live Instagram guarantee.',
  };
}
