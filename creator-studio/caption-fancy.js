// Animated caption looks written as Advanced SubStation Alpha (.ass).
// The same file is drawn by JASSUB (libass in WebAssembly) in the preview and
// by FFmpeg's libass "subtitles" filter in the export, so both use one renderer.
import {cuePages, assColor, assTime, assText, display, assPlacement} from './caption-styles.js';
import {vertical916Target} from './cut-plan.js';
import {hasDevanagari} from './speech-language.js';

export const FANCY_LOOKS = {
  pop: {label: 'Pop bounce (animated)', fancy: 'pop', font: 'display', weight: 900, size: 1.35, color: '#ffffff', highlight: '#ffe14d', stroke: '#111111', box: '', position: 'middle', upper: true, mode: 'karaoke', maxWords: 3, glow: false},
  glow: {label: 'Neon sweep (animated)', fancy: 'glow', font: 'display', weight: 900, size: 1.25, color: '#e8fff3', highlight: '#39ff88', stroke: '#06140c', box: '', position: 'middle', upper: true, mode: 'karaoke', maxWords: 3, glow: true},
  rise: {label: 'Slide up (animated)', fancy: 'rise', font: 'rounded', weight: 800, size: 1.05, color: '#ffffff', highlight: '#ff7a59', stroke: '#1c1410', box: '', position: 'bottom', upper: false, mode: 'karaoke', maxWords: 4, glow: false},
  sticker: {label: 'Sticker word (animated)', fancy: 'sticker', font: 'rounded', weight: 800, size: 1.15, color: '#ffffff', highlight: '#a66bff', stroke: '#111111', box: '', position: 'bottom', upper: false, mode: 'karaoke', maxWords: 3, glow: false},
};

// Font files shipped with Cutline (SIL Open Font License), so preview and export match.
// em = unitsPerEm / (usWinAscent + usWinDescent): libass sizes a font by its full
// line height, so 1 px of ASS Fontsize draws `em` px of CSS font size.
export const FANCY_FONTS = {
  display: {family: 'Anton', file: 'vendor/fonts/Anton-Regular.ttf', em: 0.577},
  rounded: {family: 'Poppins ExtraBold', file: 'vendor/fonts/Poppins-ExtraBold.ttf', em: 0.568},
  sans: {family: 'Poppins ExtraBold', file: 'vendor/fonts/Poppins-ExtraBold.ttf', em: 0.568},
  serif: {family: 'Poppins ExtraBold', file: 'vendor/fonts/Poppins-ExtraBold.ttf', em: 0.568},
  mono: {family: 'Poppins ExtraBold', file: 'vendor/fonts/Poppins-ExtraBold.ttf', em: 0.568},
  // Poppins (Indian Type Foundry) covers Devanagari as well as Latin.
  devanagari: {family: 'Poppins ExtraBold', file: 'vendor/fonts/Poppins-ExtraBold.ttf', em: 0.568},
};

export const isFancy = style => Boolean(style?.fancy && FANCY_LOOKS[style.fancy]);

const ms = seconds => Math.max(0, Math.round(seconds * 1000));

function pageTimes(cue, pages, p) {
  const start = p === 0 ? cue.start : Math.max(cue.start, pages[p][0].start);
  const end = p === pages.length - 1 ? cue.end : Math.min(cue.end, pages[p + 1][0].start);
  return {start, end};
}

// Inline tags for one word inside a page that starts at `start` (seconds).
function wordRun(word, next, start, end, style, look) {
  const base = assColor(style.color), hl = assColor(style.highlight);
  const on = ms(Math.max(start, word.start) - start);
  const off = ms(Math.min(end, next ? next.start : end) - start);
  const text = assText(display(word.text, style));
  if (look === 'pop') {
    return `{\\c${base}\\fscx100\\fscy100\\t(${on},${on + 90},\\c${hl}\\fscx124\\fscy124)\\t(${on + 90},${on + 210},\\fscx104\\fscy104)\\t(${off},${off + 60},\\c${base}\\fscx100\\fscy100)}${text}`;
  }
  if (look === 'sticker') {
    return `{\\c${base}\\3c${assColor(style.stroke || '#000000')}\\t(${on},${on + 70},\\3c${hl}\\bord14\\frz-3)\\t(${off},${off + 70},\\3c${assColor(style.stroke || '#000000')}\\bord5\\frz0)}${text}`;
  }
  // rise: colour follows the spoken word.
  return `{\\c${base}\\t(${on},${on + 60},\\c${hl})\\t(${off},${off + 60},\\c${base})}${text}`;
}

