#!/usr/bin/env node
// Capture screenshots of a browser game so you can actually LOOK at what you built.
//
// Usage:
//   node screenshot.mjs <index.html | http://url> [options]
//
// Options:
//   --out <dir>            where to write PNGs + report.json   (default: ./shots)
//   --width <px>           viewport width                      (default: 1280)
//   --height <px>          viewport height                     (default: 720)
//   --wait <ms>            wait after load before first shot   (default: 2500)
//   --frames <n>           number of screenshots               (default: 3)
//   --interval <ms>        time between screenshots            (default: 1200)
//   --keys "<plan>"        input to play during capture, comma-separated steps:
//                            KeyW:1500   hold W for 1500 ms
//                            Space       tap Space
//                            click:640x360  click at a point
//                            wait:500    pause
//                          the plan runs once after --wait, shots are spread over it
//   --modules <dir>        a node_modules folder; requests for three/phaser on
//                          jsdelivr / unpkg / esm.sh are served from it instead
//                          (use when the CDN is blocked, e.g. in a sandbox)
//   --label <name>         prefix for file names                (default: shot)
//   --scale <n>            device pixel ratio; use 2 for shots a person will look at (default: 1)
//
// Prints a JSON report: console errors, failed requests, rough FPS, and per-shot
// image stats (mean brightness, contrast, near-black / blown-out share, colour
// variety). Low contrast + low variety = flat, "programmer art" look. Lots of
// pure black = broken lighting or a blank canvas.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

