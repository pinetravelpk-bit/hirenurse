// Admin panel overrides. The admin panel saves JSON files in the data folder
// (HN_DATA, default /var/lib/hirenurse) and the site build reads them here.
// When the folder does not exist (local builds) every value falls back to the code defaults.
import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = process.env.HN_NO_OVERRIDES ? '' : (process.env.HN_DATA || '/var/lib/hirenurse');
const load = (name, fallback) => {
  if (!DATA_DIR) return fallback;
  try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8')); } catch { return fallback; }
};

export const ov = {
  settings: load('settings.json', {}),
  pricing: load('pricing.json', {}),
  pages: load('pages.json', {}),
  ceo: load('ceo.json', {}),
  jobs: load('jobs.json', []),
  nurses: load('nurses-public.json', []), // published nurse profiles, public fields only (see admin/nurses.mjs)
};

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeUrl = (u) => (/^(https?:\/\/|\/|#|tel:|mailto:)/i.test(u) ? u : '#');
const inline = (s) => esc(s)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${esc(safeUrl(u.replace(/&amp;/g, '&')))}">${t}</a>`);

// Very small, safe markdown: ## headings, - lists, paragraphs, **bold**, [links](url). No raw HTML.
export function md(text = '') {
  const out = [];
  let list = null;
  const flush = () => { if (list) { out.push(`<ul>${list.map((l) => `<li>${inline(l)}</li>`).join('')}</ul>`); list = null; } };
  for (const block of String(text).replace(/\r/g, '').split(/\n\s*\n/)) {
    for (const line of block.split('\n')) {
      const t = line.trim();
      if (!t) continue;
      if (/^[-*] /.test(t)) { (list ||= []).push(t.slice(2)); continue; }
      flush();
      if (t.startsWith('### ')) out.push(`<h3>${inline(t.slice(4))}</h3>`);
      else if (t.startsWith('## ')) out.push(`<h2>${inline(t.slice(3))}</h2>`);
      else out.push(`<p>${inline(t)}</p>`);
    }
    flush();
  }
  return out.join('');
}

export const pageKey = (p = []) => '/' + p.map((x) => x + '/').join('');
export const pageOv = (p = []) => ov.pages[pageKey(p)] || null;
export const openJobs = () => (Array.isArray(ov.jobs) ? ov.jobs.filter((j) => j && j.active !== false && j.title) : []);

// Applied to the finished page HTML: heading, extra content, notice bar and job openings.
export function applyHtml(html, p = []) {
  const o = pageOv(p);
  if (o?.h1) html = html.replace(/<h1([^>]*)>[\s\S]*?<\/h1>/, `<h1$1>${esc(o.h1)}</h1>`);
  let extra = '';
  if (o?.extra) extra += `<section class="section admin-extra"><div class="wrap"><div class="longform admin-md">${md(o.extra)}</div></div></section>`;
  if (pageKey(p) === '/healthcare-jobs/' || pageKey(p) === '/for-nurses/') {
    const jobs = openJobs();
    if (jobs.length) extra += `<section class="section job-openings" id="openings"><div class="wrap"><p class="eyebrow">CURRENT OPENINGS</p><h2>Open healthcare jobs right now</h2><div class="openings">${jobs.map((j) => `<article class="opening glass"><div><h3>${esc(j.title)}</h3><p class="opening-meta">${[j.city, j.type, j.salary].filter(Boolean).map(esc).join(' · ')}</p>${j.description ? `<p>${esc(j.description)}</p>` : ''}</div><button class="btn primary" type="button" data-action="cv" data-service="${esc(j.title)}"${j.city ? ` data-city="${esc(j.city)}"` : ''}>Apply now</button></article>`).join('')}</div></div></section>`;
  }
  if (extra) html = html.replace('</main>', extra + '</main>');
  const n = ov.settings.notice;
  if (n?.enabled && n.text) {
    const bar = `<div class="notice-bar"><div class="wrap">${n.link ? `<a href="${esc(safeUrl(n.link))}">${esc(n.text)}</a>` : `<span>${esc(n.text)}</span>`}</div></div>`;
    html = html.replace('<header>', bar + '<header>');
  }
  return html;
}

// Applied to page metadata (title, description, noindex)
export function applyMeta(m, p = []) {
  const o = pageOv(p);
  if (!o) return m;
  return { ...m, title: o.title || m.title, description: o.description || m.description, noindex: o.noindex ? true : m.noindex, keywords: o.keywords?.length ? o.keywords : m.keywords };
}

// Deep merge of plain objects (arrays are replaced)
export function merge(target, src) {
  if (!src || typeof src !== 'object') return target;
  for (const [k, v] of Object.entries(src)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object' && !Array.isArray(target[k])) merge(target[k], v);
    else if (v !== undefined && v !== null) target[k] = v;
  }
  return target;
}
