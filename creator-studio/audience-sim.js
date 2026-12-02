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
 * Simulates a 100-persona audience stress-test grounded strictly in measured
 * video/audio telemetry. Explicitly an illustrative heuristic model, not a
 * guarantee of live platform distribution.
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
  let held3s = 0;
  let watchedFull = 0;
  let shared = 0;
  let saved = 0;
  let reachedSecondRing = 0;

  for (let i = 0; i < safeCount; i++) {
    const r = rand();
    let acc = 0;
    let archetype = ARCHETYPES[0];
    for (const a of ARCHETYPES) {
      acc += a.weight;
      if (r <= acc) { archetype = a; break; }
    }

    const pHold = clamp(hookScore + archetype.patienceBias + (rand() - 0.5) * 0.22);
    const didHold3s = rand() < pHold;
    const didWatch = didHold3s && rand() < clamp(retentionScore + archetype.patienceBias * 0.6 + (rand() - 0.5) * 0.2);
    const didShare = didWatch && rand() < clamp(shareBase + archetype.shareBias * 0.35);
    const didSave = didHold3s && rand() < clamp(shareBase * 1.4 + (archetype.role === 'Builder / Creator' ? 0.12 : 0));

    if (didHold3s) held3s++;
    if (didWatch) watchedFull++;
    if (didShare) { shared++; reachedSecondRing += 2 + Math.floor(rand() * 4); }
    if (didSave) saved++;

    const name = PERSONA_NAMES[i % PERSONA_NAMES.length] + (i >= PERSONA_NAMES.length ? ` #${Math.floor(i / PERSONA_NAMES.length) + 1}` : '');
    let reaction = 'Skipped in first 3s';
    if (didShare) reaction = 'Watched & shared to peers';
    else if (didSave) reaction = 'Saved for reference';
    else if (didWatch) reaction = 'Watched to payoff';
    else if (didHold3s) reaction = 'Held past 3s, dropped mid-clip';

    personas.push({
      id: i,
      name,
      role: archetype.role,
      held3s: didHold3s,
      watched: didWatch,
      shared: didShare,
      saved: didSave,
      reaction,
      x: 0.1 + rand() * 0.8,
      y: 0.12 + rand() * 0.76,
    });
  }

  const holdPct = Math.round((held3s / safeCount) * 100);
  const watchPct = Math.round((watchedFull / safeCount) * 100);
  const sharePct = Math.round((shared / safeCount) * 100);
  const savePct = Math.round((saved / safeCount) * 100);

  let classification = 'Niche hit.';
  let verdictDetail = 'Solid in-niche engagement; tighten static stretches to break out to cold scrollers.';
  if (holdPct >= 72 && sharePct >= 10) {
    classification = 'Breakout candidate.';
    verdictDetail = 'Strong 3-second hold and high simulated share propagation across both niche peers and cold scrollers.';
  } else if (holdPct < 52) {
    classification = 'Early drop risk.';
    verdictDetail = initialSilence > 0.4
      ? `Simulated cold scrollers dropped during the ${initialSilence.toFixed(1)}s opening lead-in. Trim the start before posting.`
      : 'Simulated cold scrollers dropped early; lead with a visual payoff or faster first cut.';
  }

  return {
    population: safeCount,
    holdPct,
    watchPct,
    sharePct,
    savePct,
    reachedSecondRing,
    classification,
    verdictDetail,
    personas,
    disclaimer: 'Illustrative heuristic stress-test based on your video’s measured timing and audio signals—not a live Instagram guarantee.',
  };
}
