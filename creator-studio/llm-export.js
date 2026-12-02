function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function formatMetric(value, suffix = '') {
  if (value === null || value === undefined || value === '') return 'unavailable';
  return `${value}${suffix}`;
}

/**
 * Formats all non-sensitive Cutline page findings into a Markdown brief
 * ready to paste into Codex, ChatGPT, Claude, or Gemini.
 */
export function buildLlmExportMarkdown({
  generatedAt = new Date().toISOString(),
  studioName = 'Creator pre-flight studio',
  editorial = {},
  timeline = {},
  opening = null,
  editPlan = null,
  pattern = null,
  verdict = null,
  historySummary = '',
  accountReels = [],
  liveInsight = null,
  audienceSim = null,
} = {}) {
  const lines = [
    `# Cutline Pre-Flight Findings (${studioName || 'Creator pre-flight studio'})`,
    `Generated: ${generatedAt}`,
    '',
    '## 1. Creator Context',
    `- **Niche:** ${editorial.niche || 'Not set'}`,
    `- **Video goal:** ${editorial.goal || 'Not set'}`,
    `- **Selected format pattern:** ${pattern?.title || pattern?.id || 'None'}`,
    `- **Cover title:** ${editorial.title || 'None'}`,
    `- **Series notes shared:** ${editorial.shareCanon ? (editorial.canon || 'Enabled (empty)') : 'Kept private (not included)'}`,
    '',
    '## 2. Video & Opening Analysis',
    `- **Source:** ${timeline.analysedRealVideo ? 'Local video analyzed' : timeline.illustrativeSample ? 'Illustrative sample project' : 'No video analyzed yet'}`,
    `- **Duration:** ${formatMetric(timeline.durationSeconds, 's')}`,
    `- **Audio status:** ${timeline.audioStatus || 'unknown'}`,
    `- **Pacing style:** ${timeline.pacingStyle || 'unknown'}`,
  ];

  if (verdict?.headline || verdict?.summary) {
    lines.push(`- **Creator verdict:** ${cleanText(verdict.headline)}${verdict.summary ? ` — ${cleanText(verdict.summary)}` : ''}`);
  }

  if (opening) {
    lines.push(
      `- **Opening (first 3s):** ${opening.status || 'unknown'} — ${cleanText(opening.summary || opening.reason || '')}`,
      `- **Opening silence:** ${formatMetric(opening.initialSilenceSeconds, 's')}`,
    );
  }

  if (timeline.telemetry) {
    const t = timeline.telemetry;
    lines.push(
      '',
      '## 3. Measured Telemetry',
      `- **Visual changes / cuts detected:** ${formatMetric(t.cutCount)} (${formatMetric(t.cutsPer10Seconds)} per 10s)`,
      `- **Longest static interval:** ${formatMetric(t.longestStaticSeconds, 's')}`,
      `- **Silent / quiet segments:** ${formatMetric(t.quietSegmentCount)}`,
      `- **Clipped audio peaks:** ${formatMetric(t.clippedPeaks)}`,
    );
  }

  lines.push('', '## 4. Pre-Flight Findings');
  if (Array.isArray(timeline.findings) && timeline.findings.length) {
    for (const item of timeline.findings) {
      const at = item.at !== undefined && item.at !== null ? `[${item.at}s] ` : '';
      const source = item.source ? ` _(${item.source})_` : '';
      lines.push(`- ${at}**${cleanText(item.title)}**: ${cleanText(item.detail)}${source}`);
    }
  } else {
    lines.push('- No findings recorded yet.');
  }

  if (editPlan) {
    const enabledCuts = Array.isArray(editPlan.cuts) ? editPlan.cuts.filter(c => c.enabled !== false) : [];
    lines.push(
      '',
      '## 5. Current Edit & Cut Plan',
      `- **Enabled cuts:** ${enabledCuts.length}`,
      `- **Total time removed:** ${formatMetric(editPlan.removedSeconds, 's')}`,
      `- **Resulting duration:** ${formatMetric(editPlan.outputDurationSeconds, 's')}`,
    );
    for (const cut of enabledCuts.slice(0, 12)) {
      lines.push(`  - Cut ${cut.start}s → ${cut.end}s${cut.reason ? ` (${cleanText(cut.reason)})` : ''}`);
    }
  }

  if (cleanText(historySummary)) {
    lines.push('', '## 6. Historical Posts Comparison', cleanText(historySummary));
  }

  if (liveInsight?.caption || liveInsight?.metrics) {
    lines.push(
      '',
      '## 7. Active Live Reel Insight',
      `- **Reel:** ${cleanText(liveInsight.caption || 'Selected Reel')}`,
      `- **Metrics:** ${Object.entries(liveInsight.metrics || {}).map(([k, v]) => `${k}: ${v ?? '—'}`).join(', ')}`,
    );
  }

  if (Array.isArray(accountReels) && accountReels.length) {
    lines.push('', '## 8. Connected Account Reels (Latest Visible)');
    for (const reel of accountReels.slice(0, 15)) {
      lines.push(`- **${cleanText(reel.title)}** (${cleanText(reel.meta)}): ${cleanText(reel.metrics)}`);
    }
  }

  if (audienceSim) {
    lines.push(
      '',
      '## 8b. Audience Simulator (Heuristic Stress-Test)',
      `- **Classification:** ${cleanText(audienceSim.classification)} — ${cleanText(audienceSim.verdictDetail)}`,
      `- **Simulated 3s hold:** ${audienceSim.holdPct}% · **Full watch:** ${audienceSim.watchPct}% · **Share trigger:** ${audienceSim.sharePct}% · **2nd-ring reach:** +${audienceSim.reachedSecondRing}`,
    );
  }

  lines.push(
    '',
    '## 9. Request for Codex / LLM',
    'Based strictly on the measured evidence above:',
    '1. Identify the top 3 retention or hook risks in the first 3 seconds and pacing.',
    '2. Suggest specific timestamped edits, hook/caption rewrites, and cover improvements.',
    '3. Flag any missing measurements or next-post experiments to run this week.',
  );

  return lines.join('\n');
}
