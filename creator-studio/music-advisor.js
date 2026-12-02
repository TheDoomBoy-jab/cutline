/**
 * Derives a pacing- and niche-matched Instagram trending audio brief from
 * measured video/audio telemetry and creator context.
 */
export function buildMusicBrief({
  niche = '',
  goal = '',
  pacingStyle = 'unknown',
  cutsPer10Seconds = null,
  audioStatus = 'unknown',
  duration = 0,
} = {}) {
  const hasVoice = audioStatus === 'audible';
  const fast = pacingStyle === 'fast' || (Number.isFinite(cutsPer10Seconds) && cutsPer10Seconds >= 4);
  const slow = pacingStyle === 'slow' || (Number.isFinite(cutsPer10Seconds) && cutsPer10Seconds > 0 && cutsPer10Seconds < 2);

  const bpmRange = fast ? '125–145 BPM' : slow ? '75–98 BPM' : '100–124 BPM';
  const role = hasVoice
    ? 'Instrumental / low-key background bed (keep at 12–20% volume so speech stays crisp).'
    : 'Beat-driven trending audio (65–85% volume; align your opening cut to the first downbeat).';

  const cleanNiche = String(niche || '').trim();
  const cleanGoal = String(goal || '').trim();
  const vibe = fast
    ? 'Upbeat electronic, phonk, or crisp trap percussion'
    : slow
      ? 'Warm lo-fi, ambient acoustic, or cinematic build'
      : 'Clean modern pop-instrumental or minimal tech groove';

  const searchTopic = [cleanNiche, cleanGoal].filter(Boolean).join(' ').split(/\s+/).slice(0, 4).join(' ') || 'reels trending';

  return {
    bpmRange,
    vibe,
    role,
    hasVoice,
    recommendedMusicVolume: hasVoice ? 0.18 : 0.75,
    searchTopic,
    summary: `${bpmRange} · ${vibe}. ${role}`,
    durationSeconds: Number.isFinite(duration) ? duration : 0,
  };
}

/** Extracts and ranks trending audio tracks from SocialKit public Reel results. */
export function extractTrendingSounds(reels = []) {
  if (!Array.isArray(reels)) return [];
  const sounds = [];
  for (const reel of reels) {
    if (!reel?.audio?.title) continue;
    sounds.push({
      title: reel.audio.title,
      artist: reel.audio.artist || '',
      audioId: reel.audio.audioId || '',
      isOriginal: Boolean(reel.audio.isOriginal),
      views: reel.views ?? null,
      reelUrl: reel.url,
      username: reel.username || '',
    });
  }
  return sounds.sort((a, b) => (b.views ?? 0) - (a.views ?? 0));
}