export function fancyAssFile(cues, style, width = 1080, height = 1920) {
  const look = FANCY_LOOKS[style.fancy] ? style.fancy : 'pop';
  // Anton has no Hindi letters and libass here has no system fonts to fall back
  // on, so Hindi captions use the bundled Poppins, which includes Devanagari.
  const hindi = (cues || []).some(c => hasDevanagari(c.text) || c.words?.some(w => hasDevanagari(w.text)));
  const font = hindi ? FANCY_FONTS.devanagari : (FANCY_FONTS[style.font] || FANCY_FONTS.display);
  const size = Math.round(Math.min(width * 0.085, height * 0.08) * style.size);
  const alignment = style.position === 'top' ? 8 : style.position === 'middle' ? 5 : 2;
  const marginV = style.position === 'middle' ? 0 : Math.round(height * (style.position === 'top' ? 0.1 : 0.17));
  const outline = Math.max(3, Math.round(size / 9));
  const placed = assPlacement(style, width, height);
  const x = placed ? placed.x : Math.round(width / 2);
  const y = placed ? placed.y : style.position === 'top' ? marginV : style.position === 'middle' ? Math.round(height / 2) : height - marginV;
  const an = placed ? 5 : alignment;
  const at = placed ? placed.tag : '';
  const margins = placed ? `${placed.margin},${placed.margin},0` : '0,0,0';
  const lines = [
    '[Script Info]', 'Title: Cutline animated captions', 'ScriptType: v4.00+', `PlayResX: ${width}`, `PlayResY: ${height}`, 'WrapStyle: 0', 'ScaledBorderAndShadow: yes', '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Cutline,${font.family},${size},${assColor(style.highlight)},${assColor(style.color)},${assColor(style.stroke || '#000000')},${assColor('#000000', 0.45)},0,0,0,0,100,100,1,0,1,${outline},${Math.round(size / 18)},${alignment},${Math.round(width * 0.07)},${Math.round(width * 0.07)},${marginV},1`,
    `Style: Glow,${font.family},${size},${assColor(style.highlight)},${assColor(style.highlight, 0.35)},${assColor(style.highlight)},${assColor('#000000', 1)},0,0,0,0,100,100,1,0,1,${outline * 2},0,${alignment},${Math.round(width * 0.07)},${Math.round(width * 0.07)},${marginV},1`,
    '', '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];
  for (const cue of cues || []) {
    const pages = cuePages(cue, style);
    pages.forEach((page, p) => {
      const {start, end} = pageTimes(cue, pages, p);
      if (end <= start) return;
      const span = `${assTime(start)},${assTime(end)}`;
      if (look === 'glow') {
        // Sweep fill (\kf) on a crisp layer over a blurred glow layer that sweeps with it.
        let cursor = start, crisp = '', glow = '';
        page.forEach((word, i) => {
          const until = i === page.length - 1 ? end : Math.max(cursor, Math.min(end, page[i + 1].start));
          const k = Math.max(1, Math.round((until - cursor) * 100));
          const text = assText(display(word.text, style)) + (i < page.length - 1 ? ' ' : '');
          crisp += `{\\kf${k}}${text}`;
          glow += `{\\kf${k}}${text}`;
          cursor = until;
        });
        const enter = `\\fad(120,100)\\t(0,160,\\fscx100\\fscy100)`;
        lines.push(`Dialogue: 0,${span},Glow,,${margins},,{${at}\\blur12\\fscx92\\fscy92${enter}}${glow}`);
        lines.push(`Dialogue: 1,${span},Cutline,,${margins},,{${at}\\blur1\\fscx92\\fscy92${enter}}${crisp}`);
        return;
      }
      const runs = page.map((word, i) => wordRun(word, page[i + 1], start, end, style, look)).join(' ');
      const enter = look === 'rise'
        ? `\\an${an}\\move(${x},${y + Math.round(size * 0.9)},${x},${y},0,180)\\fad(140,90)`
        : `${at}\\fad(80,80)`;
      lines.push(`Dialogue: 0,${span},Cutline,,${margins},,{${enter}}${runs}`);
    });
  }
  return lines.join('\n') + '\n';
}

// Draws animated captions over the preview video with JASSUB. Returns a controller
// with update(cues, style) and destroy(). Loads the renderer only when first used.
export async function createFancyPreview(video, {baseUrl}) {
  const {default: JASSUB} = await import(new URL('vendor/jassub/jassub.js', baseUrl).href);
  const fonts = {};
  for (const font of Object.values(FANCY_FONTS)) fonts[font.family.toLowerCase()] = new URL(font.file, baseUrl).href;
  let instance = null, content = '';
  const frame = () => vertical916Target({width: video.videoWidth, height: video.videoHeight}) || {width: 1080, height: 1920};
  // JASSUB fits its canvas to the source picture. The preview shows (and the export keeps)
  // only the 9:16 middle of a wider clip, so there the canvas covers the preview box instead.
  function fitToReel(renderer) {
    const fitToSource = renderer.resize.bind(renderer);
    renderer.resize = async (force = video.paused, width, height) => {
      const {width: w, height: h} = frame();
      if (!video.videoWidth || Math.abs(video.videoWidth / video.videoHeight - w / h) < 0.02) return fitToSource(force, width, height);
      const size = renderer._computeRenderSize(video.clientWidth, video.clientHeight);
      Object.assign(renderer._canvas.style, {width: `${video.clientWidth}px`, height: `${video.clientHeight}px`,
        left: `${video.offsetLeft}px`, top: `${video.offsetTop}px`});
      await renderer.renderer._resizeCanvas(Math.round(size.width), Math.round(size.height), w, h);
      if (renderer._lastDemandTime) await renderer._demandRender(force);
    };
  }
  return {
    async update(cues, style) {
      const {width, height} = frame();
      const next = fancyAssFile(cues, style, width, height);
      if (next === content && instance) return;
      content = next;
      if (!instance) {
        instance = new JASSUB({video, subContent: content, availableFonts: fonts, defaultFont: 'anton', queryFonts: false});
        fitToReel(instance);
        await instance.ready;
      } else {
        await instance.ready;
        await instance.renderer.setTrack(content);
      }
    },
    async destroy() {
      const old = instance; instance = null; content = '';
      await old?.destroy();
    },
  };
}
