// HireNurse.pk admin panel server. Plain Node, no packages.
// Runs on the VPS behind nginx (unix socket HN_SOCKET, or HN_PORT for local testing), serves /admin, /api and /media.
// Data lives in HN_DATA (default /var/lib/hirenurse), outside the git checkout.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import tls from 'node:tls';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { createNurseApi } from './nurses.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..');
const DATA = process.env.HN_DATA || '/var/lib/hirenurse';
const PORT = +(process.env.HN_PORT || 3101);
const HOST = process.env.HN_HOST || '127.0.0.1';
const SECURE = process.env.HN_INSECURE_COOKIE ? '' : '; Secure';
const MEDIA = path.join(DATA, 'uploads');
fs.mkdirSync(MEDIA, { recursive: true });

// ---------- storage ----------
const file = (n) => path.join(DATA, n);
const readJson = (n, fb) => { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch { return fb; } };
const writeJson = (n, v) => { const t = file(n) + '.tmp'; fs.writeFileSync(t, JSON.stringify(v, null, 2), { mode: 0o640 }); fs.renameSync(t, file(n)); };

let users = readJson('users.json', []);
let sessions = readJson('sessions.json', {});
let leads = readJson('leads.json', []);
let hits = readJson('hits.json', {});
let activity = readJson('activity.json', []);
let metaState = readJson('meta.json', { dirtyAt: 0, publishedAt: 0 });
let hitsDirty = false;
setInterval(() => { if (hitsDirty) { writeJson('hits.json', hits); hitsDirty = false; } }, 20000).unref();

const log = (user, action) => { activity.unshift({ at: Date.now(), user, action }); activity = activity.slice(0, 300); writeJson('activity.json', activity); };
const markDirty = (user, action) => { metaState.dirtyAt = Date.now(); writeJson('meta.json', metaState); log(user, action); };

// ---------- one-time owner bootstrap ----------
// While the server has no users, deploy/owner-bootstrap.json (username + scrypt hash only) creates the owner.
// The account is flagged so the panel forces a password change at first sign-in.
if (!users.length) {
  try {
    const b = JSON.parse(fs.readFileSync(path.join(APP, 'deploy', 'owner-bootstrap.json'), 'utf8'));
    if (b.username && /^[a-f0-9]{32}$/.test(b.salt) && /^[a-f0-9]{128}$/.test(b.hash)) {
      users = [{ username: String(b.username).toLowerCase(), role: 'owner', salt: b.salt, hash: b.hash, created: Date.now(), mustChange: true }];
      writeJson('users.json', users);
      try { fs.unlinkSync(file('SETUP-CODE.txt')); } catch {}
      log(users[0].username, 'Owner account created from the deploy bootstrap');
    }
  } catch {}
}