// Find Playwright from the project (cwd), NODE_PATH, or next to this script.
let chromium;
for (const base of [path.join(process.cwd(), 'x.js'), import.meta.url]) {
  try { ({ chromium } = createRequire(base)('playwright')); break; } catch { /* try next */ }
}
if (!chromium) {
  console.error('Playwright not found. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

const argv = process.argv.slice(2);
if (!argv.length || argv.includes('--help')) {
  console.log(fs.readFileSync(new URL(import.meta.url)).toString().split('\n').slice(1, 27).join('\n'));
  process.exit(argv.length ? 0 : 1);
}
const target = argv[0];
const opt = (name, def) => {
  const i = argv.indexOf('--' + name);
  return i > -1 ? argv[i + 1] : def;
};
const outDir = path.resolve(opt('out', 'shots'));
const width = +opt('width', 1280);
const height = +opt('height', 720);
const waitMs = +opt('wait', 2500);
const frames = +opt('frames', 3);
const interval = +opt('interval', 1200);
const keyPlan = opt('keys', '');
const modulesDir = opt('modules', null);
const label = opt('label', 'shot');
const scale = +opt('scale', 1);
fs.mkdirSync(outDir, { recursive: true });

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.hdr': 'application/octet-stream', '.ktx2': 'application/octet-stream', '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2',
};

// Serve local files over http: ES modules and texture loads do not work from file://
let server, url = target;
if (!/^https?:\/\//.test(target)) {
  const abs = path.resolve(target);
  const root = fs.statSync(abs).isDirectory() ? abs : path.dirname(abs);
  const entry = fs.statSync(abs).isDirectory() ? 'index.html' : path.basename(abs);
  server = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      res.writeHead(404); return res.end();
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}/${entry}`;
}

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });

const errors = [], warnings = [], failed = [];
page.on('console', m => {
  if (m.type() === 'error') errors.push(m.text());
  else if (m.type() === 'warning') warnings.push(m.text());
});
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('requestfailed', r => failed.push(`${r.url()} (${r.failure()?.errorText})`));

if (modulesDir) {
  const mods = path.resolve(modulesDir);
  // https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/x.js  -> <mods>/three/examples/jsm/x.js
  await page.route(/(cdn\.jsdelivr\.net\/npm|unpkg\.com|esm\.sh)\/(@[^/]+\/)?[^/@]+(@[^/]+)?\/.+/, (route) => {
    const u = new URL(route.request().url());
    let rest = u.pathname.replace(/^\/npm\//, '/').slice(1); // three@0.170.0/build/three.module.js
    const m = rest.match(/^((?:@[^/]+\/)?[^/@]+)(?:@[^/]+)?\/(.*)$/);
    if (!m) return route.continue();
    const file = path.join(mods, m[1], m[2]);
    if (!fs.existsSync(file)) return route.continue();
    route.fulfill({ status: 200, contentType: MIME[path.extname(file)] || 'text/javascript', body: fs.readFileSync(file) });
  });
}

await page.goto(url, { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(waitMs);

// Rough FPS. Headless uses software rendering (SwiftShader), so this is far below
// what a real GPU does; use it only to compare versions of the same game.
const fps = await page.evaluate(() => new Promise(res => {
  let n = 0; const t0 = performance.now();
  const tick = () => { n++; performance.now() - t0 < 1000 ? requestAnimationFrame(tick) : res(n); };
  requestAnimationFrame(tick);
}));

// Build the input plan
const steps = keyPlan ? keyPlan.split(',').map(s => s.trim()).filter(Boolean) : [];
const planMs = steps.reduce((t, s) => {
  const [k, v] = s.split(':');
  return t + (k === 'click' ? 100 : (+v || 100));
}, 0);
const runPlan = (async () => {
  for (const s of steps) {
    const [k, v] = s.split(':');
    if (k === 'wait') await page.waitForTimeout(+v);
    else if (k === 'click') { const [x, y] = v.split('x').map(Number); await page.mouse.click(x, y); }
    else if (v) { await page.keyboard.down(k); await page.waitForTimeout(+v); await page.keyboard.up(k); }
    else await page.keyboard.press(k);
  }
})();

const gap = steps.length ? Math.max(200, planMs / Math.max(1, frames)) : interval;
const shots = [];
for (let i = 0; i < frames; i++) {
  if (i > 0) await page.waitForTimeout(gap);
  const file = path.join(outDir, `${label}-${String(i + 1).padStart(2, '0')}.png`);
  const buf = await page.screenshot({ path: file, timeout: 180000 });
  shots.push({ file, buf });
}
await runPlan;

// Image stats, computed in a scratch page so no PNG library is needed
const statPage = await browser.newPage();
const results = [];
for (const s of shots) {
  const stats = await statPage.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * img.height / img.width);
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let sum = 0, sum2 = 0, black = 0, white = 0, sat = 0; const buckets = new Set(); const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      const l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
      sum += l; sum2 += l * l;
      if (l < 8) black++; if (l > 250) white++;
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); sat += mx ? (mx - mn) / mx : 0;
      buckets.add((r >> 4) << 8 | (gg >> 4) << 4 | (b >> 4));
    }
    const mean = sum / n;
    return {
      meanBrightness: +mean.toFixed(1),
      contrast: +Math.sqrt(sum2 / n - mean * mean).toFixed(1),
      nearBlackPct: +(100 * black / n).toFixed(1),
      blownOutPct: +(100 * white / n).toFixed(1),
      saturation: +(sat / n).toFixed(2),
      colorVariety: buckets.size,
    };
  }, s.buf.toString('base64'));
  const flags = [];
  if (stats.nearBlackPct > 85) flags.push('mostly black: blank canvas, crash, or no lighting');
  if (stats.contrast < 25) flags.push('low contrast: flat / washed out');
  if (stats.colorVariety < 60) flags.push('very few colours: untextured flat shading');
  if (stats.blownOutPct > 15) flags.push('blown highlights: too much bloom/exposure');
  results.push({ file: s.file, ...stats, flags });
}

const report = {
  url, viewport: `${width}x${height}`,
  approxFpsHeadless: fps,
  consoleErrors: [...new Set(errors)].slice(0, 20),
  consoleWarnings: [...new Set(warnings)].slice(0, 10),
  failedRequests: [...new Set(failed)].slice(0, 20),
  shots: results,
};
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
console.log(`\nNow open the PNGs with the Read tool and critique them against references/visual-review.md.`);

await browser.close();
server?.close();
