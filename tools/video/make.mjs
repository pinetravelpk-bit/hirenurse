#!/usr/bin/env node
// Explainer videos made from the site's own page content.
//   node tools/video/make.mjs <outdir> <path> [<path> ...]      e.g. services/home-nursing-care
// Needs: ffmpeg, playwright (chromium), python3 with piper-tts, and a piper voice (HN_VOICE=/path/voice.onnx).
// Each page gets two files: <slug>-web.mp4 (1280x720) and <slug>-tiktok.mp4 (1080x1920).
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildScript } from './script.mjs';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const VOICE = process.env.HN_VOICE || path.join(HERE, 'voice.onnx');
const FPS = 25, XF = 0.4, LEAD = 0.5, GAP = 0.22, TAIL = 0.55;

const FORMATS = {
  web: { w: 1280, h: 720, cls: 'wide', photo: { x: 812, y: 152, s: 404 }, crf: 31, ab: '48k' },
  tiktok: { w: 1080, h: 1920, cls: 'tall', photo: { x: 250, y: 200, s: 580 }, crf: 26, ab: '112k' },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const run = (cmd, args, opt = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26, ...opt });
const runAsync = (cmd, args) => new Promise((ok, fail) => { const c = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'] }); let err = ''; c.stderr.on('data', (d) => { err = (err + d).slice(-2000); }); c.on('close', (code) => (code ? fail(new Error(err)) : ok())); });
async function pool(jobs, size = 4) { let i = 0; await Promise.all(Array.from({ length: size }, async () => { while (i < jobs.length) await jobs[i++](); })); }
const b64 = (f, mime) => `data:${mime};base64,${fs.readFileSync(f).toString('base64')}`;
const LOGO = b64(path.join(ROOT, 'public/logo.png'), 'image/png');

const css = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#06263f;font-family:Inter,system-ui,sans-serif;color:#fff;overflow:hidden}
.stage{position:relative;overflow:hidden}
.hole{position:absolute;border-radius:44px;box-shadow:0 0 0 5000px #06263f;border:7px solid #fff}
.glow{position:absolute;border-radius:50%;filter:blur(90px);opacity:.55}
.g1{background:#00a5a8}.g2{background:#3b3fe0}
.logo{position:absolute;background:#fff;border-radius:18px;display:flex;align-items:center;justify-content:center}
.logo img{display:block}
.dots{position:absolute;display:flex;gap:10px}
.dots i{display:block;height:8px;border-radius:8px;background:#ffffff38}
.dots i.on{background:#51eddf}
.url{position:absolute;font-weight:700;color:#bfe9ee;letter-spacing:.02em}
.text{position:absolute;display:flex;flex-direction:column;justify-content:center}
.el{display:block}
h1{font-weight:800;letter-spacing:-.025em;line-height:1.08}
h2{font-weight:800;letter-spacing:-.02em;line-height:1.12;color:#51eddf}
p{line-height:1.38;color:#e6f4f8;font-weight:500}
.li{display:flex;align-items:flex-start;font-weight:600;line-height:1.28;color:#fff}
.li b{flex:none;display:grid;place-items:center;border-radius:50%;background:#51eddf;color:#06263f;font-weight:800}
.cta{font-weight:800;letter-spacing:-.025em;line-height:1.08}
.pill{display:inline-block;background:#51eddf;color:#06263f;font-weight:800;border-radius:999px}
.note{color:#b9d6e2;font-weight:500;line-height:1.4}
.hide{visibility:hidden!important}

.wide .stage{width:1280px;height:720px}
.wide .hole{left:812px;top:152px;width:404px;height:404px}
.wide .g1{width:420px;height:420px;left:-160px;top:-200px}.wide .g2{width:380px;height:380px;left:420px;top:520px}
.wide .logo{left:64px;top:44px;width:226px;height:68px}.wide .logo img{height:48px}
.wide .dots{left:64px;top:662px}.wide .dots i{width:44px}
.wide .url{right:64px;top:650px;font-size:24px}
.wide .text{left:64px;top:132px;width:690px;height:510px;gap:20px}
.wide h1{font-size:56px}.wide h2{font-size:38px}.wide p{font-size:28px}
.wide .li{font-size:27px;gap:16px}.wide .li b{width:36px;height:36px;font-size:19px;margin-top:0}
.wide .cta{font-size:62px}.wide .pill{font-size:36px;padding:14px 34px}.wide .note{font-size:21px}

.tall .stage{width:1080px;height:1920px}
.tall .hole{left:250px;top:200px;width:580px;height:580px}
.tall .g1{width:700px;height:700px;left:-320px;top:-260px}.tall .g2{width:640px;height:640px;left:600px;top:1300px}
.tall .logo{left:372px;top:70px;width:336px;height:96px}.tall .logo img{height:68px}
.tall .dots{left:0;right:0;top:826px;justify-content:center}.tall .dots i{width:64px;height:10px}
.tall .url{left:0;right:0;text-align:center;top:1560px;font-size:38px}
.tall .text{left:70px;top:870px;width:870px;height:680px;gap:30px}
.tall h1{font-size:86px}.tall h2{font-size:60px}.tall p{font-size:44px}
.tall .li{font-size:45px;gap:22px}.tall .li b{width:54px;height:54px;font-size:28px}
.tall .cta{font-size:92px}.tall .pill{font-size:54px;padding:20px 48px}.tall .note{font-size:32px}
`;

const sceneHtml = (cls, scene, idx, total) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body class="${cls}"><div class="stage">
<div class="frame"><div class="hole"></div><div class="glow g1"></div><div class="glow g2"></div>
<div class="logo"><img src="${LOGO}" alt=""></div>
<div class="dots">${Array.from({ length: total }, (_, i) => `<i class="${i === idx ? 'on' : ''}"></i>`).join('')}</div>
<div class="url">hirenurse.pk</div></div>
<div class="text">${scene.lines.map((l, i) => `<div class="el" data-i="${i}">${l.html}</div>`).join('')}</div>
</div></body></html>`;

async function renderLayers(page, fmt, script, dir) {
  const layers = [];
  for (let s = 0; s < script.scenes.length; s++) {
    const scene = script.scenes[s];
    await page.setContent(sceneHtml(fmt.cls, scene, s, script.scenes.length));
    await page.evaluate(() => document.fonts.ready);
    // long text: shrink the scene's text a step at a time until it fits its box
    const over = await page.evaluate(() => {
      const t = document.querySelector('.text'); let k = 1;
      const tooTall = () => [...t.children].reduce((h, e) => h + e.getBoundingClientRect().height, 0) + (t.children.length - 1) * parseFloat(getComputedStyle(t).rowGap) - t.clientHeight;
      while (tooTall() > 0 && k > 0.6) { k -= 0.04; t.querySelectorAll('.el').forEach((e) => { e.style.zoom = k; }); }
      return tooTall();
    });
    if (over > 0) console.warn(`  ! scene ${s} (${scene.kind}) text is still ${Math.round(over)}px too tall in ${fmt.cls}`);
    // frame: everything except the text elements
    await page.evaluate(() => document.querySelectorAll('.el').forEach((e) => e.classList.add('hide')));
    const frame = path.join(dir, `f${s}.png`);
    await page.screenshot({ path: frame });
    // each text element on its own, cropped to its box
    await page.evaluate(() => { document.querySelector('.frame').classList.add('hide'); document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent'; });
    const els = [];
    for (let i = 0; i < scene.lines.length; i++) {
      await page.evaluate((n) => document.querySelectorAll('.el').forEach((e, k) => e.classList.toggle('hide', k !== n)), i);
      const bb = await page.locator(`.el[data-i="${i}"]`).boundingBox();
      const x = Math.max(0, Math.floor(bb.x) - 6), y = Math.max(0, Math.floor(bb.y) - 6);
      const w = Math.min(fmt.w - x, Math.ceil(bb.width) + 12), h = Math.min(fmt.h - y, Math.ceil(bb.height) + 12);
      const file = path.join(dir, `e${s}_${i}.png`);
      await page.screenshot({ path: file, omitBackground: true, clip: { x, y, width: w, height: h } });
      els.push({ file, x, y });
    }
    layers.push({ frame, els });
  }
  return layers;
}

// one still image held for the whole scene (decoded once)
const hold = (N) => `loop=loop=${N}:size=1:start=0,setpts=N/${FPS}/TB`;
function sceneVideo(fmt, photo, mask, layer, timing, idx, out) {
  const D = timing.dur, N = Math.round(D * FPS), p = fmt.photo, in_ = p.s - 14, rise = Math.round(fmt.h * 0.016);
  const zoom = idx % 2 ? `1.07-0.07*on/${N}` : `1+0.07*on/${N}`;
  const args = ['-y', '-i', layer.frame, '-i', photo, '-i', mask];
  for (const e of layer.els) args.push('-i', e.file);
  let g = `[0:v]${hold(N)},format=yuv420p[b0];`;
  g += `[1:v]scale=${in_ * 2}:${in_ * 2}:force_original_aspect_ratio=increase,crop=${in_ * 2}:${in_ * 2},zoompan=z='${zoom}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${N}:s=${in_}x${in_}:fps=${FPS}[pz];`;
  g += `[2:v]format=gray,${hold(N)}[mk];[pz][mk]alphamerge[ph];[b0][ph]overlay=${p.x + 7}:${p.y + 7}[c0];`;
  layer.els.forEach((e, i) => {
    const T = timing.at[i].toFixed(3);
    g += `[${i + 3}:v]format=rgba,${hold(N)},fade=t=in:st=${T}:d=0.35:alpha=1[e${i}];`;
    g += `[c${i}][e${i}]overlay=x=${e.x}:y='${e.y}+${rise}*pow(1-min(1\\,max(0\\,(t-${T})/0.35))\\,2)'[c${i + 1}];`;
  });
  g += `[c${layer.els.length}]format=yuv420p[v]`;
  return runAsync('ffmpeg', [...args, '-filter_complex', g, '-map', '[v]', '-t', String(D), '-r', String(FPS), '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '12', '-threads', '2', out]);
}

function joinScenes(fmt, files, timings, audio, out) {
  const args = ['-y'];
  files.forEach((f) => args.push('-i', f));
  args.push('-i', audio);
  let g = '', prev = '[0:v]';
  for (let i = 1; i < files.length; i++) {
    g += `${prev}[${i}:v]xfade=transition=fade:duration=${XF}:offset=${timings[i].start.toFixed(3)}[x${i}];`;
    prev = `[x${i}]`;
  }
  g += `${prev}format=yuv420p[v]`;
  return runAsync('ffmpeg', [...args, '-filter_complex', g, '-map', '[v]', '-map', `${files.length}:a`, '-c:v', 'libx264', '-preset', 'medium', '-crf', String(fmt.crf),
    '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', fmt.ab, '-ar', '44100', '-movflags', '+faststart', '-shortest', out]);
}

async function makeOne(browser, pagePath, outdir) {
  const script = await buildScript(pagePath);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hnvid-'));
  // 1. voice
  const lines = script.scenes.flatMap((s) => s.lines.map((l) => l.vo));
  fs.writeFileSync(path.join(tmp, 'lines.json'), JSON.stringify(lines));
  const durs = JSON.parse(run('python3', ['-W', 'ignore', path.join(HERE, 'tts.py'), 'speak', VOICE, path.join(tmp, 'lines.json'), tmp]).toString().trim().split('\n').pop());
  // 2. timeline
  let n = 0, clock = 0; const timings = [], placed = [];
  script.scenes.forEach((s, si) => {
    let t = LEAD; const at = []; const start = clock;
    s.lines.forEach(() => { at.push(Math.max(0.1, t - 0.12)); placed.push({ file: path.join(tmp, `l${n}.wav`), at: start + t }); t += durs[n] + GAP; n++; });
    const dur = Math.ceil((t - GAP + TAIL + (si < script.scenes.length - 1 ? XF : 0.6)) * FPS) / FPS;
    timings.push({ start, dur, at });
    clock += dur - XF;
  });
  const total = clock + XF;
  fs.writeFileSync(path.join(tmp, 'mix.json'), JSON.stringify({ total, lines: placed }));
  const audio = path.join(tmp, 'voice.wav');
  run('python3', [path.join(HERE, 'tts.py'), 'mix', path.join(tmp, 'mix.json'), audio]);
  // 3. pictures and video, once per format
  const photo = path.join(ROOT, 'public/images', `${script.image}.webp`);
  const made = [], jobs = [], joins = [];
  for (const [name, fmt] of Object.entries(FORMATS)) {
    const dir = path.join(tmp, name); fs.mkdirSync(dir);
    const page = await browser.newPage({ viewport: { width: fmt.w, height: fmt.h }, deviceScaleFactor: 1 });
    const layers = await renderLayers(page, fmt, script, dir);
    // rounded-corner mask for the photo
    const in_ = fmt.photo.s - 14, mask = path.join(dir, 'mask.png');
    await page.setContent(`<body style="margin:0;background:#000"><div style="width:${in_}px;height:${in_}px;border-radius:37px;background:#fff"></div></body>`);
    await page.screenshot({ path: mask, clip: { x: 0, y: 0, width: in_, height: in_ } });
    await page.close();
    const files = layers.map((layer, i) => { const f = path.join(dir, `s${i}.mp4`); jobs.push(() => sceneVideo(fmt, photo, mask, layer, timings[i], i, f)); return f; });
    const out = path.join(outdir, `${script.slug}-${name}.mp4`);
    joins.push(() => joinScenes(fmt, files, timings, audio, out));
    made.push(out);
  }
  await pool(jobs, 3);
  await pool(joins, 2);
  // poster for the website player: the title scene with all its text in place
  await runAsync('ffmpeg', ['-y', '-ss', String(Math.max(0.5, timings[0].dur - XF - 0.3)), '-i', made[0], '-frames:v', '1', '-q:v', '7', path.join(outdir, `${script.slug}.jpg`)]);
  fs.writeFileSync(path.join(outdir, `${script.slug}.json`), JSON.stringify({ page: '/' + pagePath.map((x) => x + '/').join(''), title: script.title, description: script.description, seconds: Math.round(total), made: new Date().toISOString().slice(0, 10), script: script.scenes.map((s) => s.lines.map((l) => l.say)) }, null, 1));
  fs.rmSync(tmp, { recursive: true, force: true });
  return { slug: script.slug, seconds: Math.round(total), files: made };
}

const [outdir, ...paths] = process.argv.slice(2);
if (!outdir || !paths.length) { console.error('usage: make.mjs <outdir> <page/path> [...]'); process.exit(1); }
fs.mkdirSync(outdir, { recursive: true });
const { chromium } = require('playwright');
const browser = await chromium.launch();
for (const p of paths) {
  const t = Date.now(); const slug = p.split('/').filter(Boolean).join('-') || 'home';
  if (fs.existsSync(path.join(outdir, `${slug}.json`))) continue;
  try { const r = await makeOne(browser, p === 'home' ? [] : p.split('/').filter(Boolean), path.resolve(outdir)); console.log(`${r.slug}: ${r.seconds}s video, made in ${Math.round((Date.now() - t) / 1000)}s`); }
  catch (e) { console.error(`${p}: FAILED ${String(e.stderr || e.message || e).slice(-600)}`); process.exitCode = 1; }
}
await browser.close();