// ---------- email (SMTP over TLS, usually port 465) ----------
const BASE = process.env.HN_BASE || 'https://hirenurse.pk';
const EMAIL_RE = /^[^\s@<>"(),;:]+@[^\s@<>"(),;:]+\.[a-z]{2,}$/i;
const mailCfg = () => readJson('mail.json', null);
const mailReady = () => { const c = mailCfg(); return !!(c && c.host && c.user && c.pass); };
async function sendMail(to, subject, text) {
  const c = mailCfg();
  if (!mailReady()) throw new Error('Email sending is not set up yet.');
  if (!EMAIL_RE.test(to)) throw new Error('Invalid email address.');
  const from = c.from || c.user;
  const sock = await new Promise((resolve, reject) => { const s = tls.connect({ host: c.host, port: +c.port || 465, servername: c.host }, () => resolve(s)); s.once('error', reject); });
  sock.setEncoding('utf8'); sock.setTimeout(20000, () => sock.destroy(new Error('The email server did not answer.')));
  let buf = ''; const waiters = [];
  const pump = () => { let i; while (waiters.length && (i = buf.search(/^\d{3} [^\n]*\n/m)) !== -1) { const end = buf.indexOf('\n', i) + 1; const reply = buf.slice(0, end); buf = buf.slice(end); waiters.shift().resolve(reply); } };
  sock.on('data', (d) => { buf += d; pump(); });
  sock.on('error', (e) => { while (waiters.length) waiters.shift().reject(e); });
  sock.on('close', () => { while (waiters.length) waiters.shift().reject(new Error('The email server closed the connection.')); });
  const read = () => new Promise((resolve, reject) => { waiters.push({ resolve, reject }); pump(); });
  const step = async (line, want) => {
    if (line != null) sock.write(line + '\r\n');
    const r = await read(); const last = r.trimEnd().split('\n').pop();
    if (!want.includes(+last.slice(0, 3))) throw new Error('Email server said: ' + last.slice(0, 200));
  };
  try {
    await step(null, [220]); await step('EHLO hirenurse.pk', [250]);
    await step('AUTH LOGIN', [334]); await step(Buffer.from(c.user).toString('base64'), [334]); await step(Buffer.from(c.pass).toString('base64'), [235]);
    await step(`MAIL FROM:<${from}>`, [250]); await step(`RCPT TO:<${to}>`, [250, 251]); await step('DATA', [354]);
    const body = text.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
    await step([`From: HireNurse.pk Admin <${from}>`, `To: <${to}>`, `Subject: ${subject}`, `Date: ${new Date().toUTCString()}`, `Message-ID: <${crypto.randomBytes(12).toString('hex')}@hirenurse.pk>`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: 8bit', '', body, '.'].join('\r\n'), [250]);
    sock.write('QUIT\r\n');
  } finally { sock.end(); }
}
const sha = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');

// ---------- defaults (code values, no overrides) ----------
let defaults = null; let defaultsAt = 0;
function loadDefaults() {
  return new Promise((res) => {
    execFile(process.execPath, [path.join(HERE, 'dump.mjs')], { cwd: APP, maxBuffer: 64 << 20, env: { ...process.env, HN_NO_OVERRIDES: '1' } }, (err, out) => {
      if (!err) { try { defaults = JSON.parse(out); defaultsAt = Date.now(); } catch {} }
      res(defaults);
    });
  });
}
const getDefaults = async () => (defaults && Date.now() - defaultsAt < 10 * 60e3 ? defaults : (await loadDefaults()) || defaults || { site: {}, pricing: {}, ceo: {}, pages: [] });

// ---------- auth ----------
const hashPw = (pw, salt = crypto.randomBytes(16).toString('hex')) => ({ salt, hash: crypto.scryptSync(pw, salt, 64).toString('hex') });
const checkPw = (u, pw) => { const h = crypto.scryptSync(pw, u.salt, 64); return crypto.timingSafeEqual(h, Buffer.from(u.hash, 'hex')); };
const setupCode = () => { try { return fs.readFileSync(file('SETUP-CODE.txt'), 'utf8').trim(); } catch { return ''; } };
const cookies = (req) => Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter((x) => x[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
function sessionUser(req) {
  const sid = cookies(req).hn_admin;
  const s = sid && sessions[sid];
  if (!s || s.exp < Date.now()) return null;
  return users.find((u) => u.username === s.user) || null;
}
const newSession = (user) => {
  const sid = crypto.randomBytes(32).toString('hex');
  for (const [k, v] of Object.entries(sessions)) if (v.exp < Date.now()) delete sessions[k];
  sessions[sid] = { user, exp: Date.now() + 7 * 864e5 };
  writeJson('sessions.json', sessions);
  return `hn_admin=${sid}; HttpOnly${SECURE}; SameSite=Strict; Path=/; Max-Age=${7 * 86400}`;
};

// ---------- rate limits ----------
const buckets = new Map();
function limited(key, max, windowMs) {
  const now = Date.now();
  const b = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (b.length >= max) { buckets.set(key, b); return true; }
  b.push(now); buckets.set(key, b); return false;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of buckets) if (!v.some((t) => now - t < 36e5)) buckets.delete(k); }, 6e5).unref();

// ---------- helpers ----------
const ipOf = (req) => String(req.headers['x-real-ip'] || req.socket.remoteAddress || '');
const send = (res, code, body, headers = {}) => {
  const isBuf = Buffer.isBuffer(body);
  const data = isBuf || typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': isBuf || typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(data);
};
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > limit) { reject(Object.assign(new Error('Too large'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
const readJsonBody = async (req, limit = 256 << 10) => { const b = await readBody(req, limit); try { return JSON.parse(b.toString('utf8') || '{}'); } catch { throw Object.assign(new Error('Bad JSON'), { code: 400 }); } };
const str = (v, max = 500) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
const plain = (v, max) => str(v, max).replace(/[<>"`]/g, '');
const num = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 0 && n < 1e9 ? n : null; };
const day = (t = Date.now()) => new Date(t + 5 * 36e5).toISOString().slice(0, 10); // Pakistan time
const device = (ua = '') => (/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(ua) ? 'bot' : /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'mobile' : 'desktop');
const isUrl = (u) => !u || /^https?:\/\/[^\s<>"]+$/i.test(u);

// ---------- public: leads ----------
const NURSE_KINDS = ['register', 'cv']; // nurse sign-ups live on the Nurses page, not in the Leads inbox
const clientLeads = () => leads.filter((l) => !NURSE_KINDS.includes(l.kind));
const KINDS = ['hire', 'register', 'contact', 'equipment', 'visit', 'employer', 'cv', 'overseas', 'replacement', 'interview', 'urgent', 'feedback'];
async function apiLead(req, res) {
  if (limited('lead:' + ipOf(req), 8, 10 * 60e3)) return send(res, 429, { error: 'Too many requests. Please try again later.' });
  const b = await readJsonBody(req, 32 << 10);
  if (b.website) return send(res, 200, { ok: true }); // honeypot
  const kind = KINDS.includes(b.kind) ? b.kind : 'contact';
  const fields = {};
  for (const [k, v] of Object.entries(b.fields || {}).slice(0, 30)) { const key = str(k, 40).replace(/[^\w-]/g, ''); const val = str(v, 2000); if (key && val) fields[key] = val; }
  if (!fields.name && !fields.phone && !fields.email) return send(res, 400, { error: 'Please add your name and phone number.' });
  const lead = { id: crypto.randomBytes(6).toString('hex'), at: Date.now(), kind, status: 'new', fields, page: str(b.page, 300), device: device(req.headers['user-agent']), note: '' };
  leads.unshift(lead); leads = leads.slice(0, 20000);
  writeJson('leads.json', leads);
  send(res, 200, { ok: true, id: lead.id });
}

// ---------- public: privacy-friendly page view counter (no cookies, no IP stored) ----------
let salt = crypto.randomBytes(16).toString('hex'); let saltDay = day(); const uniq = new Set();
async function apiHit(req, res) {
  send(res, 204, '');
  const ua = req.headers['user-agent'] || ''; const dev = device(ua);
  if (dev === 'bot' || limited('hit:' + ipOf(req), 120, 60e3)) return;
  let b = {}; try { b = await readJsonBody(req, 2048); } catch { return; }
  const p = str(b.p, 200).split('?')[0];
  if (!p.startsWith('/') || p.startsWith('/admin')) return;
  const d = day();
  if (d !== saltDay) { saltDay = d; salt = crypto.randomBytes(16).toString('hex'); uniq.clear(); }
  const H = (hits[d] ||= { views: 0, visitors: 0, paths: {}, refs: {}, devices: {} });
  H.views++;
  const v = crypto.createHash('sha256').update(salt + ipOf(req) + ua).digest('hex').slice(0, 16);
  if (!uniq.has(v)) { uniq.add(v); H.visitors++; }
  if (H.paths[p] || Object.keys(H.paths).length < 400) H.paths[p] = (H.paths[p] || 0) + 1;
  let ref = 'Direct'; try { const r = new URL(str(b.r, 300)); if (!/hirenurse\.pk$/.test(r.hostname)) ref = r.hostname.replace(/^www\./, ''); else ref = ''; } catch {}
  if (ref && (H.refs[ref] || Object.keys(H.refs).length < 100)) H.refs[ref] = (H.refs[ref] || 0) + 1;
  H.devices[dev] = (H.devices[dev] || 0) + 1;
  const keys = Object.keys(hits).sort(); while (keys.length > 400) delete hits[keys.shift()];
  hitsDirty = true;
}

// ---------- media ----------
const TYPES = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', pdf: 'application/pdf' };
const sniff = (b) => (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' ? 'webp' : b[0] === 0x89 && b.slice(1, 4).toString() === 'PNG' ? 'png' : b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.slice(0, 4).toString() === '%PDF' ? 'pdf' : null);
async function serveMedia(req, res, name) {
  if (!/^[\w-]+\.(webp|png|jpg|pdf)$/.test(name)) return send(res, 404, 'Not found');
  try { const b = await fsp.readFile(path.join(MEDIA, name)); send(res, 200, b, { 'Content-Type': TYPES[name.split('.').pop()], 'Cache-Control': 'public, max-age=2592000' }); } catch { send(res, 404, 'Not found'); }
}

// ---------- publish ----------
const publishStatus = () => readJson('publish-status.json', { state: 'idle' });
const lastOk = () => { try { return +fs.readFileSync(file('publish-lastok'), 'utf8').trim() * 1000 || 0; } catch { return 0; } };
const isDirty = () => metaState.dirtyAt > lastOk();
function requestPublish(user) {
  if (fs.existsSync(file('publish.request'))) return true; // already queued
  fs.writeFileSync(file('publish.request'), JSON.stringify({ at: Date.now(), user }));
  log(user, 'Requested publish');
  if (process.env.HN_PUBLISH_CMD) { // local testing without systemd
    const c = spawn('bash', ['-c', process.env.HN_PUBLISH_CMD], { cwd: APP, detached: true, stdio: 'ignore', env: { ...process.env, HN_DATA: DATA } }); c.unref();
  }
  return true;
}

// ---------- nurse profiles (admin/nurses.mjs) ----------
const nurseApi = createNurseApi({ DATA, readJson, writeJson, send, readJsonBody, readBody, sniff, log, markDirty, getLeads: () => leads, mailReady, sendMail, getUsers: () => users, day, limited, ipOf, deviceOf: device, base: BASE, secure: SECURE, requestPublish,
  addLead: (lead) => { leads.unshift(lead); leads = leads.slice(0, 20000); writeJson('leads.json', leads); } });

// ---------- overview ----------
function overview(user) {
  const now = Date.now(), dayMs = 864e5; const leads = clientLeads();
  const days = [...Array(30)].map((_, i) => day(now - (29 - i) * dayMs));
  const leadDays = Object.fromEntries(days.map((d) => [d, 0]));
  const byKind = {}, byCity = {}, byStatus = {};
  for (const l of leads) {
    const d = day(l.at); if (d in leadDays) leadDays[d]++;
    if (now - l.at < 30 * dayMs) { byKind[l.kind] = (byKind[l.kind] || 0) + 1; const c = l.fields.city || 'Not given'; byCity[c] = (byCity[c] || 0) + 1; }
    byStatus[l.status] = (byStatus[l.status] || 0) + 1;
  }
  const paths = {}, refs = {}, devices = {};
  let views30 = 0, visitors30 = 0;
  for (const d of days) { const H = hits[d]; if (!H) continue; views30 += H.views; visitors30 += H.visitors; for (const [k, v] of Object.entries(H.paths)) paths[k] = (paths[k] || 0) + v; for (const [k, v] of Object.entries(H.refs)) refs[k] = (refs[k] || 0) + v; for (const [k, v] of Object.entries(H.devices)) devices[k] = (devices[k] || 0) + v; }
  const top = (o, n = 8) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
  const st = readJson('settings.json', {}); const ceo = readJson('ceo.json', {});
  const today = day(now);
  return {
    user: user.username,
    kpi: {
      newLeads: leads.filter((l) => l.status === 'new').length,
      leadsToday: leadDays[today] || 0,
      leads7: leads.filter((l) => now - l.at < 7 * dayMs).length,
      leads30: leads.filter((l) => now - l.at < 30 * dayMs).length,
      totalLeads: leads.length,
      viewsToday: hits[today]?.views || 0, visitorsToday: hits[today]?.visitors || 0,
      views30, visitors30,
      won: byStatus.won || 0, newRegs: nurseApi.newRegs(),
    },
    series: days.map((d) => ({ d, leads: leadDays[d], views: hits[d]?.views || 0, visitors: hits[d]?.visitors || 0 })),
    byKind: top(byKind, 12), byCity: top(byCity, 8), byStatus, topPages: top(paths, 10), refs: top(refs, 8), devices: top(devices, 4),
    recent: leads.slice(0, 6),
    checklist: [
      ['Phone number', !!st.phone], ['WhatsApp number', !!st.whatsapp], ['Email address', !!st.email], ['Office address', !!st.address?.street],
      ['Opening hours', !!st.openingHours?.length], ['Social profiles', !!st.sameAs?.length], ['Google Search Console code', !!st.verification?.google], ['Founder photo', !!ceo.photo],
    ],
    publish: { ...publishStatus(), dirty: isDirty() },
    activity: activity.slice(0, 8),
    nurses: { ...nurseApi.count(), alerts: nurseApi.alerts().slice(0, 8) },
  };
}

// ---------- server logs (nginx access/error logs written by deploy/logs-setup.sh) ----------
const LOGDIR = process.env.HN_LOGDIR || '/var/log/nginx/hirenurse.pk';
const DEPLOY_LOG = process.env.HN_DEPLOY_LOG || '/var/log/hirenurse-deploy.log';
const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
const LINE_RE = /^(\S+) \S+ \S+ \[(\d{2})\/(\w{3})\/(\d{4}):(\d{2}:\d{2}:\d{2}) ([+-]\d{4})\] "(\S+) (\S+)[^"]*" (\d{3}) (\d+|-) "([^"]*)" "([^"]*)"/;
const ASSET_RE = /^\/(_next|images|icons|media|api|admin)\/|^\/admin$|\.(css|js|map|webp|png|jpe?g|gif|svg|ico|woff2?|ttf|json|txt|xml|webmanifest)$/i;
const CRAWLERS = [['Googlebot', /Googlebot|Google-InspectionTool|AdsBot-Google/i], ['Bingbot', /bingbot/i], ['ChatGPT (GPTBot)', /GPTBot/i], ['ChatGPT search', /OAI-SearchBot|ChatGPT-User/i], ['Claude', /ClaudeBot|Claude-User|Claude-SearchBot/i], ['Perplexity', /PerplexityBot|Perplexity-User/i], ['Apple', /Applebot/i], ['Yandex', /YandexBot/i], ['DuckDuckGo', /DuckDuckBot/i], ['Facebook / WhatsApp preview', /facebookexternalhit|WhatsApp/i], ['Other bots', /bot|crawl|spider|slurp|curl|wget|python|go-http|headless/i]];
const crawlerOf = (ua) => { for (const [n, re] of CRAWLERS) if (re.test(ua)) return n; return ''; };
const maskIp = (ip) => ip.includes(':') ? ip.split(':').slice(0, 3).join(':') + ':…' : ip.replace(/\.\d+$/, '.x');
const shortUa = (ua) => { const b = crawlerOf(ua); if (b) return b; const dev = /Mobile|Android|iPhone/i.test(ua) ? 'Phone' : /iPad|Tablet/i.test(ua) ? 'Tablet' : 'Computer'; const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Other'; return dev + ', ' + br; };
const top = (m, n = 12) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
const bump = (m, k, by = 1) => m.set(k, (m.get(k) || 0) + by);
const tailLines = (f, n) => { try { const st = fs.statSync(f); const len = Math.min(st.size, 64 * 1024); const fd = fs.openSync(f, 'r'); const buf = Buffer.alloc(len); fs.readSync(fd, buf, 0, len, st.size - len); fs.closeSync(fd); return buf.toString('utf8').split('\n').filter(Boolean).slice(-n); } catch { return null; } };
let logCache = { key: '', at: 0, data: null };
function readLogs(days) {
  if (!fs.existsSync(LOGDIR)) return { ok: false, reason: 'missing' };
  let names; try { names = fs.readdirSync(LOGDIR); } catch { return { ok: false, reason: 'denied' }; }
  const since = Date.now() - (days + 1) * 86400e3;
  const files = names.filter((n) => /^access\.log(-\d{8}(\.gz)?|\.\d+(\.gz)?)?$/.test(n)).map((n) => path.join(LOGDIR, n)).filter((f) => { try { return fs.statSync(f).mtimeMs >= since; } catch { return false; } });
  // nginx writes local server time, so days are counted in local time too
  const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  // oldest file first and the live access.log last, so the newest visits are read last
  const rank = (f) => { const b = path.basename(f); if (b === 'access.log') return '9'; const m = b.match(/-(\d{8})/); if (m) return '5' + m[1]; const n = b.match(/\.(\d+)/); return '1' + String(999 - (+n?.[1] || 0)).padStart(3, '0'); };
  files.sort((x, y) => (rank(x) < rank(y) ? -1 : 1));
  const cutDay = ymd(Date.now() - (days - 1) * 86400e3);
  const series = new Map(); for (let i = days - 1; i >= 0; i--) series.set(ymd(Date.now() - i * 86400e3), { views: 0, ips: new Set(), bots: 0, nf: 0 });
  const pages = new Map(), nf = new Map(), refs = new Map(), bots = new Map(), statuses = new Map(), devices = new Map(), botPages = new Map();
  const ips = new Set(); let requests = 0, views = 0, errors5 = 0, notFound = 0, botHits = 0, readErr = 0; const recent = [];
  for (const f of files) {
    let text; try { const raw = fs.readFileSync(f); text = (f.endsWith('.gz') ? zlib.gunzipSync(raw) : raw).toString('utf8'); } catch { readErr++; continue; }
    for (const line of text.split('\n')) {
      const m = LINE_RE.exec(line); if (!m) continue;
      const [, ip, dd, mon, yyyy, hms, , method, rawPath, st, , ref, ua] = m; const day = `${yyyy}-${MON[mon] || '01'}-${dd}`;
      if (day < cutDay) continue;
      const pathOnly = rawPath.split('?')[0]; const status = +st; const s = series.get(day);
      requests++; bump(statuses, String(status)[0] + 'xx');
      if (status >= 500) errors5++;
      const bot = crawlerOf(ua);
      if (bot) { botHits++; bump(bots, bot); if (s) s.bots++; if (bot !== 'Other bots' && status === 200 && !ASSET_RE.test(pathOnly)) bump(botPages, pathOnly); continue; }
      if (status === 404) { notFound++; bump(nf, pathOnly); if (s) s.nf++; }
      if (method !== 'GET' || status !== 200 || ASSET_RE.test(pathOnly)) continue;
      views++; ips.add(ip); bump(pages, pathOnly); bump(devices, /Mobile|Android|iPhone/i.test(ua) ? 'Phone' : /iPad|Tablet/i.test(ua) ? 'Tablet' : 'Computer');
      if (s) { s.views++; s.ips.add(ip); }
      try { if (ref && ref !== '-') { const h = new URL(ref).hostname.replace(/^www\./, ''); if (h && h !== 'hirenurse.pk') bump(refs, h); } } catch {}
      recent.push([day + ' ' + hms, maskIp(ip), pathOnly.slice(0, 120), status, shortUa(ua)]);
      if (recent.length > 400) recent.splice(0, 200);
    }
  }
  recent.sort((a, b) => (a[0] < b[0] ? 1 : -1));
  return {
    ok: true, days, files: files.length, readErr,
    kpi: { requests, views, visitors: ips.size, notFound, errors5, botHits },
    series: [...series.entries()].map(([d, v]) => ({ d, views: v.views, visitors: v.ips.size, bots: v.bots, nf: v.nf })),
    topPages: top(pages, 15), notFound: top(nf, 15), refs: top(refs, 10), bots: top(bots, 12), botPages: top(botPages, 10), devices: top(devices, 3), statuses: top(statuses, 5),
    recent: recent.slice(0, 20),
    errorLog: (tailLines(path.join(LOGDIR, 'error.log'), 25) || []).map((l) => l.replace(/client: (\d+\.\d+\.\d+)\.\d+/g, 'client: $1.x')),
    deployLog: tailLines(DEPLOY_LOG, 25),
  };
}
function logsReport(days) {
  const key = String(days);
  if (logCache.key === key && Date.now() - logCache.at < 60e3) return logCache.data;
  const data = readLogs(days); logCache = { key, at: Date.now(), data }; return data;
}

// ---------- admin API ----------
const roleOk = (u, need) => need !== 'owner' || u.role === 'owner';
const clean = {
  settings(b) {
    const a = b.address || {};
    return {
      phone: str(b.phone, 40).replace(/[^\d+ ()-]/g, ''), whatsapp: str(b.whatsapp, 20).replace(/\D/g, ''), email: /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(str(b.email, 120)) ? str(b.email, 120) : '',
      address: { street: plain(a.street, 200), locality: plain(a.locality, 80), region: plain(a.region, 80), postalCode: plain(a.postalCode, 20), country: 'PK' },
      geo: b.geo && Number.isFinite(+b.geo.lat) && Number.isFinite(+b.geo.lng) && b.geo.lat !== '' ? { lat: +b.geo.lat, lng: +b.geo.lng } : null,
      openingHours: (Array.isArray(b.openingHours) ? b.openingHours : []).map((x) => plain(x, 40)).filter(Boolean).slice(0, 7),
      sameAs: (Array.isArray(b.sameAs) ? b.sameAs : []).map((x) => str(x, 300)).filter((x) => x && isUrl(x)).slice(0, 12),
      verification: { google: plain(b.verification?.google, 120), bing: plain(b.verification?.bing, 120), yandex: plain(b.verification?.yandex, 120) },
      foundingDate: /^\d{4}(-\d{2}(-\d{2})?)?$/.test(str(b.foundingDate, 10)) ? str(b.foundingDate, 10) : '',
      notice: { enabled: !!b.notice?.enabled, text: str(b.notice?.text, 200), link: str(b.notice?.link, 300) },
    };
  },
  range(r) { if (!r) return undefined; const low = num(r.low), high = num(r.high); const o = {}; if (low !== null) o.low = low; if (high !== null) o.high = high; if (r.unit) o.unit = plain(r.unit, 120); return Object.keys(o).length ? o : undefined; },
  pricing(b) {
    const map = (src) => Object.fromEntries(Object.entries(src || {}).map(([k, v]) => [str(k, 60), clean.range(v)]).filter((x) => x[1]));
    return {
      care: map(b.care), visit: map(b.visit),
      equipment: Object.fromEntries(Object.entries(b.equipment || {}).map(([k, v]) => [str(k, 60), { ...(clean.range(v?.rent) ? { rent: clean.range(v.rent) } : {}), ...(clean.range(v?.buy) ? { buy: clean.range(v.buy) } : {}) }])),
      plans: (Array.isArray(b.plans) ? b.plans : []).slice(0, 3).map((p) => ({ price: clean.range(p?.price), features: (Array.isArray(p?.features) ? p.features : []).map((x) => plain(x, 160)).filter(Boolean).slice(0, 10) })),
      calc: Object.fromEntries(Object.entries(b.calc || {}).map(([k, v]) => [str(k, 30), num(v)]).filter((x) => x[1])),
    };
  },
  page(b) {
    return { title: plain(b.title, 120), description: plain(b.description, 320), h1: str(b.h1, 160), keywords: (Array.isArray(b.keywords) ? b.keywords : []).map((x) => plain(x, 80)).filter(Boolean).slice(0, 15), noindex: !!b.noindex, extra: str(b.extra, 20000) };
  },
  ceo(b) {
    const o = {}; for (const k of ['name', 'short', 'role', 'location', 'answer', 'intro']) o[k] = plain(b[k], k === 'answer' || k === 'intro' ? 1500 : 160);
    for (const k of ['linkedin', 'instagram', 'website']) o[k] = isUrl(str(b[k], 300)) ? str(b[k], 300) : '';
    o.photo = /^\/media\/[\w-]+\.(webp|png|jpg)$/.test(b.photo || '') ? b.photo : '';
    return o;
  },
  jobs(list) {
    return (Array.isArray(list) ? list : []).slice(0, 100).map((j) => ({ id: str(j.id, 20) || crypto.randomBytes(4).toString('hex'), title: str(j.title, 140), city: str(j.city, 80), type: ['Full time', 'Part time', 'Contract', 'Temporary'].includes(j.type) ? j.type : 'Full time', salary: str(j.salary, 80), description: str(j.description, 1500), posted: /^\d{4}-\d{2}-\d{2}$/.test(j.posted || '') ? j.posted : day(), validThrough: /^\d{4}-\d{2}-\d{2}$/.test(j.validThrough || '') ? j.validThrough : '', active: j.active !== false })).filter((j) => j.title);
  },
};
const csvCell = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };

async function admin(req, res, url) {
  const route = url.pathname.slice('/api/admin'.length) || '/';
  const M = req.method;
  if (M !== 'GET' && M !== 'HEAD' && req.headers['x-hn'] !== '1') return send(res, 403, { error: 'Missing header' });

  if (route === '/state') { const u = sessionUser(req); return send(res, 200, { setup: users.length === 0, user: u ? { username: u.username, role: u.role, mustChange: !!u.mustChange, email: u.email || '' } : null }); }
  if (route === '/setup' && M === 'POST') {
    if (users.length) return send(res, 400, { error: 'Already set up' });
    if (limited('setup:' + ipOf(req), 5, 15 * 60e3)) return send(res, 429, { error: 'Too many tries. Wait 15 minutes.' });
    const b = await readJsonBody(req); const code = setupCode();
    if (!code || !b.code || !crypto.timingSafeEqual(crypto.createHash('sha256').update(String(b.code).trim()).digest(), crypto.createHash('sha256').update(code).digest())) return send(res, 403, { error: 'Setup code is wrong.' });
    const username = str(b.username, 40).toLowerCase().replace(/[^a-z0-9._-]/g, '');
    if (username.length < 3 || String(b.password || '').length < 10) return send(res, 400, { error: 'Username needs 3+ characters and password 10+ characters.' });
    users = [{ username, role: 'owner', ...hashPw(String(b.password)), created: Date.now() }]; writeJson('users.json', users);
    try { fs.unlinkSync(file('SETUP-CODE.txt')); } catch {}
    log(username, 'Created the owner account');
    return send(res, 200, { ok: true }, { 'Set-Cookie': newSession(username) });
  }
  if (route === '/login' && M === 'POST') {
    const b = await readJsonBody(req); const ip = ipOf(req);
    if (limited('login:' + ip, 6, 15 * 60e3)) return send(res, 429, { error: 'Too many tries. Wait 15 minutes.' });
    const u = users.find((x) => x.username === str(b.username, 40).toLowerCase());
    if (!u || !checkPw(u, String(b.password || ''))) return send(res, 401, { error: 'Wrong username or password.' });
    buckets.delete('login:' + ip); log(u.username, 'Signed in');
    return send(res, 200, { ok: true }, { 'Set-Cookie': newSession(u.username) });
  }
  if (route === '/forgot' && M === 'POST') {
    if (limited('forgot:' + ipOf(req), 5, 15 * 60e3)) return send(res, 429, { error: 'Too many tries. Wait 15 minutes.' });
    if (!mailReady()) return send(res, 200, { ok: true, message: 'Email reset is not set up yet. Ask the panel owner for help.' });
    const b = await readJsonBody(req); const who = str(b.login, 120).toLowerCase();
    const u = who && users.find((x) => x.username === who || (x.email && x.email.toLowerCase() === who));
    if (u && u.email) {
      const token = crypto.randomBytes(32).toString('hex');
      u.reset = { h: sha(token), exp: Date.now() + 30 * 60e3 }; writeJson('users.json', users);
      sendMail(u.email, 'Reset your HireNurse.pk admin password', `Hello ${u.username},\n\nSomeone asked to reset the password for your HireNurse.pk admin login. If it was you, open this link within 30 minutes and choose a new password:\n\n${BASE}/admin/#/reset/${token}\n\nIf you did not ask for this, ignore this email; your password stays the same.\n`)
        .then(() => log(u.username, 'Password reset email sent'), (e) => log(u.username, 'Password reset email failed: ' + String(e.message).slice(0, 120)));
    }
    return send(res, 200, { ok: true, message: 'If that login has an email address, a reset link is on its way. Check your inbox and spam folder.' });
  }
  if (route === '/reset' && M === 'POST') {
    if (limited('reset:' + ipOf(req), 10, 15 * 60e3)) return send(res, 429, { error: 'Too many tries. Wait 15 minutes.' });
    const b = await readJsonBody(req); const h = sha(str(b.token, 100));
    const u = users.find((x) => x.reset && x.reset.exp > Date.now() && crypto.timingSafeEqual(Buffer.from(x.reset.h), Buffer.from(h)));
    if (!u) return send(res, 400, { error: 'This reset link is invalid or has expired. Ask for a new one.' });
    if (String(b.password || '').length < 10) return send(res, 400, { error: 'New password needs 10+ characters.' });
    Object.assign(u, hashPw(String(b.password))); delete u.reset; delete u.mustChange; writeJson('users.json', users);
    for (const [k, v] of Object.entries(sessions)) if (v.user === u.username) delete sessions[k];
    writeJson('sessions.json', sessions); log(u.username, 'Reset password by email');
    return send(res, 200, { ok: true }, { 'Set-Cookie': newSession(u.username) });
  }
  if (route === '/logout' && M === 'POST') { const sid = cookies(req).hn_admin; if (sid) { delete sessions[sid]; writeJson('sessions.json', sessions); } return send(res, 200, { ok: true }, { 'Set-Cookie': `hn_admin=; HttpOnly${SECURE}; SameSite=Strict; Path=/; Max-Age=0` }); }

  const user = sessionUser(req);
  if (!user) return send(res, 401, { error: 'Please sign in.' });
  const U = user.username;

  if (route === '/overview') return send(res, 200, overview(user));
  if (route.startsWith('/nurses') || route.startsWith('/registrations/')) { const r = await nurseApi.handle(req, res, route, user, M); if (r !== false) return; }
  if (route === '/logs') {
    if (!roleOk(user, 'owner')) return send(res, 403, { error: 'Only the owner can see server logs.' });
    const d = [1, 7, 30].includes(+url.searchParams.get('days')) ? +url.searchParams.get('days') : 7;
    return send(res, 200, logsReport(d));
  }

  // leads
  if (route === '/leads' && M === 'GET') return send(res, 200, { leads: clientLeads() });
  if (route === '/leads.csv') {
    const leads = clientLeads();
    const keys = [...new Set(leads.flatMap((l) => Object.keys(l.fields)))];
    const rows = [['id', 'date', 'type', 'status', ...keys, 'page', 'note'], ...leads.map((l) => [l.id, new Date(l.at).toISOString(), l.kind, l.status, ...keys.map((k) => l.fields[k] || ''), l.page, l.note])];
    return send(res, 200, '\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'), { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="hirenurse-leads-${day()}.csv"` });
  }
  let m;
  if ((m = route.match(/^\/leads\/([a-f0-9]{12})$/))) {
    const l = leads.find((x) => x.id === m[1]); if (!l) return send(res, 404, { error: 'Not found' });
    if (M === 'GET') return send(res, 200, { lead: l });
    if (M === 'PATCH') { const b = await readJsonBody(req); if (['new', 'contacted', 'won', 'lost'].includes(b.status)) l.status = b.status; if (b.note !== undefined) l.note = str(b.note, 3000); writeJson('leads.json', leads); return send(res, 200, l); }
    if (M === 'DELETE') { leads = leads.filter((x) => x !== l); writeJson('leads.json', leads); await nurseApi.dropLead(l.id); log(U, 'Deleted a lead'); return send(res, 200, { ok: true }); }
  }

  // content
  if (route === '/settings') {
    if (M === 'PUT') { const v = clean.settings(await readJsonBody(req)); writeJson('settings.json', v); markDirty(U, 'Updated site settings'); return send(res, 200, v); }
    const d = await getDefaults(); return send(res, 200, { defaults: d.site, value: readJson('settings.json', null) });
  }
  if (route === '/pricing') {
    if (M === 'PUT') { const v = clean.pricing(await readJsonBody(req)); writeJson('pricing.json', v); markDirty(U, 'Updated prices'); return send(res, 200, v); }
    const d = await getDefaults(); return send(res, 200, { defaults: d.pricing, value: readJson('pricing.json', {}) });
  }
  if (route === '/pages' && M === 'GET') { const d = await getDefaults(); return send(res, 200, { pages: d.pages, value: readJson('pages.json', {}) }); }
  if ((m = route.match(/^\/pages(\/.*)$/)) && M === 'PUT') {
    const key = m[1]; const d = await getDefaults();
    if (!d.pages.some((p) => p.key === key)) return send(res, 404, { error: 'Unknown page' });
    const all = readJson('pages.json', {}); const v = clean.page(await readJsonBody(req));
    if (Object.values(v).some((x) => (Array.isArray(x) ? x.length : x))) all[key] = v; else delete all[key];
    writeJson('pages.json', all); markDirty(U, 'Edited page ' + key); return send(res, 200, all[key] || {});
  }
  if (route === '/ceo') {
    if (M === 'PUT') { const v = clean.ceo(await readJsonBody(req)); writeJson('ceo.json', v); markDirty(U, 'Updated founder profile'); return send(res, 200, v); }
    const d = await getDefaults(); return send(res, 200, { defaults: d.ceo, value: readJson('ceo.json', null) });
  }
  if (route === '/jobs') {
    if (M === 'PUT') { const v = clean.jobs(await readJsonBody(req)); writeJson('jobs.json', v); markDirty(U, 'Updated job openings'); return send(res, 200, v); }
    return send(res, 200, { value: readJson('jobs.json', []) });
  }

  // media
  if (route === '/media' && M === 'GET') {
    const names = (await fsp.readdir(MEDIA)).filter((n) => /^[\w-]+\.(webp|png|jpg|pdf)$/.test(n));
    const list = await Promise.all(names.map(async (n) => { const s = await fsp.stat(path.join(MEDIA, n)); return { name: n, url: '/media/' + n, size: s.size, at: s.mtimeMs }; }));
    return send(res, 200, { media: list.sort((a, b) => b.at - a.at) });
  }
  if (route === '/media' && M === 'POST') {
    const b = await readBody(req, 8 << 20); const ext = sniff(b);
    if (!ext) return send(res, 400, { error: 'Only WEBP, PNG, JPG or PDF files are allowed.' });
    const base = str(decodeURIComponent(req.headers['x-filename'] || 'file'), 60).replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'file';
    const name = `${base}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
    await fsp.writeFile(path.join(MEDIA, name), b); log(U, 'Uploaded ' + name);
    return send(res, 200, { name, url: '/media/' + name });
  }
  if ((m = route.match(/^\/media\/([\w-]+\.(webp|png|jpg|pdf))$/)) && M === 'DELETE') { try { await fsp.unlink(path.join(MEDIA, m[1])); } catch {} log(U, 'Deleted ' + m[1]); return send(res, 200, { ok: true }); }

  // publish
  if (route === '/publish' && M === 'GET') {
    let tail = ''; try { tail = fs.readFileSync(file('publish.log'), 'utf8').split('\n').slice(-60).join('\n'); } catch {}
    let ui = 0; try { ui = Math.round(fs.statSync(path.join(UI, 'app.js')).mtimeMs + fs.statSync(path.join(UI, 'app.css')).mtimeMs); } catch {}
    return send(res, 200, { ...publishStatus(), ui, queued: fs.existsSync(file('publish.request')), dirty: isDirty(), dirtyAt: metaState.dirtyAt, log: tail });
  }
  if (route === '/publish' && M === 'POST') { const ok = requestPublish(U); return send(res, ok ? 200 : 409, ok ? { ok: true } : { error: 'A publish is already running.' }); }

  // account and team
  if (route === '/password' && M === 'POST') {
    const b = await readJsonBody(req);
    if (!checkPw(user, String(b.current || ''))) return send(res, 400, { error: 'Current password is wrong.' });
    if (String(b.password || '').length < 10) return send(res, 400, { error: 'New password needs 10+ characters.' });
    Object.assign(user, hashPw(String(b.password))); delete user.mustChange; writeJson('users.json', users);
    for (const [k, v] of Object.entries(sessions)) if (v.user === U && k !== cookies(req).hn_admin) delete sessions[k];
    writeJson('sessions.json', sessions); log(U, 'Changed password'); return send(res, 200, { ok: true });
  }
  if (route === '/account' && M === 'POST') {
    const b = await readJsonBody(req); const email = str(b.email, 120).trim();
    if (email && !EMAIL_RE.test(email)) return send(res, 400, { error: 'That email address does not look right.' });
    if (email) user.email = email; else delete user.email;
    writeJson('users.json', users); log(U, email ? 'Set the password reset email' : 'Removed the password reset email'); return send(res, 200, { ok: true, email: user.email || '' });
  }
  if (route === '/mail' || route === '/mail/test') {
    if (!roleOk(user, 'owner')) return send(res, 403, { error: 'Only the owner can change email sending.' });
    if (route === '/mail/test' && M === 'POST') {
      if (!user.email) return send(res, 400, { error: 'Add your own email address first.' });
      try { await sendMail(user.email, 'HireNurse.pk admin test email', 'This is a test from the HireNurse.pk admin panel. Email sending works, so password reset links will reach you.\n'); }
      catch (e) { return send(res, 400, { error: String(e.message).slice(0, 240) }); }
      log(U, 'Sent a test email'); return send(res, 200, { ok: true });
    }
    const cur = mailCfg() || {};
    if (M === 'PUT') {
      const b = await readJsonBody(req);
      const v = { host: str(b.host, 120).replace(/[^a-z0-9.-]/gi, ''), port: Math.min(65535, Math.max(1, parseInt(b.port, 10) || 465)), user: str(b.user, 120).trim(), from: str(b.from, 120).trim(), pass: String(b.pass || '') ? String(b.pass).slice(0, 200) : cur.pass || '' };
      if (v.from && !EMAIL_RE.test(v.from)) return send(res, 400, { error: 'The "from" address does not look right.' });
      writeJson('mail.json', v); try { fs.chmodSync(file('mail.json'), 0o600); } catch {}
      log(U, 'Updated email sending settings');
    }
    const m2 = mailCfg() || {}; return send(res, 200, { host: m2.host || '', port: m2.port || 465, user: m2.user || '', from: m2.from || '', hasPass: !!m2.pass });
  }
  if (route === '/users') {
    if (M === 'GET') return send(res, 200, { users: users.map((u) => ({ username: u.username, role: u.role, created: u.created, email: u.email || '', privateAccess: u.role === 'owner' || !!u.privateAccess })), me: U, role: user.role });
    if (!roleOk(user, 'owner')) return send(res, 403, { error: 'Only the owner can manage the team.' });
    const b = await readJsonBody(req);
    if (M === 'POST') {
      const username = str(b.username, 40).toLowerCase().replace(/[^a-z0-9._-]/g, '');
      if (username.length < 3 || String(b.password || '').length < 10) return send(res, 400, { error: 'Username needs 3+ characters and password 10+ characters.' });
      if (users.some((u) => u.username === username)) return send(res, 400, { error: 'That username exists.' });
      const em = str(b.email, 120).trim(); if (em && !EMAIL_RE.test(em)) return send(res, 400, { error: 'That email address does not look right.' });
      users.push({ username, role: b.role === 'owner' ? 'owner' : 'editor', ...hashPw(String(b.password)), created: Date.now(), mustChange: true, ...(em ? { email: em } : {}) }); writeJson('users.json', users); log(U, 'Added team member ' + username); return send(res, 200, { ok: true });
    }
    if (M === 'PUT') {
      const t = users.find((u) => u.username === b.username); if (!t) return send(res, 404, { error: 'No such team member.' });
      if (t.role === 'owner') return send(res, 400, { error: 'Owners always see private nurse details.' });
      t.privateAccess = !!b.privateAccess; writeJson('users.json', users);
      log(U, `${t.privateAccess ? 'Allowed' : 'Removed'} private nurse details for ${t.username}`); return send(res, 200, { ok: true });
    }
    if (M === 'DELETE') {
      if (b.username === U) return send(res, 400, { error: 'You cannot remove yourself.' });
      users = users.filter((u) => u.username !== b.username); writeJson('users.json', users);
      for (const [k, v] of Object.entries(sessions)) if (v.user === b.username) delete sessions[k];
      writeJson('sessions.json', sessions); log(U, 'Removed team member ' + b.username); return send(res, 200, { ok: true });
    }
  }
  if (route === '/activity') return send(res, 200, { activity });
  send(res, 404, { error: 'Not found' });
}

// ---------- static admin UI ----------
const UI = path.join(HERE, 'ui');
const UI_TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
async function serveUi(res, p) {
  let name = p.replace(/^\/admin\/?/, '');
  if (!/^[\w-]+\.(js|css|svg)$/.test(name)) name = 'index.html';
  try { const b = await fsp.readFile(path.join(UI, name)); send(res, 200, b, { 'Content-Type': UI_TYPES[path.extname(name)], 'Content-Security-Policy': CSP, 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'same-origin' }); } catch { send(res, 404, 'Not found'); }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname;
    if (p === '/api/lead' && req.method === 'POST') return await apiLead(req, res);
    if (p === '/api/register/upload' && req.method === 'POST') return await nurseApi.publicUpload(req, res);
    if (p === '/api/register' && req.method === 'POST') return await nurseApi.publicRegister(req, res);
    if (p === '/api/hit' && req.method === 'POST') return await apiHit(req, res);
    if (p.startsWith('/api/nurse/')) return await nurseApi.portal(req, res, p);
    if (p.startsWith('/api/admin/') || p === '/api/admin') return await admin(req, res, url);
    if (p.startsWith('/media/')) return await serveMedia(req, res, p.slice(7));
    if (p === '/admin' || p.startsWith('/admin/')) return await serveUi(res, p);
    if (p === '/api/health') return send(res, 200, { ok: true });
    send(res, 404, { error: 'Not found' });
  } catch (e) {
    if (!res.headersSent) send(res, e.code >= 400 && e.code < 500 ? e.code : 500, { error: e.code >= 400 && e.code < 500 ? e.message : 'Server error' });
    if (!(e.code >= 400 && e.code < 500)) console.error(e);
  }
});
const SOCK = process.env.HN_SOCKET;
if (SOCK) {
  try { fs.unlinkSync(SOCK); } catch {}
  server.listen(SOCK, () => { fs.chmodSync(SOCK, 0o666); console.log('HireNurse admin on ' + SOCK); loadDefaults(); });
} else server.listen(PORT, HOST, () => { console.log(`HireNurse admin on http://${HOST}:${PORT}`); loadDefaults(); });
process.on('SIGTERM', () => { if (hitsDirty) writeJson('hits.json', hits); process.exit(0); });
