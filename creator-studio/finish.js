import {zipSync,strToU8} from './vendor/fflate/browser.js';

// Map source-time captions onto the edited timeline. Cues keep only the words
// that survive the cuts, with word times shifted the same way.
export function editedCaptions(cues, segments) {
  let elapsed = 0;
  const result = [];
  for (const segment of segments) {
    const shift = elapsed - segment.start;
    for (const cue of cues) {
      const start = Math.max(segment.start, cue.start);
      const end = Math.min(segment.end, cue.end);
      if (end <= start || !cue.text.trim()) continue;
      if (Array.isArray(cue.words) && cue.words.length) {
        const words = cue.words
          .filter(w => (w.start + w.end) / 2 >= start && (w.start + w.end) / 2 < end)
          .map(w => ({...w, start: Math.max(start, w.start) + shift, end: Math.min(end, w.end) + shift}));
        if (!words.length) continue;
        result.push({text: words.map(w => w.text).join(' '), start: start + shift, end: end + shift, words});
      } else {
        result.push({text: cue.text, start: start + shift, end: end + shift});
      }
    }
    elapsed += segment.end - segment.start;
  }
  return result.sort((a,b) => a.start - b.start);
}

function stamp(seconds) {
  const date = new Date(Math.round(seconds * 1000));
  return date.toISOString().slice(11,23).replace('.', ',');
}
export function subtitleFile(cues) {
  return cues.map((cue,i) => (i+1) + '\n' + stamp(cue.start) + ' --> ' + stamp(cue.end) + '\n' + cue.text + '\n').join('\n');
}

// FFmpeg concat list that plays caption images at their times, with a blank
// image in the gaps, so the export overlays one timed image stream.
export function captionOverlayList(states, names, blank) {
  const lines = ['ffconcat version 1.0'];
  let cursor = 0;
  const add = (name, seconds) => { if (seconds > 0.0005) lines.push(`file '${name}'`, `duration ${seconds.toFixed(3)}`); };
  states.forEach((item, i) => {
    add(blank, item.start - cursor);
    add(names[i], item.end - Math.max(cursor, item.start));
    cursor = Math.max(cursor, item.end);
  });
  // The concat demuxer needs the last file repeated for its duration to count.
  lines.push(`file '${blank}'`, 'duration 0.040', `file '${blank}'`);
  return lines.join('\n') + '\n';
}
export async function png(canvas) {
  const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
  if (!blob) throw Error('Could not render the image.');
  return new Uint8Array(await blob.arrayBuffer());
}
export function makePack(video, cover, cues, copy, ass = '') {
  const files = {'edited.mp4':video,'cover.png':cover,'captions.srt':strToU8(subtitleFile(cues)),'post.txt':strToU8(copy)};
  if (ass) files['captions.ass'] = strToU8(ass);
  return zipSync(files, {level:0});
}
