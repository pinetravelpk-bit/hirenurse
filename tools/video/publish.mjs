#!/usr/bin/env node
// Copies finished website videos into public/videos and lists them in lib/videos.json.
//   node tools/video/publish.mjs <dir made by make.mjs>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const src = process.argv[2];
if (!src) { console.error('usage: publish.mjs <dir>'); process.exit(1); }
const dest = path.join(ROOT, 'public/videos'), indexFile = path.join(ROOT, 'lib/videos.json');
fs.mkdirSync(dest, { recursive: true });
const index = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, 'utf8')) : {};
let n = 0;
for (const f of fs.readdirSync(src).filter((x) => x.endsWith('.json')).sort()) {
  const slug = f.slice(0, -5), meta = JSON.parse(fs.readFileSync(path.join(src, f), 'utf8'));
  const mp4 = path.join(src, `${slug}-web.mp4`), jpg = path.join(src, `${slug}.jpg`);
  if (!fs.existsSync(mp4) || !fs.existsSync(jpg) || fs.statSync(mp4).size < 100000) { console.warn('skipped (not finished):', slug); continue; }
  if (index[meta.page] && fs.existsSync(path.join(dest, `${slug}.mp4`))) continue;
  fs.copyFileSync(mp4, path.join(dest, `${slug}.mp4`));
  fs.copyFileSync(jpg, path.join(dest, `${slug}.jpg`));
  index[meta.page] = { slug, title: meta.title, description: meta.description, seconds: meta.seconds, made: meta.made, transcript: meta.script.flat().join(' ') };
  n++;
}
fs.writeFileSync(indexFile, JSON.stringify(Object.fromEntries(Object.entries(index).sort()), null, 1) + '\n');
console.log(`${n} new, ${Object.keys(index).length} videos listed`);
