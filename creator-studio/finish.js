import {zipSync,strToU8} from './vendor/fflate/browser.js';

export function editedCaptions(cues, segments) {
  let elapsed = 0;
  const result = [];
  for (const segment of segments) {
    for (const cue of cues) {
      const start = Math.max(segment.start, cue.start);
      const end = Math.min(segment.end, cue.end);
      if (end > start && cue.text.trim()) result.push({text:cue.text, start:elapsed + start - segment.start, end:elapsed + end - segment.start});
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

export function captionImage(text, width, height, color) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  const size = Math.max(12, Math.round(Math.min(width * .055, height * .07)));
  ctx.font = 'bold ' + size + 'px system-ui';
  ctx.textAlign = 'center';
  const lines = [];
  let line = '';
  for (const word of text.trim().split(/\s+/)) {
    if (line && ctx.measureText(line + ' ' + word).width > width * .78) { lines.push(line); line = ''; }
    line += (line ? ' ' : '') + word;
  }
  lines.push(line);
  const leading = size * 1.25;
  lines.forEach((value,i) => {
    const y = height * .78 - (lines.length - 1 - i) * leading;
    ctx.lineWidth = Math.max(2,size / 8); ctx.strokeStyle = '#171620';
    ctx.strokeText(value,width/2,y,width*.82);
    ctx.fillStyle=color; ctx.fillText(value,width/2,y,width*.82);
  });
  return canvas;
}
export async function png(canvas) {
  const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
  if (!blob) throw Error('Could not render the image.');
  return new Uint8Array(await blob.arrayBuffer());
}
export function makePack(video, cover, cues, copy) {
  return zipSync({'edited.mp4':video,'cover.png':cover,'captions.srt':strToU8(subtitleFile(cues)),'post.txt':strToU8(copy)}, {level:0});
}
