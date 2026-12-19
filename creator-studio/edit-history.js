function cloneState(s) {
  return {
    cuts: Array.isArray(s?.cuts) ? s.cuts.map(c => ({...c})) : [],
    speed: String(s?.speed || '1'),
    cameraAngles: Array.isArray(s?.cameraAngles) ? s.cameraAngles.map(a => ({...a})) : [],
    cues: Array.isArray(s?.cues) ? s.cues.map(c => ({...c, ...(Array.isArray(c.words) ? {words: c.words.map(w => ({...w}))} : {})})) : [],
    captionColor: s?.captionColor || '#ffffff',
    captionStyle: s?.captionStyle ? {...s.captionStyle} : null,
    burn: s?.burn !== false,
    postCopy: s?.postCopy || '',
    voiceVolume: String(s?.voiceVolume ?? '1'),
    musicVolume: String(s?.musicVolume ?? '0.35'),
    musicFile: s?.musicFile || null,
    musicLabel: s?.musicLabel || '',
    musicCredit: s?.musicCredit || '',
    musicOffset: Number.isFinite(s?.musicOffset) ? s.musicOffset : 0,
    protectCaptions: s?.protectCaptions !== false,
    keepPhrases: s?.keepPhrases || '',
  };
}

/**
 * Undo/redo stack for all Reel mutations (cuts, hooks, speed, camera angles,
 * captions, post copy, and background music).
 */
export function createEditHistory(maxEntries = 40) {
  const undoStack = [];
  const redoStack = [];

  return {
    push(snapshot, label = 'Edit') {
      undoStack.push({snapshot: cloneState(snapshot), label});
      if (undoStack.length > maxEntries) undoStack.shift();
      redoStack.length = 0;
    },
    undo(currentSnapshot) {
      if (!undoStack.length) return null;
      const entry = undoStack.pop();
      redoStack.push({snapshot: cloneState(currentSnapshot), label: entry.label});
      return entry;
    },
    redo(currentSnapshot) {
      if (!redoStack.length) return null;
      const entry = redoStack.pop();
      undoStack.push({snapshot: cloneState(currentSnapshot), label: entry.label});
      return entry;
    },
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,
    lastLabel: () => undoStack[undoStack.length - 1]?.label || '',
    clear() {
      undoStack.length = 0;
      redoStack.length = 0;
    },
  };
}
