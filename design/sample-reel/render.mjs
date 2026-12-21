// Renders the sample Reel (creator-studio/sample-reel.mp4) frame by frame.
//   npm i three@0.170 playwright, serve this folder on :8099, then
//   node render.mjs 0 420 frames/      (14 s at 30 fps; split the range to run in parallel)
//   ffmpeg -framerate 30 -i frames/%04d.jpg ... with the voice lines from voice.py
// Voice line starts: 1.30, 4.25, 7.35 and 11.30 s. Scene changes: 3.80, 6.95, 10.80 s.
import {mkdirSync, writeFileSync} from 'node:fs';
import {chromium} from 'playwright';

const [from, to, out = 'frames'] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
mkdirSync(out, {recursive: true});
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport: {width: 720, height: 1280}});
await page.goto('http://localhost:8099/index.html');
await page.waitForFunction(() => window.ready);
for (let frame = from; frame < to; frame++) {
  const jpeg = await page.evaluate(t => { window.seek(t); return document.querySelector('canvas').toDataURL('image/jpeg', 0.94); }, frame / 30);
  writeFileSync(`${out}/${String(frame).padStart(4, '0')}.jpg`, Buffer.from(jpeg.split(',')[1], 'base64'));
}
await browser.close();
