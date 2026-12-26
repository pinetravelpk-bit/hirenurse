/* HireNurse.pk admin panel (vanilla JS, no build step) */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const fmtN = (n) => Number(n || 0).toLocaleString('en-US');
const ago = (t) => { const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; if (s < 86400 * 30) return Math.floor(s / 86400) + ' d ago'; return new Date(t).toLocaleDateString('en-GB'); };
const dt = (t) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const KIND = { hire: 'Care request', register: 'Nurse registration', contact: 'Enquiry', equipment: 'Equipment', visit: 'Home visit', employer: 'Staffing request', cv: 'CV / job application', overseas: 'Overseas parents care', replacement: 'Replacement', interview: 'Interview booking', urgent: 'Urgent nurse request', feedback: 'Nurse feedback' };
const FIELD = { name: 'Name', phone: 'Phone', email: 'Email', city: 'City', service: 'Type of care', schedule: 'Schedule', qualification: 'Qualification', notes: 'Notes', start: 'Start date', mode: 'Rent or buy', item: 'Item', duration: 'Duration', date: 'Date', time: 'Time', organisation: 'Organisation', count: 'Staff needed', experience: 'Experience', country: 'Lives in', booking: 'Booking', reason: 'Reason', urgency: 'Urgency', registration: 'Registration no.', nurse: 'Preferred nurse' };
const STATUS = ['new', 'contacted', 'won', 'lost'];

const ICONS = {
  nurse: '<path d="M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/><path d="M12 15v4M10 17h4"/>',
  dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
  pages: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  price: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  jobs: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  rocket: '<path d="M5 19c-1-3 0-6 3-8l3 3c-2 3-5 4-6 5zM12 15l-3-3c2-5 6-8 12-9-1 6-4 10-9 12z"/><circle cx="15" cy="9" r="1.5"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a6 6 0 0 1 4 6.5"/>',
  ext: '<path d="M14 3h7v7M10 14 21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  logs: '<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
};
const ic = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

// ---------- api ----------
async function api(path, opts = {}) {
  const o = { method: opts.method || 'GET', headers: { 'X-HN': '1' }, credentials: 'same-origin' };
  if (opts.body !== undefined) { if (opts.raw) { o.body = opts.body; Object.assign(o.headers, opts.headers || {}); } else { o.body = JSON.stringify(opts.body); o.headers['Content-Type'] = 'application/json'; } }
  const r = await fetch('/api/admin' + path, o);
  let data = {}; try { data = await r.json(); } catch {}
  if (r.status === 401 && path !== '/login') { state.user = null; renderAuth(); throw new Error('Please sign in.'); }
  if (!r.ok) throw new Error(data.error || 'Something went wrong (' + r.status + ')');
  return data;
}
function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => (t.className = ''), 3200); }
const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message, true); } };

// ---------- tooltip ----------
document.addEventListener('mouseover', (e) => { const el = e.target.closest('[data-tip]'); const tip = $('#tip'); if (!el) { tip.className = ''; return; } tip.innerHTML = el.dataset.tip; tip.className = 'on'; });
document.addEventListener('mousemove', (e) => { const tip = $('#tip'); if (!tip.classList.contains('on')) return; const w = tip.offsetWidth; tip.style.left = Math.min(window.innerWidth - w - 8, e.clientX + 14) + 'px'; tip.style.top = e.clientY - 44 + 'px'; });

// ---------- state & routing ----------
const state = { user: null, role: '', dirty: false, newLeads: 0 };
const NAV = [
  ['dashboard', 'Dashboard', 'dash'], ['leads', 'Leads inbox', 'inbox'], ['nurses', 'Nurses', 'nurse'], ['pages', 'Pages & SEO', 'pages'], ['prices', 'Prices', 'price'],
  ['jobs', 'Job openings', 'jobs'], ['settings', 'Site settings', 'cog'], ['founder', 'Founder profile', 'user'], ['media', 'Media library', 'image'],
  ['publish', 'Publish', 'rocket'], ['logs', 'Server logs', 'logs'], ['team', 'Team & account', 'team'],
];
const route = () => (location.hash.slice(2) || 'dashboard').split('/')[0];
window.addEventListener('hashchange', () => state.user && renderPage());

async function boot() {
  const rm = location.hash.match(/^#\/reset\/([a-f0-9]{64})$/);
  if (rm) return renderReset(rm[1]);
  try { const s = await api('/state'); if (s.user) enter(s.user); else renderAuth(s.setup); }
  catch (e) { $('#app').innerHTML = `<div class="boot"><p>Could not reach the admin server. ${esc(e.message)}</p></div>`; }
}

function renderAuth(setup) {
  $('#app').className = '';
  $('#app').innerHTML = `<div class="auth"><form class="auth-card" id="authf"><div class="boot-logo">HireNurse<span>.pk</span></div>
  ${setup ? `<p><b>First-time setup.</b> Enter the setup code from the server and choose the owner login. Find the code with this command in the Hostinger browser terminal:<br><code>cat /var/lib/hirenurse/SETUP-CODE.txt</code></p>
  <label>Setup code<input name="code" required autocomplete="off"></label>` : '<p>Sign in to manage the website.</p>'}
  <label>Username<input name="username" required autocomplete="username" minlength="3"></label>
  <label>Password${setup ? ' (10+ characters)' : ''}<input name="password" type="password" required autocomplete="${setup ? 'new-password' : 'current-password'}" minlength="${setup ? 10 : 1}"></label>
  <div class="err" id="autherr"></div><button class="btn primary block">${setup ? 'Create owner account' : 'Sign in'}</button>${setup ? '' : '<p><a href="#" id="forgot">Forgot password?</a></p>'}</form></div>`;
  $('#authf').addEventListener('submit', async (e) => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target));
    try { await api(setup ? '/setup' : '/login', { method: 'POST', body: fd }); const s = await api('/state'); enter(s.user); }
    catch (err) { $('#autherr').textContent = err.message; }
  });
  if ($('#forgot')) $('#forgot').onclick = (e) => { e.preventDefault(); renderForgot(); };
}
// signed in: force a new password first when the account still has a temporary one
function enter(u) {
  state.user = u.username; state.role = u.role;
  if (!u.mustChange) return renderShell();
  $('#app').className = '';
  $('#app').innerHTML = `<div class="auth"><form class="auth-card" id="mcf"><div class="boot-logo">HireNurse<span>.pk</span></div>
  <p><b>Choose your own password.</b> You signed in with a temporary password. Set a new one to continue.</p>
  <label>Temporary password<input name="current" type="password" required autocomplete="current-password"></label>
  <label>New password (10+ characters)<input name="password" type="password" required minlength="10" autocomplete="new-password"></label>
  <label>Email for password reset (optional)<input name="email" type="email" autocomplete="email" value="${esc(u.email || '')}"></label>
  <div class="err" id="mcerr"></div><button class="btn primary block">Save and continue</button></form></div>`;
  $('#mcf').addEventListener('submit', async (e) => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target));
    try { await api('/password', { method: 'POST', body: { current: fd.current, password: fd.password } }); if (fd.email) await api('/account', { method: 'POST', body: { email: fd.email } }); toast('Password saved'); renderShell(); }
    catch (err) { $('#mcerr').textContent = err.message; }
  });
}
function renderForgot() {
  $('#app').className = '';
  $('#app').innerHTML = `<div class="auth"><form class="auth-card" id="fgf"><div class="boot-logo">HireNurse<span>.pk</span></div>
  <p><b>Forgot your password?</b> Enter your username or the email saved on your login. We will email you a reset link that works for 30 minutes.</p>
  <label>Username or email<input name="login" required autocomplete="username"></label>
  <div class="err" id="fgerr"></div><p id="fgok" hidden></p><button class="btn primary block">Send reset link</button><p><a href="#" id="back">Back to sign in</a></p></form></div>`;
  $('#back').onclick = (e) => { e.preventDefault(); renderAuth(false); };
  $('#fgf').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { const r = await api('/forgot', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); $('#fgerr').textContent = ''; $('#fgok').hidden = false; $('#fgok').textContent = r.message; }
    catch (err) { $('#fgerr').textContent = err.message; }
  });
}
function renderReset(token) {
  $('#app').className = '';
  $('#app').innerHTML = `<div class="auth"><form class="auth-card" id="rsf"><div class="boot-logo">HireNurse<span>.pk</span></div>
  <p><b>Set a new password</b> for your admin login.</p>
  <label>New password (10+ characters)<input name="password" type="password" required minlength="10" autocomplete="new-password"></label>
  <div class="err" id="rserr"></div><button class="btn primary block">Save new password</button></form></div>`;
  $('#rsf').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api('/reset', { method: 'POST', body: { token, password: new FormData(e.target).get('password') } }); history.replaceState(null, '', '#/dashboard'); const s = await api('/state'); toast('Password changed'); enter(s.user); }
    catch (err) { $('#rserr').textContent = err.message; }
  });
}

function renderShell() {
  $('#app').className = '';
  $('#app').innerHTML = `<div class="shell"><aside class="side" id="side"><div class="brand">HireNurse<span>.pk</span><small>ADMIN PANEL</small></div><nav id="nav">${NAV.map(([k, t, i]) => `<a href="#/${k}" data-k="${k}">${ic(i)}<span>${t}</span>${k === 'leads' ? '<span class="count" id="newcount" hidden></span>' : k === 'nurses' ? '<span class="count" id="regcount" hidden></span>' : ''}</a>`).join('')}</nav>
  <div class="foot"><a href="/" target="_blank" rel="noopener">${ic('ext')} View website</a><span>Signed in as <b>${esc(state.user)}</b></span><a href="#" id="logout">${ic('out')} Sign out</a></div></aside>
  <div class="main"><div class="topbar"><button class="btn sm menu" id="menu" aria-label="Menu">${ic('menu')}</button><div class="grow"></div><span class="pubstate" id="pubstate"></span><button class="btn primary" id="pubbtn">${ic('rocket')} Publish changes</button></div><div class="content" id="content"></div></div></div>`;
  $('#menu').onclick = () => $('#side').classList.toggle('open');
  $('#nav').onclick = () => $('#side').classList.remove('open');
  $('#logout').onclick = guard(async (e) => { e.preventDefault(); await api('/logout', { method: 'POST' }); state.user = null; renderAuth(false); });
  $('#pubbtn').onclick = guard(publishNow);
  renderPage(); refreshPub(); clearInterval(boot.t); boot.t = setInterval(refreshPub, 15000);
}

async function refreshPub() {
  if (!state.user) return;
  try {
    const p = await api('/publish');
    state.dirty = p.dirty;
    // the panel was updated on the server while this tab was open: offer a reload
    if (p.ui) { if (!state.ui) state.ui = p.ui; else if (p.ui !== state.ui && !$('#newver')) { const b = document.createElement('div'); b.id = 'newver'; b.innerHTML = '<span>The admin panel has new features. Reload to use them.</span><button class="btn primary sm" type="button">Reload now</button>'; b.querySelector('button').onclick = () => location.reload(); document.body.appendChild(b); } }
    const run = p.queued || p.state === 'running';
    const el = $('#pubstate'); if (!el) return;
    el.innerHTML = run ? '<span class="dot run"></span><span class="txt">Publishing...</span>' : p.state === 'failed' ? '<span class="dot fail"></span><span class="txt">Last publish failed</span>' : p.dirty ? '<span class="dot dirty"></span><span class="txt">Unpublished changes</span>' : '<span class="dot"></span><span class="txt">Website is up to date</span>';
    $('#pubbtn').disabled = run;
    if (run) { clearTimeout(refreshPub.t); refreshPub.t = setTimeout(refreshPub, 4000); }
    if (route() === 'publish' && $('#publog')) renderPublishInfo(p);
  } catch {}
}
async function publishNow() {
  if (!confirm('Publish all saved changes to the live website now? It takes about 1 to 3 minutes.')) return;
  await api('/publish', { method: 'POST' }); toast('Publishing started. The live site updates in 1 to 3 minutes.'); refreshPub();
}
function afterSave(msg = 'Saved') { state.dirty = true; toast(msg + '. Press "Publish changes" to put it live.'); refreshPub(); }

function renderPage() {
  const r = NAV.some((n) => n[0] === route()) ? route() : 'dashboard';
  $$('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.k === r));
  $$('.drawer-bg').forEach((x) => x.remove()); const c = $('#content'); c.onclick = null; c.innerHTML = '<p class="empty">Loading...</p>';
  window.scrollTo(0, 0);
  guard(PAGES[r])(c);
}

// ---------- charts (SVG; single series each, no dual axis) ----------
function columnChart(rows, key, label, cls = '') {
  const W = 640, H = 210, L = 34, B = 24, T = 10, n = rows.length;
  const max = Math.max(1, ...rows.map((r) => r[key])); const nice = niceMax(max);
  const bw = (W - L) / n; const y = (v) => T + (H - T - B) * (1 - v / nice);
  const ticks = [0, nice / 2, nice];
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}, last 30 days">`;
  s += ticks.map((t) => `<line class="grid" x1="${L}" x2="${W}" y1="${y(t)}" y2="${y(t)}"/><text x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${fmtN(t)}</text>`).join('');
  rows.forEach((r, i) => {
    const v = r[key], x = L + i * bw, h = Math.max(v ? 3 : 0, H - B - y(v)), w = Math.max(3, bw - 4);
    const d = new Date(r.d + 'T00:00:00');
    s += `<g data-tip="<b>${fmtN(v)}</b>${esc(label)} on ${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}"><rect class="hit" x="${x}" y="${T}" width="${bw}" height="${H - T - B}"/><path class="bar ${cls}" d="${roundTop(x + 2, H - B - h, w, h)}"/></g>`;
    if (i % 5 === 0 || i === n - 1) s += `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })}</text>`;
  });
  return s + '</svg>';
}
const niceMax = (m) => { const p = Math.pow(10, Math.floor(Math.log10(m))); for (const k of [1, 2, 2.5, 5, 10]) if (k * p >= m) return Math.max(2, k * p); return m; };
const roundTop = (x, y, w, h) => { if (h <= 0) return ''; const r = Math.min(4, w / 2, h); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };
function hbars(list, fmtName = (x) => x, emptyMsg = 'No data yet') {
  if (!list.length) return `<p class="empty">${emptyMsg}</p>`;
  const max = Math.max(...list.map((x) => x[1]));
  return `<div class="hbars">${list.map(([k, v]) => `<div class="hbar" data-tip="<b>${fmtN(v)}</b>${esc(fmtName(k))}"><span class="nm">${esc(fmtName(k))}</span><svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><rect class="bg" x="0" y="0" width="100" height="12" rx="4"/><rect class="fg" x="0" y="0" width="${Math.max(2, (v / max) * 100)}" height="12" rx="4"/></svg><span class="n">${fmtN(v)}</span></div>`).join('')}</div>`;
}

// ---------- pages ----------
const PAGES = {};

const setRegCount = (n) => { const rc = $('#regcount'); if (rc) { rc.hidden = !n; rc.textContent = n; } };
PAGES.dashboard = async (c) => {
  const o = await api('/overview');
  state.newLeads = o.kpi.newLeads; const nc = $('#newcount'); if (nc) { nc.hidden = !o.kpi.newLeads; nc.textContent = o.kpi.newLeads; } setRegCount(o.kpi.newRegs);
  const done = o.checklist.filter((x) => x[1]).length, pct = Math.round((done / o.checklist.length) * 100);
  const conv = o.kpi.visitors30 ? ((o.kpi.leads30 / o.kpi.visitors30) * 100).toFixed(1) + '%' : 'n/a';
  const hour = new Date().getHours(); const hi = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  c.innerHTML = `
  <div class="hero-band"><div><h1>${hi}, ${esc(o.user)}</h1><p>${o.kpi.newLeads ? `You have <b>${o.kpi.newLeads}</b> new lead${o.kpi.newLeads > 1 ? 's' : ''} waiting for a call back.` : 'No new leads waiting. Everything is handled.'}${o.kpi.newRegs ? ` <a href="#/nurses"><b>${o.kpi.newRegs}</b> new nurse registration${o.kpi.newRegs > 1 ? 's' : ''}</a> on the Nurses page.` : ''}</p></div><div class="actions"><a class="btn" href="#/leads">Open leads inbox</a><a class="btn" href="/" target="_blank" rel="noopener">View website</a></div></div>
  ${o.nurses?.alerts?.length ? `<div class="card nalert"><h2>PNMC registration alerts</h2><p class="sub">Nurses whose registration has expired or expires within 60 days. A reminder email goes to owners once a day when email sending is set up.</p><ul class="feed">${o.nurses.alerts.map((a) => `<li><span><a href="#/nurses/${esc(a.id)}"><b>${esc(a.name)}</b></a> <small>${esc(a.id)}</small></span><span class="badge ${a.state === 'expired' ? 'bad' : 'warn'}">${a.state === 'expired' ? 'Expired' : 'Expires'} ${esc(a.expiry)}</span></li>`).join('')}</ul></div><br>` : ''}
  <div class="kpis">
    <div class="kpi"><div class="label">New leads</div><div class="val">${fmtN(o.kpi.newLeads)}</div><div class="note">${fmtN(o.kpi.leadsToday)} today, ${fmtN(o.kpi.leads7)} this week</div></div>
    <div class="kpi"><div class="label">Leads, 30 days</div><div class="val">${fmtN(o.kpi.leads30)}</div><div class="note">${fmtN(o.kpi.won)} won, ${fmtN(o.kpi.totalLeads)} all time</div></div>
    <div class="kpi"><div class="label">Visitors, 30 days</div><div class="val">${fmtN(o.kpi.visitors30)}</div><div class="note">${fmtN(o.kpi.visitorsToday)} today, ${fmtN(o.kpi.views30)} page views</div></div>
    <div class="kpi"><div class="label">Lead rate</div><div class="val">${conv}</div><div class="note">Leads per visitor, 30 days</div></div>
  </div>
  <div class="cards c11">
    <div class="card"><h2>Leads per day</h2><p class="sub">Form requests received, last 30 days</p>${columnChart(o.series, 'leads', 'leads')}</div>
    <div class="card"><h2>Visitors per day</h2><p class="sub">Unique visitors, last 30 days (no cookies used)</p>${columnChart(o.series, 'visitors', 'visitors', 'alt')}</div>
  </div><br>
  <div class="cards c3">
    <div class="card"><h2>Leads by type</h2><p class="sub">Last 30 days</p>${hbars(o.byKind, (k) => KIND[k] || k, 'No leads in the last 30 days')}</div>
    <div class="card"><h2>Leads by city</h2><p class="sub">Last 30 days</p>${hbars(o.byCity, (k) => k, 'No leads in the last 30 days')}</div>
    <div class="card"><h2>Traffic sources</h2><p class="sub">Where visitors came from, 30 days</p>${hbars(o.refs, (k) => k, 'No visits recorded yet')}</div>
  </div><br>
  <div class="cards c2">
    <div class="card"><h2>Latest leads</h2><p class="sub">Click a lead to open it</p>${o.recent.length ? `<ul class="mini-leads">${o.recent.map(miniLead).join('')}</ul>` : '<p class="empty">No leads yet. Requests from the website forms will appear here.</p>'}</div>
    <div class="card"><h2>Website setup</h2><p class="sub">${done} of ${o.checklist.length} done</p><div class="progress"><i id="prog"></i></div><ul class="checklist">${o.checklist.map(([t, y]) => `<li><span class="tick ${y ? 'y' : ''}">${y ? '✓' : '!'}</span>${esc(t)}</li>`).join('')}</ul><br><a class="btn sm" href="#/settings">Complete settings</a></div>
  </div><br>
  <div class="cards c3">
    <div class="card"><h2>Top pages</h2><p class="sub">Most viewed, 30 days</p>${hbars(o.topPages, (k) => k, 'No visits recorded yet')}</div>
    <div class="card"><h2>Devices</h2><p class="sub">Page views by device, 30 days</p>${hbars(o.devices, (k) => k[0].toUpperCase() + k.slice(1), 'No visits recorded yet')}</div>
    <div class="card"><h2>Recent activity</h2><p class="sub">Changes made in this panel</p>${o.activity.length ? `<ul class="feed">${o.activity.map((a) => `<li><span>${esc(a.action)} <small>by ${esc(a.user)}</small></span><span>${ago(a.at)}</span></li>`).join('')}</ul>` : '<p class="empty">No activity yet</p>'}</div>
  </div>`;
  $('#prog').style.width = pct + '%';
  $$('.mini-leads li', c).forEach((li) => (li.onclick = () => { location.hash = '#/leads/' + li.dataset.id; }));
};
const leadName = (l) => l.fields.name || l.fields.organisation || l.fields.phone || l.fields.email || 'Unknown';
const initials = (s) => String(s).split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
const miniLead = (l) => `<li data-id="${esc(l.id)}"><span class="av">${esc(initials(leadName(l)))}</span><span class="who"><b>${esc(leadName(l))}</b><small>${esc(KIND[l.kind] || l.kind)}${l.fields.city ? ' · ' + esc(l.fields.city) : ''} · ${ago(l.at)}</small></span><span class="badge ${esc(l.status)}">${esc(l.status)}</span></li>`;

// server logs (owner only)
PAGES.logs = async (c) => {
  const days = +(location.hash.split('/')[2] || 7);
  if (state.role !== 'owner') { c.innerHTML = '<div class="head"><div><h1>Server logs</h1><p>Only the owner can see the server logs.</p></div></div>'; return; }
  const o = await api('/logs?days=' + days);
  const tabs = `<div class="tabs" id="lgtabs">${[[1, 'Today'], [7, '7 days'], [30, '30 days']].map(([d, t]) => `<button data-d="${d}" class="${d === days ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const head = `<div class="head"><div><h1>Server logs</h1><p>What the web server for hirenurse.pk recorded: real visits, search and AI crawlers, missing pages and errors. Bots are counted separately and left out of visits.</p></div><button class="btn" id="lgre">Refresh</button></div>`;
  if (!o.ok) {
    c.innerHTML = head + `<div class="card"><h2>Logs are not available yet</h2><p class="sub">${o.reason === 'denied' ? 'The admin panel is not allowed to read the log folder.' : 'The log folder /var/log/nginx/hirenurse.pk does not exist yet.'} It is set up on the next deploy. To do it now, run this on the VPS:</p><pre class="logbox">sudo bash /opt/hirenurse/deploy/logs-setup.sh</pre></div>`;
    $('#lgre').onclick = () => renderPage(); return;
  }
  const k = o.kpi; const per = days === 1 ? 'today' : `last ${days} days`;
  const tbl = (rows, cols, empty) => rows.length ? `<div class="tablewrap"><table><thead><tr>${cols.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${esc(String(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="empty">${empty}</p>`;
  const box = (lines, empty) => lines && lines.length ? `<pre class="logbox">${esc(lines.join('\n'))}</pre>` : `<p class="empty">${empty}</p>`;
  c.innerHTML = head + tabs + `
  <div class="kpis">
    <div class="kpi"><div class="label">Visitors</div><div class="val">${fmtN(k.visitors)}</div><div class="note">${fmtN(k.views)} page views, ${per}</div></div>
    <div class="kpi"><div class="label">Crawler visits</div><div class="val">${fmtN(k.botHits)}</div><div class="note">Google, Bing, AI and other bots</div></div>
    <div class="kpi"><div class="label">Missing pages (404)</div><div class="val">${fmtN(k.notFound)}</div><div class="note">Requests by people, ${per}</div></div>
    <div class="kpi"><div class="label">Server errors (5xx)</div><div class="val">${fmtN(k.errors5)}</div><div class="note">${k.errors5 ? 'Check the error log below' : 'None, all good'}</div></div>
  </div>
  ${days > 1 ? `<div class="cards c11">
    <div class="card"><h2>Page views per day</h2><p class="sub">Real visitors only, ${per}</p>${columnChart(o.series, 'views', 'page views')}</div>
    <div class="card"><h2>Crawler visits per day</h2><p class="sub">Search engines and AI bots, ${per}</p>${columnChart(o.series, 'bots', 'crawler visits', 'alt')}</div>
  </div><br>` : ''}
  <div class="cards c3">
    <div class="card"><h2>Top pages</h2><p class="sub">Most viewed by people, ${per}</p>${hbars(o.topPages, (x) => x, 'No visits recorded yet')}</div>
    <div class="card"><h2>Search and AI crawlers</h2><p class="sub">Visits by bot, ${per}</p>${hbars(o.bots, (x) => x, 'No crawler visits yet')}</div>
    <div class="card"><h2>Pages crawlers read most</h2><p class="sub">Google, Bing and AI bots, ${per}</p>${hbars(o.botPages, (x) => x, 'No crawler visits yet')}</div>
  </div><br>
  <div class="cards c3">
    <div class="card"><h2>Missing pages (404)</h2><p class="sub">Links people opened that do not exist</p>${hbars(o.notFound, (x) => x, 'No missing pages. Good.')}</div>
    <div class="card"><h2>Traffic sources</h2><p class="sub">Other websites that sent visitors</p>${hbars(o.refs, (x) => x, 'No referring sites yet')}</div>
    <div class="card"><h2>Devices</h2><p class="sub">Page views by device</p>${hbars(o.devices, (x) => x, 'No visits recorded yet')}</div>
  </div><br>
  <div class="card"><h2>Latest visits</h2><p class="sub">Newest first. The last part of each IP address is hidden.</p>${tbl(o.recent, ['Time', 'Visitor', 'Page', 'Status', 'Device'], 'No visits recorded yet')}</div><br>
  <div class="cards c2">
    <div class="card"><h2>Web server errors</h2><p class="sub">Last 25 lines of the nginx error log</p>${box(o.errorLog, 'No errors logged. Good.')}</div>
    <div class="card"><h2>Deploys</h2><p class="sub">Last 25 lines of the deploy log</p>${box(o.deployLog, 'The deploy log could not be read.')}</div>
  </div>
  <p class="sub logfoot">Read from ${o.files} log file${o.files === 1 ? '' : 's'}. Figures refresh every minute. Logs are kept 30 days.</p>`;
  $('#lgre').onclick = () => renderPage();
  $$('#lgtabs button').forEach((b) => (b.onclick = () => { location.hash = '#/logs/' + b.dataset.d; }));
};

// leads
PAGES.leads = async (c) => {
  const { leads } = await api('/leads');
  const f = { status: '', kind: '', q: '' };
  c.innerHTML = `<div class="head"><div><h1>Leads inbox</h1><p>Requests from families, patients and organisations. Call back, update the status and keep notes. Nurse registrations are on the <a href="#/nurses">Nurses</a> page.</p></div><a class="btn" href="/api/admin/leads.csv">Download CSV</a></div>
  <div class="tabs" id="stabs">${['', ...STATUS].map((s) => `<button data-s="${s}" class="${s ? '' : 'on'}">${s ? s[0].toUpperCase() + s.slice(1) : 'All'} (${s ? leads.filter((l) => l.status === s).length : leads.length})</button>`).join('')}</div>
  <div class="filters"><input class="grow" id="lq" placeholder="Search name, phone, city, notes..."><select id="lk"><option value="">All types</option>${Object.entries(KIND).filter(([k]) => !['register', 'cv'].includes(k)).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
  <div class="tablewrap"><table><thead><tr><th>Name</th><th>Type</th><th>Phone</th><th>City</th><th>Received</th><th>Status</th></tr></thead><tbody id="lrows"></tbody></table></div>`;
  const draw = () => {
    const q = f.q.toLowerCase();
    const rows = leads.filter((l) => (!f.status || l.status === f.status) && (!f.kind || l.kind === f.kind) && (!q || JSON.stringify(l.fields).toLowerCase().includes(q) || l.note.toLowerCase().includes(q)));
    $('#lrows').innerHTML = rows.length ? rows.map((l) => `<tr class="click" data-id="${esc(l.id)}"><td><b>${esc(leadName(l))}</b></td><td>${esc(KIND[l.kind] || l.kind)}</td><td>${esc(l.fields.phone || '')}</td><td>${esc(l.fields.city || '')}</td><td>${ago(l.at)}</td><td><span class="badge ${esc(l.status)}">${esc(l.status)}</span></td></tr>`).join('') : '<tr><td colspan="6"><p class="empty">No leads match.</p></td></tr>';
    $$('#lrows tr.click').forEach((tr) => (tr.onclick = () => openLead(leads.find((l) => l.id === tr.dataset.id), leads, draw)));
  };
  $('#stabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; f.status = b.dataset.s; $$('#stabs button').forEach((x) => x.classList.toggle('on', x === b)); draw(); };
  $('#lq').oninput = (e) => { f.q = e.target.value; draw(); };
  $('#lk').onchange = (e) => { f.kind = e.target.value; draw(); };
  draw();
  const id = location.hash.split('/')[2]; if (id) { const l = leads.find((x) => x.id === id); if (l) openLead(l, leads, draw); }
};
function drawer(html) {
  const bg = document.createElement('div'); bg.className = 'drawer-bg'; bg.innerHTML = `<div class="drawer" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(bg);
  const close = () => { bg.remove(); document.removeEventListener('keydown', key); };
  const key = (e) => e.key === 'Escape' && close();
  document.addEventListener('keydown', key);
  bg.addEventListener('mousedown', (e) => e.target === bg && close());
  $$('[data-close]', bg).forEach((b) => (b.onclick = close));
  return { el: bg, close };
}
function openLead(l, leads, redraw) {
  const isReg = ['register', 'cv'].includes(l.kind);
  const phone = (l.fields.phone || '').replace(/[^\d+]/g, ''); const wa = phone.replace(/^\+/, '').replace(/^0/, '92');
  const d = drawer(`<div class="dh"><div><h2>${esc(leadName(l))}</h2><p class="sub">${esc(KIND[l.kind] || l.kind)} · received ${dt(l.at)}</p></div><button class="btn sm" data-close>Close</button></div>
  <div class="actions">${phone ? `<a class="btn primary" href="tel:${esc(phone)}">Call ${esc(l.fields.phone)}</a><a class="btn" href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${l.fields.email ? `<a class="btn" href="mailto:${esc(l.fields.email)}">Email</a>` : ''}</div>
  <dl class="kv">${Object.entries(l.fields).map(([k, v]) => `<dt>${esc(FIELD[k] || k)}</dt><dd>${esc(v)}</dd>`).join('')}<dt>Sent from page</dt><dd>${l.page ? `<a href="${esc(l.page)}" target="_blank" rel="noopener">${esc(l.page)}</a>` : '-'}</dd><dt>Device</dt><dd>${esc(l.device || '-')}</dd></dl>
  <label class="f">Status</label><div class="tabs" id="lst">${STATUS.map((s) => `<button data-s="${s}" class="${l.status === s ? 'on' : ''}">${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}</div>
  <label class="f">Notes for your team<textarea id="lnote" placeholder="${isReg ? 'Called, interview booked for Monday, documents to bring...' : 'Called on Monday, family wants a female nurse for night shift...'}">${esc(l.note)}</textarea></label>
  ${l.reg ? '<div id="lreg"><p class="empty">Loading the full registration...</p></div>' : ''}${['register', 'cv'].includes(l.kind) ? '<div class="actions"><button class="btn" id="lnurse">Create nurse profile from this lead</button></div>' : ''}<div class="actions"><button class="btn primary" id="lsave">Save notes</button><button class="btn danger" id="ldel">${isReg ? 'Delete registration' : 'Delete lead'}</button></div>`);
  const upd = guard(async (body) => { Object.assign(l, await api('/leads/' + l.id, { method: 'PATCH', body })); redraw(); toast(isReg ? 'Registration updated' : 'Lead updated'); });
  $('#lst', d.el).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $$('#lst button', d.el).forEach((x) => x.classList.toggle('on', x === b)); upd({ status: b.dataset.s }); };
  $('#lsave', d.el).onclick = () => upd({ note: $('#lnote', d.el).value });
  if (l.reg) showRegistration(l, d);
  if ($('#lnurse', d.el)) $('#lnurse', d.el).onclick = guard(async () => { const r = await api('/nurses', { method: 'POST', body: { fromLead: l.id } }); d.close(); toast('Nurse profile created as a draft'); location.hash = '#/nurses/' + r.id; });
  $('#ldel', d.el).onclick = guard(async () => { if (!confirm(isReg ? 'Delete this registration and its photos and documents permanently?' : 'Delete this lead permanently?')) return; await api('/leads/' + l.id, { method: 'DELETE' }); leads.splice(leads.indexOf(l), 1); redraw(); d.close(); toast(isReg ? 'Registration deleted' : 'Lead deleted'); });
}

// pages & SEO
const lenBadge = (n, lo, hi) => (n >= lo && n <= hi ? 'ok' : 'bad');
PAGES.pages = async (c) => {
  const { pages, value } = await api('/pages');
  const groups = [...new Set(pages.map((p) => p.group))];
  const f = { g: '', q: '' };
  c.innerHTML = `<div class="head"><div><h1>Pages & SEO</h1><p>${pages.length} pages. Change the Google title, meta description, main heading and keywords, hide a page from Google, or add your own section to any page.</p></div></div>
  <div class="tabs" id="gtabs"><button class="on" data-g="">All (${pages.length})</button>${groups.map((g) => `<button data-g="${esc(g)}">${esc(g)} (${pages.filter((p) => p.group === g).length})</button>`).join('')}</div>
  <div class="filters"><input class="grow" id="pq" placeholder="Search by address or title..."></div>
  <div class="tablewrap"><table><thead><tr><th>Page</th><th>Google title</th><th>Title</th><th>Description</th><th>Words</th><th>Edited</th></tr></thead><tbody id="prows"></tbody></table></div>`;
  const cur = (p) => ({ ...p, ...Object.fromEntries(Object.entries(value[p.key] || {}).filter(([, v]) => (Array.isArray(v) ? v.length : v))) });
  const draw = () => {
    const q = f.q.toLowerCase();
    const rows = pages.filter((p) => (!f.g || p.group === f.g) && (!q || (p.key + ' ' + cur(p).title).toLowerCase().includes(q)));
    $('#prows').innerHTML = rows.map((p) => { const x = cur(p); const tl = x.title.length + 16, dl = x.description.length; return `<tr class="click" data-k="${esc(p.key)}"><td><b>${esc(p.key)}</b></td><td>${esc(x.title)}</td><td><span class="badge ${lenBadge(tl, 30, 65) === 'ok' ? 'ok' : 'warn'}">${tl}</span></td><td><span class="badge ${lenBadge(dl, 110, 165) === 'ok' ? 'ok' : 'warn'}">${dl}</span></td><td>${fmtN(p.words)}</td><td>${value[p.key] ? '<span class="badge new">Edited</span>' : ''}${value[p.key]?.noindex ? ' <span class="badge lost">Hidden</span>' : ''}</td></tr>`; }).join('');
    $$('#prows tr').forEach((tr) => (tr.onclick = () => editPage(pages.find((p) => p.key === tr.dataset.k), value, draw)));
  };
  $('#gtabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; f.g = b.dataset.g; $$('#gtabs button').forEach((x) => x.classList.toggle('on', x === b)); draw(); };
  $('#pq').oninput = (e) => { f.q = e.target.value; draw(); };
  draw();
};
function editPage(p, value, redraw) {
  const o = value[p.key] || {};
  const d = drawer(`<div class="dh"><div><h2>Edit page</h2><p class="sub"><a href="${esc(p.key)}" target="_blank" rel="noopener">hirenurse.pk${esc(p.key)}</a></p></div><button class="btn sm" data-close>Close</button></div>
  <p class="sub">Leave a box empty to keep the original text. Google preview:</p>
  <div class="serp"><div class="u">hirenurse.pk › ${esc(p.key.split('/').filter(Boolean).join(' › '))}</div><div class="t" id="st"></div><div class="d" id="sd"></div></div>
  <label class="f">Google title <span class="counter" id="ct"></span><input id="et" value="${esc(o.title || '')}" placeholder="${esc(p.title)}" maxlength="120"><small>" | HireNurse.pk" is added at the end automatically. Aim for 30 to 60 characters in total.</small></label>
  <label class="f">Meta description <span class="counter" id="cd"></span><textarea id="ed" maxlength="320" placeholder="${esc(p.description)}">${esc(o.description || '')}</textarea><small>Aim for 120 to 160 characters. Mention the service, the city and a reason to click.</small></label>
  <label class="f">Main heading (H1)<input id="eh" value="${esc(o.h1 || '')}" placeholder="${esc(p.h1)}" maxlength="160"></label>
  <label class="f">Keywords <small>(comma separated)</small><input id="ek" value="${esc((o.keywords || []).join(', '))}" placeholder="${esc(p.keywords.slice(0, 8).join(', '))}"></label>
  <label class="check"><input type="checkbox" id="en" ${o.noindex ? 'checked' : ''}> Hide this page from Google (noindex, removed from sitemap)</label>
  <label class="f">Extra section at the end of the page <small>Simple format: "## Heading", "- list item", **bold**, [link text](/contact/). Leave empty for none.</small><textarea id="ex" rows="9">${esc(o.extra || '')}</textarea></label>
  <div class="actions"><button class="btn primary" id="psave">Save page</button><button class="btn" id="preset">Reset to original</button></div>`);
  const prev = () => {
    const t = ($('#et', d.el).value || p.title) + ' | HireNurse.pk', ds = $('#ed', d.el).value || p.description;
    $('#st', d.el).textContent = t.length > 62 ? t.slice(0, 60) + '...' : t; $('#sd', d.el).textContent = ds.length > 160 ? ds.slice(0, 157) + '...' : ds;
    const ct = $('#ct', d.el); ct.textContent = t.length + ' characters'; ct.className = 'counter ' + lenBadge(t.length, 30, 65);
    const cd = $('#cd', d.el); cd.textContent = ds.length + ' characters'; cd.className = 'counter ' + lenBadge(ds.length, 110, 165);
  };
  $$('input,textarea', d.el).forEach((i) => (i.oninput = prev)); prev();
  const save = guard(async (body) => { const r = await api('/pages' + p.key, { method: 'PUT', body }); if (Object.keys(r).length) value[p.key] = r; else delete value[p.key]; redraw(); d.close(); afterSave('Page saved'); });
  $('#psave', d.el).onclick = () => save({ title: $('#et', d.el).value, description: $('#ed', d.el).value, h1: $('#eh', d.el).value, keywords: $('#ek', d.el).value.split(',').map((x) => x.trim()).filter(Boolean), noindex: $('#en', d.el).checked, extra: $('#ex', d.el).value });
  $('#preset', d.el).onclick = () => confirm('Remove all your changes on this page?') && save({});
}

// prices
const NICE = { bsn12: 'BSN nurse (12h)', icu12: 'ICU nurse (12h)', babynurse12: 'Baby nurse (12h)', hospitalAttendant12: 'Hospital attendant (12h)', nurse12: 'Diploma nurse (12h)', nurse24: 'Diploma nurse (24h)' };
const LABEL = (k) => NICE[k] || k.replace(/([a-z])(\d)/g, '$1 $2').replace(/-/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (m) => m.toUpperCase()).replace(/ (\d+)$/, ' ($1h)');
PAGES.prices = async (c) => {
  const { defaults: D, value: V } = await api('/pricing');
  const v = (grp, k, f, sub) => { const x = sub ? V[grp]?.[k]?.[sub]?.[f] : V[grp]?.[k]?.[f]; return x ?? ''; };
  const row = (grp, k, r, sub = '') => `<tr><td class="k">${esc(LABEL(k))}${sub ? ` <span class="badge">${sub}</span>` : ''}<div class="def">${esc(r.unit)}</div></td><td><input type="number" min="0" step="500" data-g="${grp}" data-k="${esc(k)}" data-s="${sub}" data-f="low" value="${esc(v(grp, k, 'low', sub))}" placeholder="${r.low}"></td><td><input type="number" min="0" step="500" data-g="${grp}" data-k="${esc(k)}" data-s="${sub}" data-f="high" value="${esc(v(grp, k, 'high', sub))}" placeholder="${r.high}"></td></tr>`;
  const tbl = (title, rows) => `<div class="card"><h2>${title}</h2><p class="sub">Grey numbers are the current defaults. Type a number to change it; leave empty to keep the default. PKR.</p><div class="tablewrap"><table class="ptable"><thead><tr><th>Item</th><th>From (PKR)</th><th>To (PKR)</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  c.innerHTML = `<div class="head"><div><h1>Prices</h1><p>Estimate ranges shown on service pages, packages, equipment and the cost calculator.</p></div><button class="btn primary" id="prsave">Save prices</button></div>
  <div class="cards">
  ${tbl('Care staff (monthly)', Object.entries(D.care).map(([k, r]) => row('care', k, r)).join(''))}
  ${tbl('Visits and sessions', Object.entries(D.visit).map(([k, r]) => row('visit', k, r)).join(''))}
  ${tbl('Medical equipment', Object.entries(D.equipment).map(([k, r]) => (r.rent ? row('equipment', k, r.rent, 'rent') : '') + (r.buy ? row('equipment', k, r.buy, 'buy') : '')).join(''))}
  <div class="card"><h2>Overseas parents care plans</h2><p class="sub">Monthly price and what each plan includes (one item per line).</p><div class="grid3">${D.plans.map((p, i) => `<div><h3>${esc(p.name)}</h3><br><label class="f">From (PKR)<input type="number" data-plan="${i}" data-f="low" value="${esc(V.plans?.[i]?.price?.low ?? '')}" placeholder="${p.price.low}"></label><label class="f">To (PKR)<input type="number" data-plan="${i}" data-f="high" value="${esc(V.plans?.[i]?.price?.high ?? '')}" placeholder="${p.price.high}"></label><label class="f">Features<textarea rows="6" data-plan="${i}" data-f="features">${esc((V.plans?.[i]?.features?.length ? V.plans[i].features : p.features).join('\n'))}</textarea></label></div>`).join('')}</div></div>
  <div class="card"><h2>Cost calculator</h2><p class="sub">Starting monthly price for a 12-hour shift. The calculator adjusts it by shift and city.</p><div class="grid3">${Object.entries(D.calc).map(([k, r]) => `<label class="f">${esc(r.label)}<input type="number" step="1000" data-calc="${esc(k)}" value="${esc(V.calc?.[k] ?? '')}" placeholder="${r.base}"></label>`).join('')}</div></div>
  </div>`;
  $('#prsave').onclick = guard(async () => {
    const out = { care: {}, visit: {}, equipment: {}, plans: [], calc: {} };
    $$('input[data-g]', c).forEach((i) => { if (i.value === '') return; const { g, k, s, f } = i.dataset; if (s) { ((out[g][k] ||= {})[s] ||= {})[f] = +i.value; } else (out[g][k] ||= {})[f] = +i.value; });
    D.plans.forEach((p, i) => { const lo = $(`[data-plan="${i}"][data-f="low"]`, c).value, hi = $(`[data-plan="${i}"][data-f="high"]`, c).value; const feats = $(`[data-plan="${i}"][data-f="features"]`, c).value.split('\n').map((x) => x.trim()).filter(Boolean); out.plans[i] = { price: { ...(lo !== '' ? { low: +lo } : {}), ...(hi !== '' ? { high: +hi } : {}) }, features: feats.join('|') === p.features.join('|') ? [] : feats }; });
    $$('input[data-calc]', c).forEach((i) => { if (i.value !== '') out.calc[i.dataset.calc] = +i.value; });
    for (const g of ['care', 'visit']) for (const [k, r] of Object.entries(out[g])) { const def = D[g][k]; if ((r.low ?? def.low) > (r.high ?? def.high)) throw new Error(LABEL(k) + ': "From" is higher than "To".'); }
    await api('/pricing', { method: 'PUT', body: out }); afterSave('Prices saved');
  });
};

// jobs
PAGES.jobs = async (c) => {
  let { value: jobs } = await api('/jobs');
  c.innerHTML = `<div class="head"><div><h1>Job openings</h1><p>Openings appear on the Healthcare Jobs and For Nurses pages with an Apply button, and are marked up for Google Jobs.</p></div><button class="btn primary" id="jadd">Add opening</button></div><div id="jlist"></div>`;
  const draw = () => {
    $('#jlist').innerHTML = jobs.length ? `<div class="tablewrap"><table><thead><tr><th>Title</th><th>City</th><th>Type</th><th>Salary</th><th>Posted</th><th>Status</th></tr></thead><tbody>${jobs.map((j, i) => `<tr class="click" data-i="${i}"><td><b>${esc(j.title)}</b></td><td>${esc(j.city)}</td><td>${esc(j.type)}</td><td>${esc(j.salary)}</td><td>${esc(j.posted)}</td><td><span class="badge ${j.active ? 'ok' : 'lost'}">${j.active ? 'Live' : 'Paused'}</span></td></tr>`).join('')}</tbody></table></div>` : '<div class="card"><p class="empty">No openings yet. Click "Add opening" to post your first job.</p></div>';
    $$('#jlist tr.click').forEach((tr) => (tr.onclick = () => editJob(+tr.dataset.i)));
  };
  const saveAll = async () => { jobs = await api('/jobs', { method: 'PUT', body: jobs }); draw(); afterSave('Job openings saved'); };
  const editJob = (i) => {
    const j = i >= 0 ? jobs[i] : { title: '', city: 'Islamabad', type: 'Full time', salary: '', description: '', active: true, validThrough: '' };
    const d = drawer(`<div class="dh"><h2>${i >= 0 ? 'Edit opening' : 'New opening'}</h2><button class="btn sm" data-close>Close</button></div>
    <label class="f">Job title<input id="jt" value="${esc(j.title)}" placeholder="Female staff nurse for home care"></label>
    <div class="grid2"><label class="f">City<input id="jc" value="${esc(j.city)}"></label><label class="f">Type<select id="jy">${['Full time', 'Part time', 'Contract', 'Temporary'].map((t) => `<option ${t === j.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <div class="grid2"><label class="f">Salary <small>(optional)</small><input id="js" value="${esc(j.salary)}" placeholder="PKR 45,000 to 60,000 per month"></label><label class="f">Closing date <small>(optional)</small><input id="jv" type="date" value="${esc(j.validThrough)}"></label></div>
    <label class="f">Description<textarea id="jd" rows="7" placeholder="Duties, shift, qualification (BSN or diploma), PNMC registration...">${esc(j.description)}</textarea></label>
    <label class="check"><input type="checkbox" id="ja" ${j.active ? 'checked' : ''}> Show on the website</label>
    <div class="actions"><button class="btn primary" id="jsave">Save opening</button>${i >= 0 ? '<button class="btn danger" id="jdel">Delete</button>' : ''}</div>`);
    $('#jsave', d.el).onclick = guard(async () => {
      const n = { ...j, title: $('#jt', d.el).value, city: $('#jc', d.el).value, type: $('#jy', d.el).value, salary: $('#js', d.el).value, validThrough: $('#jv', d.el).value, description: $('#jd', d.el).value, active: $('#ja', d.el).checked };
      if (!n.title.trim()) throw new Error('Add a job title.');
      if (i >= 0) jobs[i] = n; else jobs.unshift(n);
      await saveAll(); d.close();
    });
    if (i >= 0) $('#jdel', d.el).onclick = guard(async () => { if (!confirm('Delete this opening?')) return; jobs.splice(i, 1); await saveAll(); d.close(); });
  };
  $('#jadd').onclick = () => editJob(-1);
  draw();
};

// settings
PAGES.settings = async (c) => {
  const { defaults: D, value } = await api('/settings');
  const V = value || D; const a = V.address || {};
  c.innerHTML = `<div class="head"><div><h1>Site settings</h1><p>Contact details appear in the header, footer, contact page, Google business markup and the forms.</p></div><button class="btn primary" id="ssave">Save settings</button></div>
  <div class="cards c11">
  <div class="card"><h2>Contact details</h2><p class="sub">Forms send leads to this panel. When WhatsApp is set, visitors also get a WhatsApp button.</p>
    <label class="f">Phone <small>(international format, e.g. +92 300 1234567)</small><input id="s_phone" value="${esc(V.phone)}"></label>
    <label class="f">WhatsApp number <small>(digits only, e.g. 923001234567)</small><input id="s_whatsapp" value="${esc(V.whatsapp)}" inputmode="numeric"></label>
    <label class="f">Email<input id="s_email" type="email" value="${esc(V.email)}"></label>
    <label class="f">Opening hours <small>(one per line, e.g. Mo-Sa 09:00-18:00)</small><textarea id="s_hours" rows="3">${esc((V.openingHours || []).join('\n'))}</textarea></label>
    <label class="f">Founded <small>(year, e.g. 2025)</small><input id="s_found" value="${esc(V.foundingDate)}"></label></div>
  <div class="card"><h2>Office address</h2><p class="sub">Only fill this if you have a public office. It improves local search on Google Maps.</p>
    <label class="f">Street<input id="s_street" value="${esc(a.street)}"></label>
    <div class="grid2"><label class="f">City<input id="s_city" value="${esc(a.locality)}" placeholder="Islamabad"></label><label class="f">Province<input id="s_region" value="${esc(a.region)}" placeholder="Islamabad Capital Territory"></label></div>
    <div class="grid3"><label class="f">Postal code<input id="s_zip" value="${esc(a.postalCode)}"></label><label class="f">Latitude<input id="s_lat" value="${esc(V.geo?.lat ?? '')}" placeholder="33.6844"></label><label class="f">Longitude<input id="s_lng" value="${esc(V.geo?.lng ?? '')}" placeholder="73.0479"></label></div></div>
  <div class="card"><h2>Social profiles</h2><p class="sub">Facebook, Instagram, LinkedIn, YouTube, Google Business Profile links. One per line.</p><textarea id="s_same" rows="6">${esc((V.sameAs || []).join('\n'))}</textarea></div>
  <div class="card"><h2>Search engine verification</h2><p class="sub">Paste only the code value from the meta tag.</p>
    <label class="f">Google Search Console<input id="s_g" value="${esc(V.verification?.google)}"></label>
    <label class="f">Bing Webmaster<input id="s_b" value="${esc(V.verification?.bing)}"></label>
    <label class="f">Yandex<input id="s_y" value="${esc(V.verification?.yandex)}"></label></div>
  <div class="card"><h2>Announcement bar</h2><p class="sub">A short message shown at the top of every page, for example a holiday notice or an offer.</p>
    <label class="check"><input type="checkbox" id="s_nen" ${V.notice?.enabled ? 'checked' : ''}> Show the announcement bar</label>
    <label class="f">Message<input id="s_ntext" maxlength="200" value="${esc(V.notice?.text)}" placeholder="Now booking home nurses across Islamabad and Rawalpindi"></label>
    <label class="f">Link <small>(optional, e.g. /care-packages/)</small><input id="s_nlink" value="${esc(V.notice?.link)}"></label></div>
  </div>`;
  const g = (id) => $('#' + id, c).value.trim();
  $('#ssave').onclick = guard(async () => {
    const lines = (id) => g(id).split('\n').map((x) => x.trim()).filter(Boolean);
    const body = { phone: g('s_phone'), whatsapp: g('s_whatsapp'), email: g('s_email'), openingHours: lines('s_hours'), foundingDate: g('s_found'), address: { street: g('s_street'), locality: g('s_city'), region: g('s_region'), postalCode: g('s_zip') }, geo: g('s_lat') && g('s_lng') ? { lat: g('s_lat'), lng: g('s_lng') } : null, sameAs: lines('s_same'), verification: { google: g('s_g'), bing: g('s_b'), yandex: g('s_y') }, notice: { enabled: $('#s_nen', c).checked, text: g('s_ntext'), link: g('s_nlink') } };
    if (body.email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(body.email)) throw new Error('The email address looks wrong.');
    const bad = body.sameAs.find((u) => !/^https?:\/\//.test(u)); if (bad) throw new Error('Social links must start with https:// (' + bad + ')');
    await api('/settings', { method: 'PUT', body }); afterSave('Settings saved');
  });
};

// founder
PAGES.founder = async (c) => {
  const { defaults: D, value } = await api('/ceo');
  const V = { ...D, ...(value || {}) };
  const fld = (k, label, ta) => `<label class="f">${label}${ta ? `<textarea id="c_${k}" rows="5">${esc(V[k])}</textarea>` : `<input id="c_${k}" value="${esc(V[k])}">`}</label>`;
  c.innerHTML = `<div class="head"><div><h1>Founder profile</h1><p>The page at <a href="/about/ceo/" target="_blank" rel="noopener">/about/ceo/</a> and the leadership box on the About page.</p></div><button class="btn primary" id="csave">Save profile</button></div>
  <div class="cards c2"><div class="card">${fld('name', 'Full name')}<div class="grid2">${fld('short', 'Short name')}${fld('role', 'Role')}</div>${fld('location', 'Location')}${fld('answer', 'Short answer (who is he)', true)}${fld('intro', 'Introduction', true)}<div class="grid3">${fld('linkedin', 'LinkedIn URL')}${fld('instagram', 'Instagram URL')}${fld('website', 'Website URL')}</div></div>
  <div class="card"><h2>Photo</h2><p class="sub">A square photo works best (at least 600 x 600).</p><div id="cph"></div><input type="hidden" id="c_photo" value="${esc(V.photo && V.photo.startsWith('/media/') ? V.photo : '')}"><div class="actions"><button class="btn" id="cpick">Choose from media</button><button class="btn danger" id="cnone">Remove photo</button></div></div></div>`;
  const showPh = () => { const v = $('#c_photo').value; $('#cph').innerHTML = v ? `<img class="photo-pre" src="${esc(v)}" alt="Founder photo">` : '<div class="photo-pre"></div><p class="sub">No photo. Initials are shown instead.</p>'; };
  showPh();
  $('#cpick').onclick = () => pickMedia((url) => { $('#c_photo').value = url; showPh(); });
  $('#cnone').onclick = () => { $('#c_photo').value = ''; showPh(); };
  $('#csave').onclick = guard(async () => {
    const body = {}; for (const k of ['name', 'short', 'role', 'location', 'answer', 'intro', 'linkedin', 'instagram', 'website', 'photo']) body[k] = $('#c_' + k).value.trim();
    await api('/ceo', { method: 'PUT', body }); afterSave('Profile saved');
  });
};

// media
const kb = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB');
async function uploadFiles(files) {
  for (const f of files) {
    if (f.size > 8 * 1048576) { toast(f.name + ' is larger than 8 MB', true); continue; }
    await api('/media', { method: 'POST', raw: true, body: f, headers: { 'Content-Type': 'application/octet-stream', 'X-Filename': encodeURIComponent(f.name) } });
  }
}
PAGES.media = async (c) => {
  const { media } = await api('/media');
  c.innerHTML = `<div class="head"><div><h1>Media library</h1><p>Upload photos (WEBP, PNG, JPG) or PDF files up to 8 MB. Use them for the founder photo or link to them from page sections.</p></div></div>
  <label class="drop" id="drop"><input type="file" id="mf" multiple accept=".webp,.png,.jpg,.jpeg,.pdf" hidden><b>Click to upload</b> or drag files here</label>
  <div class="media">${media.map((m) => `<div class="mitem"><div class="th">${m.name.endsWith('.pdf') ? '<b>PDF</b>' : `<img src="${esc(m.url)}" alt="" loading="lazy">`}</div><div class="mi"><span class="nm" title="${esc(m.name)}">${esc(m.name)}</span><small>${kb(m.size)}</small><div class="actions"><button class="btn sm" data-copy="${esc(m.url)}">Copy link</button><button class="btn sm danger" data-del="${esc(m.name)}">Delete</button></div></div></div>`).join('') || '<p class="empty">No files yet.</p>'}</div>`;
  const up = guard(async (files) => { await uploadFiles(files); toast('Uploaded'); PAGES.media(c); });
  $('#mf').onchange = (e) => up([...e.target.files]);
  const dp = $('#drop');
  dp.ondragover = (e) => { e.preventDefault(); dp.classList.add('over'); }; dp.ondragleave = () => dp.classList.remove('over');
  dp.ondrop = (e) => { e.preventDefault(); dp.classList.remove('over'); up([...e.dataTransfer.files]); };
  c.onclick = guard(async (e) => {
    const cp = e.target.closest('[data-copy]'); if (cp) { await navigator.clipboard.writeText(location.origin + cp.dataset.copy); toast('Link copied'); }
    const dl = e.target.closest('[data-del]'); if (dl && confirm('Delete ' + dl.dataset.del + '? Pages that use it will show a broken image.')) { await api('/media/' + dl.dataset.del, { method: 'DELETE' }); PAGES.media(c); }
  });
};
async function pickMedia(cb) {
  const { media } = await api('/media'); const imgs = media.filter((m) => !m.name.endsWith('.pdf'));
  const d = drawer(`<div class="dh"><h2>Choose a photo</h2><button class="btn sm" data-close>Close</button></div><label class="drop" id="pdrop"><input type="file" id="pf" accept=".webp,.png,.jpg,.jpeg" hidden><b>Upload a new photo</b></label><div class="media">${imgs.map((m) => `<div class="mitem pick" data-url="${esc(m.url)}"><div class="th"><img src="${esc(m.url)}" alt=""></div><div class="mi"><span class="nm">${esc(m.name)}</span></div></div>`).join('') || '<p class="empty">No photos yet. Upload one above.</p>'}</div>`);
  $('#pf', d.el).onchange = guard(async (e) => { await uploadFiles([...e.target.files]); d.close(); pickMedia(cb); });
  $$('.pick', d.el).forEach((m) => (m.onclick = () => { cb(m.dataset.url); d.close(); }));
}

// publish
PAGES.publish = async (c) => {
  c.innerHTML = `<div class="head"><div><h1>Publish</h1><p>Your saved changes go live when you publish. The website is rebuilt in about 1 to 3 minutes, with all SEO data and the sitemap updated.</p></div><button class="btn primary" id="pnow">${ic('rocket')} Publish changes now</button></div>
  <div class="cards c2"><div class="card"><h2>Last publish log</h2><pre class="log" id="publog">Loading...</pre></div><div class="card"><h2>Status</h2><div id="pinfo"></div></div></div>`;
  $('#pnow').onclick = guard(publishNow);
  renderPublishInfo(await api('/publish'));
};
function renderPublishInfo(p) {
  const s = (t) => (t ? dt(t * 1000) : '-');
  $('#publog').textContent = p.log || 'No publish yet.';
  $('#pinfo').innerHTML = `<dl class="kv"><dt>State</dt><dd>${p.queued ? 'Waiting to start' : p.state === 'running' ? 'Publishing now' : p.state === 'done' ? 'Done' : p.state === 'failed' ? 'Failed (see log)' : 'Never published'}</dd><dt>Started</dt><dd>${s(p.started)}</dd><dt>Finished</dt><dd>${s(p.finished)}</dd><dt>Unpublished changes</dt><dd>${p.dirty ? 'Yes, saved ' + ago(p.dirtyAt) : 'No'}</dd></dl>`;
}

// team & account
PAGES.team = async (c) => {
  const { users, me, role } = await api('/users');
  c.innerHTML = `<div class="head"><div><h1>Team & account</h1><p>Change your password and give your staff their own login.</p></div></div>
  <div class="cards c11"><form class="card" id="pwf"><h2>Change your password</h2><p class="sub">Signed in as <b>${esc(me)}</b> (${esc(role)}).</p><label class="f">Current password<input type="password" name="current" required autocomplete="current-password"></label><label class="f">New password <small>(10+ characters)</small><input type="password" name="password" required minlength="10" autocomplete="new-password"></label><button class="btn primary">Update password</button></form>
  <form class="card" id="emf"><h2>Password reset email</h2><p class="sub">If you forget your password, a reset link is sent here.</p><label class="f">Your email<input type="email" name="email" value="${esc((users.find((u) => u.username === me) || {}).email || '')}" autocomplete="email"></label><button class="btn">Save email</button></form>
  <div class="card"><h2>Team members</h2><p class="sub">Editors can do everything except manage the team.</p><div class="tablewrap"><table><thead><tr><th>Username</th><th>Role</th><th>Added</th><th>Private nurse details</th><th></th></tr></thead><tbody>${users.map((u) => `<tr><td><b>${esc(u.username)}</b></td><td>${esc(u.role)}</td><td>${u.created ? new Date(u.created).toLocaleDateString('en-GB') : ''}</td><td>${u.role === 'owner' ? 'Always' : role === 'owner' ? `<label class="tick"><input type="checkbox" data-priv="${esc(u.username)}"${u.privateAccess ? ' checked' : ''}> Can see</label>` : (u.privateAccess ? 'Yes' : 'No')}</td><td>${role === 'owner' && u.username !== me ? `<button class="btn sm danger" data-rm="${esc(u.username)}">Remove</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
  ${role === 'owner' ? `<br><form id="uf"><h3>Add a team member</h3><br><div class="grid2"><label class="f">Username<input name="username" required minlength="3" autocomplete="off"></label><label class="f">Role<select name="role"><option value="editor">Editor</option><option value="owner">Owner</option></select></label></div><label class="f">Email <small>(optional, for password reset)</small><input name="email" type="email" autocomplete="off"></label><label class="f">Temporary password <small>(10+ characters, they must change it at first sign-in)</small><input name="password" type="password" required minlength="10" autocomplete="new-password"></label><button class="btn">Add member</button></form>` : ''}</div></div>
  ${role === 'owner' ? `<br><form class="card" id="mlf"><h2>Email sending</h2><p class="sub">Needed for password reset emails. Use the SMTP details of a mailbox, for example a Hostinger email account (server smtp.hostinger.com, port 465) or Gmail with an app password (smtp.gmail.com, port 465).</p><div class="grid2"><label class="f">SMTP server<input name="host" placeholder="smtp.hostinger.com"></label><label class="f">Port<input name="port" type="number" placeholder="465"></label><label class="f">Mailbox login<input name="user" autocomplete="off"></label><label class="f">Mailbox password <small id="mlpass"></small><input name="pass" type="password" autocomplete="new-password"></label></div><label class="f">Send from <small>(optional, defaults to the mailbox login)</small><input name="from" type="email"></label><button class="btn primary">Save</button> <button class="btn" type="button" id="mltest">Send a test email to me</button></form>` : ''}
  <br><div class="card"><h2>Activity log</h2><p class="sub">Last changes made in this panel</p><ul class="feed" id="feed"></ul></div>`;
  $('#pwf').onsubmit = guard(async (e) => { e.preventDefault(); await api('/password', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); e.target.reset(); toast('Password updated'); });
  $('#emf').onsubmit = guard(async (e) => { e.preventDefault(); await api('/account', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); toast('Email saved'); });
  if ($('#mlf')) {
    const f = $('#mlf'); const m = await api('/mail');
    for (const k of ['host', 'port', 'user', 'from']) f.elements[k].value = m[k] || '';
    $('#mlpass').textContent = m.hasPass ? '(saved; leave empty to keep it)' : '';
    f.onsubmit = guard(async (e) => { e.preventDefault(); const r = await api('/mail', { method: 'PUT', body: Object.fromEntries(new FormData(f)) }); f.elements.pass.value = ''; $('#mlpass').textContent = r.hasPass ? '(saved; leave empty to keep it)' : ''; toast('Email settings saved'); });
    $('#mltest').onclick = guard(async () => { await api('/mail/test', { method: 'POST', body: {} }); toast('Test email sent. Check your inbox.'); });
  }
  if ($('#uf')) $('#uf').onsubmit = guard(async (e) => { e.preventDefault(); await api('/users', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); toast('Member added'); PAGES.team(c); });
  $$('[data-priv]', c).forEach((x) => (x.onchange = guard(async () => { await api('/users', { method: 'PUT', body: { username: x.dataset.priv, privateAccess: x.checked } }); toast(x.checked ? 'Access to private nurse details given' : 'Access removed'); })));
  c.onclick = guard(async (e) => { const b = e.target.closest('[data-rm]'); if (b && confirm('Remove ' + b.dataset.rm + '?')) { await api('/users', { method: 'DELETE', body: { username: b.dataset.rm } }); PAGES.team(c); } });
  const { activity } = await api('/activity');
  $('#feed').innerHTML = activity.slice(0, 40).map((a) => `<li><span>${esc(a.action)} <small>by ${esc(a.user)}</small></span><span>${dt(a.at)}</span></li>`).join('') || '<li>No activity yet</li>';
};

// full "Register as a Nurse" submissions: profile, photos, and (with private access) documents and private details
async function showRegistration(l, d) {
  const box = $('#lreg', d.el); if (!box) return;
  let r; try { r = await api('/registrations/' + l.id); } catch (e) { box.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  const O = await nOpts(); const lab = (list, k) => (list.find((x) => x[0] === k) || [, k])[1];
  const P = r.profile, V = r.private, file = (t) => `/api/admin/registrations/${l.id}/file/${t}`;
  const kv = (rows) => `<dl class="kv">${rows.filter((x) => x[1]).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
  box.innerHTML = `<h3>Full registration</h3><div class="nphotos">${r.photos.map((t) => `<a class="nph" href="${file(t)}" target="_blank" rel="noopener"><img src="${file(t)}" alt=""></a>`).join('')}</div>
   ${kv([['Title', P.title], ['Gender', P.gender], ['City', P.city], ['Areas', (P.areas || []).join(', ')], ['Languages', (P.languages || []).join(', ')], ['Experience', P.experience != null ? P.experience + ' years' : ''], ['Education', (P.degrees || []).map((x) => [x.degree, x.institute, x.year].filter(Boolean).join(', ')).join(' | ')], ['PNMC', [P.pnmcNo, P.pnmcExpiry && 'valid until ' + P.pnmcExpiry].filter(Boolean).join(', ')], ['Life support', Object.entries(P.lifeSupport || {}).filter(([, v]) => v.has).map(([k, v]) => k.toUpperCase() + (v.valid ? ' (' + v.valid + ')' : '')).join(', ')], ['Certifications', (P.certs || []).map((c) => c.name).join(', ')], ['Training', (P.training || []).join(', ')], ['Specializations', (P.specs || []).map((k) => lab(O.SPECIALIZATIONS, k)).join(', ')], ['Clinical skills', (P.skills || []).map((k) => lab(O.SKILLS, k)).concat(P.otherSkills || []).join(', ')], ['Jobs', (P.jobs || []).map((j) => `${j.designation || ''} at ${j.org} (${j.from || '?'} to ${j.to || 'present'})`).join(' | ')], ['Availability', [P.avail?.immediate ? 'Immediate' : P.avail?.from ? 'From ' + P.avail.from : '', ...(P.avail?.employment || []), ...(P.avail?.shifts || []), ...(P.avail?.timings || [])].filter(Boolean).join(', ')], ['Preferred locations', (P.avail?.locations || []).join(', ')], ['Video', P.video], ['Introduction', P.intro]])}
   ${V ? `<h3>Private details <span class="badge warn">Admin only</span></h3>${kv([['CNIC', V.cnic], ['Date of birth', V.dob], ['WhatsApp', V.whatsapp], ['Home town', V.city], ['Address', V.address], ['Emergency contact', [V.emergency?.name, V.emergency?.relation, V.emergency?.phone].filter(Boolean).join(', ')], ['Expected salary', V.salary], ['References', (V.references || []).map((x) => [x.name, x.designation, x.org, x.phone].filter(Boolean).join(', ')).join(' | ')], ['Social media', Object.values(V.social || {}).filter(Boolean).join(' ')]])}
   <h3>Documents</h3>${r.docs.length ? `<ul class="feed">${r.docs.map((x) => `<li><span><b>${esc(x.type)}</b> ${esc(x.name || '')}</span><a class="btn sm" href="${file(x.token)}" target="_blank" rel="noopener">Open</a></li>`).join('')}</ul>` : '<p class="sub">No documents uploaded.</p>'}` : `<p class="sub">${r.docs.length} private document(s) and private details are hidden. The owner can give you access on the Team page.</p>`}
   <p class="actions"><a class="btn" href="/api/admin/registrations/${esc(l.id)}/preview" target="_blank" rel="noopener">Preview as a website profile</a>${V && !r.nurse ? ` <button type="button" class="btn" id="rlogin">Nurse login link</button>` : ''}${r.nurse ? ` <a class="btn" href="#/nurses/${esc(r.nurse)}">Open nurse profile ${esc(r.nurse)}</a>` : ''}</p>`;
  const rl = $('#rlogin', d.el); if (rl) rl.onclick = guard(() => loginLink('registrations', l.id));
  const b = $('#lnurse', d.el); if (b) b.textContent = r.nurse ? 'Open the nurse profile' : 'Create nurse profile with photos and documents';
}

// nurse login links: the nurse opens the link, sets a password, then logs in at /nurse-login/ with her mobile number
async function loginLink(kind, id) {
  const r = await api(`/${kind}/${encodeURIComponent(id)}/login-link`, { method: 'POST' });
  const url = location.origin + r.path;
  const msg = `Assalam o Alaikum. This is your HireNurse.pk nurse login link. Open it, set a password and complete your profile: ${url} (the link works for ${r.days} days). Next time, log in at ${location.origin}/nurse-login/ with your mobile number and password.`;
  const d = drawer(`<div class="dh"><div><h2>Nurse login link</h2></div><button class="btn sm" data-close>Close</button></div><p class="sub">Send this link to the nurse on WhatsApp (${esc(r.phone)}). It works once, for ${r.days} days. After she sets a password, she logs in with her mobile number.</p>
   <label class="f">Link<input id="llurl" readonly value="${esc(url)}"></label>
   <p class="actions"><button class="btn primary" id="llcopy">Copy link</button> <a class="btn" target="_blank" rel="noopener" href="https://wa.me/${esc(r.phone)}?text=${encodeURIComponent(msg)}">Send on WhatsApp</a></p>`);
  $('#llcopy', d.el).onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { $('#llurl', d.el).select(); } };
}

// ---------- nurses ----------
let NOPT = null;
const nOpts = async () => (NOPT ||= await api('/nurses/options'));
const EXP = { expired: ['bad', 'PNMC expired'], soon: ['warn', 'Expires within 30 days'], later: ['warn', 'Expires within 60 days'], ok: ['ok', 'PNMC valid'], nodate: ['', 'No expiry date'], none: ['', 'No PNMC'] };
const getP = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setP = (o, p, v) => { const k = p.split('.'); let x = o; for (const s of k.slice(0, -1)) x = x[s] ||= {}; x[k.at(-1)] = v; };
PAGES.nurses = async (c) => { const id = location.hash.split('/')[2]; return id ? nurseEditor(c, decodeURIComponent(id)) : nurseList(c); };

async function nurseList(c) {
  const { nurses, alerts, pending = [], changes = [], help = [], publicIds = [] } = await api('/nurses');
  c.innerHTML = `<div class="head"><div><h1>Nurses</h1><p>Detailed nurse profiles. Public details go on the website after you publish; CNIC, phone, WhatsApp, address, social media, bank details and documents stay in this panel only.</p></div><button class="btn primary" id="nadd">Add nurse</button></div>
  <div id="nsite"></div>
  ${alerts.length ? `<div class="card nalert"><h2>PNMC registration alerts</h2><ul class="feed">${alerts.map((a) => `<li><span><a href="#/nurses/${esc(a.id)}"><b>${esc(a.name)}</b></a> <small>${esc(a.id)}</small></span><span class="badge ${EXP[a.state][0]}">${a.state === 'expired' ? 'Expired' : 'Expires'} ${esc(a.expiry)}</span></li>`).join('')}</ul></div><br>` : ''}
  ${changes.length ? `<div class="card npend"><h2>Profile updates from nurses (${changes.length})</h2><p class="sub">Nurses changed what families see on their profile. Open the profile to compare and approve. Private details they add are saved straight away.</p><ul class="feed">${changes.map((x) => `<li><span><a href="#/nurses/${esc(x.id)}"><b>${esc(x.name)}</b></a> <small>${esc(x.id)} · ${x.fields} change${x.fields === 1 ? '' : 's'} · ${dt(x.at)}</small></span><a class="btn sm primary" href="#/nurses/${esc(x.id)}">Review</a></li>`).join('')}</ul></div><br>` : ''}
  ${help.length ? `<div class="card nalert"><h2>Nurses asking for a login link (${help.length})</h2><p class="sub">They forgot the password or never set one. Create a new link and send it on WhatsApp.</p><ul class="feed">${help.map((x) => `<li><span><b>${esc(x.name)}</b> <small>${x.nurse ? esc(x.nurse) + ' · ' : ''}${dt(x.at)}</small></span><span class="actions"><button class="btn sm primary" data-ll="${esc(x.nurse || x.reg)}" data-llk="${x.nurse ? 'nurses' : 'registrations'}">Create link</button> <button class="btn sm" data-lldone="${esc(x.nurse || x.reg)}" data-llk="${x.nurse ? 'nurse' : 'reg'}">Done</button></span></li>`).join('')}</ul></div><br>` : ''}
  ${pending.length ? `<div class="card npend"><h2>New registrations from the website (${pending.length})</h2><p class="sub">Nurses who registered on the website. Full registrations come with photos and documents and can be previewed. Short-form registrations only have a name, phone and city: call them, or send them the link hirenurse.pk/for-nurses/ to complete their profile. Click Open to call, add notes, set the status or delete a registration. After you have spoken to the nurse and checked her CNIC and qualification, press <b>Approve and list</b>: her profile goes on the website within a few minutes. "Create draft" makes a profile you can edit first.</p><ul class="feed">${pending.map((r) => `<li><span><b>${esc(r.name)}</b> ${r.status && r.status !== 'new' ? `<span class="badge ${esc(r.status)}">${esc(r.status)}</span> ` : ''}<small>${[r.title, r.city].filter(Boolean).map(esc).join(', ')} · ${r.short ? '<span class="badge warn">Short form: no photos or documents yet</span>' : `${r.photos} photos, ${r.docs} document${r.docs === 1 ? '' : 's'}`} · ${new Date(r.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></span><span class="actions">${r.short ? '' : `<a class="btn sm" href="/api/admin/registrations/${esc(r.id)}/preview" target="_blank" rel="noopener">Preview</a>`}<button class="btn sm" data-open="${esc(r.id)}">Open</button>${r.short ? '' : `<button class="btn sm primary" data-ls="${esc(r.id)}">Approve and list</button>`}<button class="btn sm" data-mk="${esc(r.id)}">Create draft</button></span></li>`).join('')}</ul></div>` : ''}
  <div class="kpis"><div class="kpi"><div class="label">All nurses</div><div class="val">${nurses.length}</div></div><div class="kpi"><div class="label">Live on website</div><div class="val">${nurses.filter((n) => n.live).length}</div><div class="note">after the next publish</div></div><div class="kpi"><div class="label">Available now</div><div class="val">${nurses.filter((n) => n.immediate).length}</div></div><div class="kpi"><div class="label">PNMC alerts</div><div class="val">${alerts.length}</div></div></div>
  <div class="filters"><input class="grow" id="nq" placeholder="Search name, ID, city..."><select id="ns"><option value="">All</option><option value="live">Live</option><option value="draft">Draft</option></select></div>
  <div class="tablewrap"><table><thead><tr><th></th><th>Nurse</th><th>City</th><th>Status</th><th>PNMC</th><th>Checks</th><th>Profile</th></tr></thead><tbody id="nrows"></tbody></table></div>`;
  const draw = () => {
    const q = $('#nq').value.toLowerCase(), s = $('#ns').value;
    const rows = nurses.filter((n) => (!q || [n.name, n.id, n.city, n.title].join(' ').toLowerCase().includes(q)) && (!s || (s === 'live' ? n.live : !n.live)));
    $('#nrows').innerHTML = rows.length ? rows.map((n) => `<tr class="click" data-id="${esc(n.id)}"><td>${n.photo ? `<img class="nthumb" src="${esc(n.photo)}" alt="">` : '<span class="nthumb"></span>'}</td><td><b>${esc(n.name)}</b><br><small>${esc(n.id)} · ${esc(n.title || 'No title')}</small></td><td>${esc(n.city || '-')}</td><td><span class="badge ${n.live ? 'ok' : n.published ? 'warn' : ''}">${n.live ? 'Live' : n.published ? 'Incomplete' : 'Draft'}</span>${n.live ? '' : ` <button type="button" class="btn sm primary" data-lst="${esc(n.id)}">List</button>`}</td><td><span class="badge ${EXP[n.expiryState][0]}">${n.expiry ? esc(n.expiry) : EXP[n.expiryState][1]}</span></td><td>${n.checks} of 7</td><td><div class="progress"><i class="w${Math.round(n.complete / 10) * 10}"></i></div><small>${n.complete}%</small></td></tr>`).join('') : `<tr><td colspan="7" class="empty">${nurses.length ? 'No nurse matches.' : 'No nurses yet. Press "Add nurse" or open a nurse registration in the Leads inbox and press "Create nurse profile".'}</td></tr>`;
    $$('#nrows tr.click').forEach((tr) => (tr.onclick = (e) => { if (!e.target.closest('button')) location.hash = '#/nurses/' + tr.dataset.id; }));
    $$('#nrows [data-lst]').forEach((b) => (b.onclick = guard(async () => { b.disabled = true; try { await api('/nurses/' + b.dataset.lst + '/list', { method: 'POST' }); toast('Listed. The website updates in a few minutes.'); refreshPub(); nurseList(c); } catch (x) { toast(x.message); location.hash = '#/nurses/' + b.dataset.lst; } })));
  };
  $('#nq').oninput = draw; $('#ns').onchange = draw; draw();

  // compare what the admin marked to show with what the live website shows now
  (async function siteCheck() {
    const box = $('#nsite'); if (!box) return;
    let html = '', p = {};
    try { html = await (await fetch('/nurses/?v=' + Date.now(), { cache: 'no-store' })).text(); p = await api('/publish'); } catch { return; }
    const onSite = new Set([...html.matchAll(/data-np-card="(HN-N-\d{4,6})"/g)].map((x) => x[1]));
    const want = nurses.filter((n) => publicIds.includes(n.id)), missing = want.filter((n) => !onSite.has(n.id));
    const extra = [...onSite].filter((id) => !publicIds.includes(id));
    const run = p.queued || p.state === 'running';
    const ok = !missing.length && !extra.length;
    box.innerHTML = `<div class="card ${ok ? 'npend' : 'nalert'}"><h2>On the website</h2>
     <p><b>${want.length}</b> nurse${want.length === 1 ? '' : 's'} marked to show in this panel · <b>${onSite.size}</b> showing on <a href="/nurses/" target="_blank" rel="noopener">hirenurse.pk/nurses/</a> now.</p>
     ${missing.length ? `<p class="sub">Not on the website yet: ${missing.map((n) => `<a href="#/nurses/${esc(n.id)}">${esc(n.name)}</a>`).join(', ')}.</p>` : ''}
     ${nurses.filter((n) => n.published && !n.live).map((n) => `<p class="sub"><span class="badge warn">Ticked but cannot show</span> <a href="#/nurses/${esc(n.id)}"><b>${esc(n.name)}</b></a> ${esc(n.id)}: ${esc((n.problems || []).join(' '))}</p>`).join('')}
     ${extra.length ? `<p class="sub">Still on the website but no longer marked to show: ${extra.map(esc).join(', ')}.</p>` : ''}
     ${run ? '<p><span class="badge warn">The website is updating now. This takes 1 to 3 minutes.</span></p>'
       : p.state === 'failed' ? `<p><span class="badge bad">The last website update failed.</span> Send this message to your developer:</p><pre class="log">${esc((p.log || '').split('\n').filter(Boolean).slice(-15).join('\n'))}</pre><p class="actions"><button class="btn primary" id="nsitego">Try again</button></p>`
       : ok ? '' : '<p class="actions"><button class="btn primary" id="nsitego">Update the website now</button></p>'}
     ${want.length === 0 && nurses.length ? '<p class="sub">To show a nurse, open her profile, tick "Show on website" and press Save, or press List next to her name below.</p>' : ''}</div><br>`;
    if ($('#nsitego')) $('#nsitego').onclick = guard(async () => { await api('/publish', { method: 'POST' }); toast('Updating the website. This takes 1 to 3 minutes.'); refreshPub(); siteCheck(); });
    if (run && route() === 'nurses') { clearTimeout(siteCheck.t); siteCheck.t = setTimeout(siteCheck, 8000); }
  })();
  setRegCount(pending.filter((r) => r.status === 'new').length);
  $$('[data-open]').forEach((b) => (b.onclick = guard(async () => { const { lead } = await api('/leads/' + b.dataset.open); openLead(lead, [lead], () => nurseList(c)); })));
  $$('[data-ll]').forEach((b) => (b.onclick = guard(() => loginLink(b.dataset.llk, b.dataset.ll))));
  $$('[data-lldone]').forEach((b) => (b.onclick = guard(async () => { await api('/nurses/login-help', { method: 'POST', body: { [b.dataset.llk]: b.dataset.lldone } }); nurseList(c); })));

  $$('[data-ls]').forEach((b) => (b.onclick = guard(async () => {
    if (!confirm('Put this nurse on the website now?\n\nOnly do this after you have spoken to her and checked her CNIC and qualification. You can take her off any time.')) return;
    b.disabled = true;
    const r = await api('/nurses', { method: 'POST', body: { fromLead: b.dataset.ls } });
    try { await api('/nurses/' + r.id + '/list', { method: 'POST' }); toast('Listed. The website updates in a few minutes.'); refreshPub(); nurseList(c); }
    catch (e) { toast(e.message); location.hash = '#/nurses/' + r.id; }
  })));
  $$('[data-mk]').forEach((b) => (b.onclick = guard(async () => { b.disabled = true; const r = await api('/nurses', { method: 'POST', body: { fromLead: b.dataset.mk } }); toast('Draft profile created with photos and documents'); location.hash = '#/nurses/' + r.id; })));
  $('#nadd').onclick = guard(async () => { const name = prompt('Full name of the nurse'); if (!name) return; const r = await api('/nurses', { method: 'POST', body: { name } }); location.hash = '#/nurses/' + r.id; });
}

async function nurseEditor(c, id) {
  const O = await nOpts();
  let D = await api('/nurses/' + encodeURIComponent(id));
  const N = D.nurse; let P = null;
  const tabs = [['profile', 'Personal'], ['qual', 'Qualifications'], ['skills', 'Specializations & skills'], ['jobs', 'Employment'], ['checks', 'Verification'], ['avail', 'Availability & charges'], ['reviews', 'Reviews'], ...(D.canPrivate ? [['private', 'Private (admin only)'], ['docs', 'Documents (admin only)']] : []), ['shifts', 'Shifts & attendance']];
  const inp = (k, label, type = 'text', extra = '') => `<label class="f">${label}<input data-k="${k}" type="${type}" value="${esc(getP(N, k) ?? '')}" ${extra}></label>`;
  const pinp = (k, label, type = 'text', extra = '') => `<label class="f">${label}<input data-pk="${k}" type="${type}" value="${esc(getP(P, k) ?? '')}" ${extra}></label>`;
  const sel = (k, label, list, cur = getP(N, k)) => `<label class="f">${label}<select data-k="${k}"><option value="">Choose</option>${list.map((x) => `<option${x === cur ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
  const multi = (k, label, list) => `<div class="f"><b>${label}</b><div class="chk" data-multi="${k}">${list.map((x) => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<label><input type="checkbox" value="${esc(v)}"${(getP(N, k) || []).includes(v) ? ' checked' : ''}> ${esc(t)}</label>`; }).join('')}</div></div>`;
  const tags = (k, label, help) => `<label class="f">${label} <small>${help || 'Separate with commas'}</small><input data-k="${k}" data-list="1" value="${esc((getP(N, k) || []).join(', '))}"></label>`;
  // repeater: rows of small fields
  const rep = (key, fields, rows, addLabel, priv) => `<div class="rep" data-rep="${key}"${priv ? ' data-priv="1"' : ''}>${(rows || []).map((r) => repRow(fields, r)).join('')}</div><button type="button" class="btn sm" data-add="${key}">${addLabel}</button>`;
  const repRow = (fields, r = {}) => `<div class="rrow">${fields.map(([f, l, t, o]) => t === 'hidden' ? `<input type="hidden" data-f="${f}" value="${esc(r[f] ?? '')}">` : t === 'select' ? `<label class="f">${l}<select data-f="${f}"><option value=""></option>${o.map((x) => `<option${String(x) === String(r[f] ?? '') ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>` : t === 'check' ? `<label class="f ck"><input type="checkbox" data-f="${f}"${r[f] ? ' checked' : ''}> ${l}</label>` : t === 'area' ? `<label class="f wide">${l}<textarea data-f="${f}" rows="2">${esc(r[f] ?? '')}</textarea></label>` : `<label class="f">${l}<input data-f="${f}" type="${t || 'text'}" value="${esc(r[f] ?? '')}"></label>`).join('')}<button type="button" class="btn sm danger" data-rm-row title="Remove">Remove</button></div>`;
  const STARS = ['', 5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1];
  const F = {
    degrees: [['degree', 'Degree or diploma', 'select', O.DEGREES], ['institute', 'Educational institute'], ['year', 'Year', 'number']],
    certs: [['name', 'Certification'], ['issuer', 'Issued by'], ['year', 'Year', 'number']],
    jobs: [['org', 'Hospital, clinic or company'], ['type', 'Type', 'select', O.ORG_TYPES], ['designation', 'Designation'], ['department', 'Department'], ['city', 'City'], ['from', 'From', 'month'], ['to', 'To (empty = present)', 'month']],
    reviews: [['name', 'Name shown (first name)'], ['city', 'City'], ['date', 'Date', 'date'], ['overall', 'Overall', 'select', STARS], ['behaviour', 'Behaviour', 'select', STARS], ['punctuality', 'Punctuality', 'select', STARS], ['communication', 'Communication', 'select', STARS], ['skills', 'Nursing skills', 'select', STARS], ['text', 'Review text', 'area'], ['published', 'Show on website', 'check'], ['id', '', 'hidden'], ['source', '', 'hidden']],
    payments: [['date', 'Date', 'date'], ['amount', 'Amount (PKR)', 'number'], ['type', 'Type'], ['note', 'Note']],
    references: [['name', 'Referee name'], ['designation', 'Designation'], ['org', 'Organisation'], ['phone', 'Phone'], ['verified', 'Verified on', 'date'], ['note', 'Note']],
  };
  const photos = () => `<div class="nphotos">${N.photos.map((p, i) => `<div class="nph"><img src="${esc(p)}" alt=""><div>${i ? `<button type="button" class="btn sm" data-ph-left="${i}">Make ${i === 1 ? 'main' : 'earlier'}</button>` : '<span class="badge ok">Main photo</span>'}<button type="button" class="btn sm danger" data-ph-rm="${i}">Remove</button></div></div>`).join('')}<button type="button" class="nph add" id="phadd">+ Add photo</button></div><p class="sub">${N.photos.length >= O.MIN_PHOTOS ? `${N.photos.length} photos.` : `<b class="err">${N.photos.length} of ${O.MIN_PHOTOS} photos.</b> At least ${O.MIN_PHOTOS} are needed to publish.`} Use clear, recent photos in uniform. Do not upload the CNIC here: photos are public.</p>`;
  const live = D.problems.length === 0 && N.published;
  c.innerHTML = `<div class="head"><div><p><a href="#/nurses">&larr; All nurses</a></p><h1>${esc(N.name)} <small class="muted">${esc(N.id)}</small></h1><p>${live ? `<span class="badge ok">Live after publish</span> <a href="/nurses/${esc(N.slug)}/" target="_blank" rel="noopener">/nurses/${esc(N.slug)}/</a>` : '<span class="badge">Draft, not on the website</span>'} · Profile ${D.complete}% complete · <span class="badge ${EXP[D.expiryState][0]}">${EXP[D.expiryState][1]}</span></p></div><div class="actions"><label class="tick"><input type="checkbox" id="npub"${N.published ? ' checked' : ''}> Show on website</label><button class="btn" id="nprev" title="Saves your changes and opens the profile as the website will show it">Preview</button><button class="btn primary" id="nsave">Save</button>${live ? '<button class="btn" id="nunlist">Take off website</button>' : '<button class="btn primary" id="nlist">List on website</button>'}${state.role === 'owner' ? '<button class="btn danger" id="ndel">Delete</button>' : ''}</div></div>
  ${D.problems.length ? `<div class="card nwarn"><b>Before this profile can go live:</b><ul>${D.problems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div><br>` : ''}
  <div id="nportal"></div>
  <div class="tabs" id="ntabs">${tabs.map(([k, t], i) => `<button data-t="${k}" class="${i ? '' : 'on'}">${esc(t)}</button>`).join('')}</div>
  <div class="card npanel" data-p="profile"><h2>Personal information</h2>
   <div class="grid2">${inp('name', 'Full name')}${sel('title', 'Professional title', O.TITLES)}</div>
   <div class="grid3"><label class="f">Nurse ID<input value="${esc(N.id)}" disabled></label>${sel('gender', 'Gender', ['Female', 'Male'])}${inp('birthYear', 'Year of birth <small>(age is shown, not the date)</small>', 'number', 'min="1950" max="2010"')}</div>
   <div class="grid3">${sel('city', 'City', O.NURSE_CITIES)}${inp('experience', 'Years of experience', 'number', 'min="0" max="60"')}${inp('video', 'Video introduction <small>(YouTube link, can be unlisted)</small>', 'url')}</div>
   ${tags('areas', 'Service areas', 'e.g. DHA, Gulberg, Johar Town')}${multi('languages', 'Languages spoken', O.LANGS)}
   <label class="f">Professional introduction <small>(public, at least 80 characters, written in first person works well; no phone numbers)</small><textarea data-k="intro" rows="6">${esc(N.intro)}</textarea></label>
   <h2>Photos</h2><div id="phbox">${photos()}</div></div>
  <div class="card npanel" data-p="qual" hidden><h2>Professional qualifications</h2><h3>Education</h3>${rep('degrees', F.degrees, N.degrees, 'Add degree')}
   <h3>PNMC registration</h3><div class="grid3">${inp('pnmcNo', 'PNMC registration number')}${inp('pnmcExpiry', 'Registration expiry date', 'date')}<label class="f ck"><input type="checkbox" data-k="hidePnmc"${N.hidePnmc ? ' checked' : ''}> Hide the number on the website</label></div>
   <h3>First Aid, BLS and ACLS</h3><div class="grid3">${[['firstAid', 'First Aid'], ['bls', 'BLS'], ['acls', 'ACLS']].map(([k, l]) => `<div><label class="f ck"><input type="checkbox" data-k="lifeSupport.${k}.has"${N.lifeSupport?.[k]?.has ? ' checked' : ''}> ${l} certified</label>${inp(`lifeSupport.${k}.valid`, 'Valid until', 'month')}</div>`).join('')}</div>
   <h3>Professional certifications</h3>${rep('certs', F.certs, N.certs, 'Add certification')}
   <h3>Specialized training</h3>${tags('training', 'Training courses', 'One per line or separated by commas')}</div>
  <div class="card npanel" data-p="skills" hidden><h2>Nursing specializations</h2>${multi('specs', 'Tick every area the nurse is trained and experienced in', O.SPECIALIZATIONS.map((s) => [s[0], s[1]]))}<h2>Clinical skills</h2>${multi('skills', 'Skills checked at interview', O.SKILLS)}${tags('otherSkills', 'Other skills')}</div>
  <div class="card npanel" data-p="jobs" hidden><h2>Employment history</h2><p class="sub">Shown publicly: employer, designation, department and dates. Reference contacts go in the Private tab.</p>${rep('jobs', F.jobs, N.jobs, 'Add job')}</div>
  <div class="card npanel" data-p="checks" hidden><h2>Verification and background checks</h2><p class="sub">Enter the date each check was completed. Leave it empty if it is not done; the website then shows it as not yet completed. Only tick checks your team has actually done.</p><div class="grid3">${O.CHECKS.map(([k, l]) => inp('checks.' + k, l, 'date')).join('')}</div><p class="sub">References verified is shown as a count, taken from the references in the Private tab that have a "Verified on" date.</p></div>
  <div class="card npanel" data-p="avail" hidden><h2>Availability and charges</h2><div class="grid3"><label class="f ck"><input type="checkbox" data-k="avail.immediate"${N.avail?.immediate ? ' checked' : ''}> Available for immediate joining</label>${inp('avail.from', 'Or available from', 'date')}</div>
   ${multi('avail.employment', 'Work type', O.EMPLOYMENT)}${multi('avail.shifts', 'Shift lengths', O.SHIFTS)}${multi('avail.timings', 'Day or night', O.TIMINGS)}
   <div class="grid3">${inp('avail.hourly', 'Hourly charges (PKR, from)', 'number')}${inp('avail.daily', 'Daily charges per shift (PKR, from)', 'number')}${inp('avail.monthly', 'Monthly charges (PKR, from)', 'number')}</div>
   ${tags('avail.locations', 'Preferred working locations')}${inp('avail.note', 'Short availability note (public)')}
   <h3>Availability calendar</h3><p class="sub">Click dates to mark them booked or unavailable. Shown on the website for the next five weeks.</p><div id="ncal"></div></div>
  <div class="card npanel" data-p="reviews" hidden><h2>Reviews and performance</h2><p class="sub">Add only real feedback from families who booked this nurse. Untick "Show on website" to keep a review internal.</p>
   <div class="grid2">${inp('stats.assignments', 'Completed assignments', 'number')}${inp('stats.repeat', 'Repeat bookings', 'number')}</div><p class="sub">Shifts marked Completed in the Shifts tab: <b>${D.shiftsCompleted}</b></p>
   ${D.feedback.length ? `<h3>Feedback sent from the website</h3><ul class="feed">${D.feedback.map((l) => `<li><span><b>${esc(l.fields.name || '')}</b> ${esc(l.fields.city || '')}: ${esc(l.fields.overall || '')} stars. ${esc((l.fields.review || '').slice(0, 140))}</span><button type="button" class="btn sm" data-fb="${esc(l.id)}">Add as review</button></li>`).join('')}</ul>` : ''}
   <h3>Reviews</h3>${rep('reviews', F.reviews, N.reviews, 'Add review')}</div>
  ${D.canPrivate ? `<div class="card npanel" data-p="private" hidden><div id="privbox"><p class="empty">Loading private details...</p></div></div><div class="card npanel" data-p="docs" hidden><div id="docbox"><p class="empty">Loading documents...</p></div></div>` : ''}
  <div class="card npanel" data-p="shifts" hidden><h2>Shifts and attendance</h2><p class="sub">Saved straight away (no need to press Save). Internal only.</p>
   <form id="shf" class="grid3"><label class="f">Date<input type="date" name="date" required></label><label class="f">Shift<select name="shift">${[...O.SHIFTS, ...O.TIMINGS].map((x) => `<option>${esc(x)}</option>`).join('')}</select></label><label class="f">Client or patient (internal)<input name="client"></label><label class="f">Check-in<input type="time" name="checkIn"></label><label class="f">Check-out<input type="time" name="checkOut"></label><label class="f">Status<select name="status">${O.SHIFT_STATUS.map((x) => `<option>${x}</option>`).join('')}</select></label><label class="f">Notes<input name="notes"></label><div><br><button class="btn primary">Add shift</button></div></form><div id="shlist"></div></div>`;

  // nurse login: account state and changes waiting for approval
  (async () => {
    const box = $('#nportal'); if (!box) return;
    let r; try { r = await api('/nurses/' + encodeURIComponent(id) + '/portal'); } catch { return; }
    const show = (v) => (v == null || v === '' ? '<i>empty</i>' : esc(Array.isArray(v) ? v.map((x) => (typeof x === 'object' ? Object.values(x).filter((y) => y !== '' && y != null && typeof y !== 'object').join(', ') : x)).join(' | ') : typeof v === 'object' ? Object.entries(v).filter(([, y]) => y !== '' && y != null && !(Array.isArray(y) && !y.length)).map(([k, y]) => k + ': ' + (Array.isArray(y) ? y.join(', ') : typeof y === 'object' ? JSON.stringify(y) : y)).join('; ') : v));
    const ch = r.change;
    box.innerHTML = `${ch ? `<div class="card npend"><h2>Changes sent by the nurse <small class="muted">${dt(ch.at)}</small></h2><p class="sub">Approve to copy them into the profile (then publish). Reject to throw them away.</p>
      ${ch.fields.length ? `<div class="tablewrap"><table><thead><tr><th>Field</th><th>Now</th><th>Nurse wants</th></tr></thead><tbody>${ch.fields.map((x) => `<tr><td><b>${esc(x.k)}</b></td><td>${show(x.old)}</td><td>${show(x.new)}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${ch.photos ? `<h3>Photos the nurse wants (in this order)</h3><div class="nphotos">${ch.photos.map((p) => `<div class="nph"><img src="${esc(p)}" alt=""></div>`).join('')}</div>` : ''}
      <p class="actions"><button class="btn primary" id="chok">Approve changes</button> <button class="btn danger" id="chno">Reject</button></p></div><br>` : ''}
     ${D.canPrivate ? `<div class="card"><h2>Nurse login</h2><p class="sub">${r.account ? (r.account.hasPassword ? `The nurse has a login. Last login: ${r.account.last ? dt(r.account.last) : 'never'}.` : 'A login link was made but no password is set yet.') : 'No login yet. Create a link so the nurse can complete her own profile.'}${r.account?.help ? ' <span class="badge warn">Asked for a new link</span>' : ''}</p><p class="actions"><button class="btn" id="nlink">${r.account ? 'Create a new login link' : 'Create login link'}</button></p></div><br>` : ''}`;
    if ($('#nlink')) $('#nlink').onclick = guard(() => loginLink('nurses', id));
    if ($('#chok')) $('#chok').onclick = guard(async () => { const x = await api('/nurses/' + encodeURIComponent(id) + '/changes', { method: 'POST', body: { action: 'approve' } }); afterSave(x.problems?.length ? 'Approved. Still missing before it can go live: ' + x.problems.join(', ') : 'Changes approved'); nurseEditor(c, id); });
    if ($('#chno')) $('#chno').onclick = guard(async () => { if (!confirm('Throw away the changes this nurse sent?')) return; await api('/nurses/' + encodeURIComponent(id) + '/changes', { method: 'POST', body: { action: 'reject' } }); toast('Changes rejected'); nurseEditor(c, id); });
  })();

  // tabs and lazy private load
  $('#ntabs').onclick = guard(async (e) => { const b = e.target.closest('button'); if (!b) return; $$('#ntabs button').forEach((x) => x.classList.toggle('on', x === b)); $$('.npanel').forEach((p) => (p.hidden = p.dataset.p !== b.dataset.t)); if ((b.dataset.t === 'private' || b.dataset.t === 'docs') && !P) await loadPriv(); if (b.dataset.t === 'shifts') loadShifts(); });
  async function loadPriv() {
    const r = await api('/nurses/' + encodeURIComponent(id) + '?private=1'); P = r.private;
    $('#privbox').innerHTML = `<h2>Private details <span class="badge warn">Admin only, never on the website</span></h2>
     <div class="grid3">${pinp('cnic', 'CNIC number')}${pinp('dob', 'Date of birth', 'date')}${pinp('phone', 'Personal phone', 'tel')}${pinp('whatsapp', 'WhatsApp', 'tel')}${pinp('email', 'Email', 'email')}${pinp('city', 'Home city')}</div>
     <label class="f">Complete residential address<textarea data-pk="address" rows="2">${esc(P.address)}</textarea></label>
     <h3>Emergency contact</h3><div class="grid3">${pinp('emergency.name', 'Name')}${pinp('emergency.relation', 'Relation')}${pinp('emergency.phone', 'Phone', 'tel')}</div>
     <h3>Social media</h3><div class="grid3">${['facebook', 'instagram', 'linkedin', 'tiktok', 'youtube', 'other'].map((k) => pinp('social.' + k, k[0].toUpperCase() + k.slice(1) + ' link', 'url')).join('')}</div>
     <h3>Bank account</h3><div class="grid2">${pinp('bank.bank', 'Bank or wallet')}${pinp('bank.title', 'Account title')}${pinp('bank.account', 'Account number or IBAN')}${pinp('bank.method', 'Payment method')}</div>
     <h3>Interview</h3><div class="grid2">${pinp('interviewDate', 'Interview date', 'date')}${pinp('interviewer', 'Interviewed by')}</div><label class="f">Internal interview notes<textarea data-pk="interview" rows="4">${esc(P.interview)}</textarea></label>
     <h3>Professional references</h3>${rep('references', F.references, P.references, 'Add reference', true)}
     <h3>Salary and payments</h3>${pinp('salary', 'Salary expectation (internal)')}${rep('payments', F.payments, P.payments, 'Add payment', true)}
     <label class="f">Other internal notes<textarea data-pk="notes" rows="3">${esc(P.notes)}</textarea></label>`;
    drawDocs();
  }
  function drawDocs() {
    $('#docbox').innerHTML = `<h2>Private documents <span class="badge warn">Admin only</span></h2><p class="sub">CNIC copies, degrees, PNMC certificate, police verification, experience letters. Stored outside the public media folder and opened only by signed-in team members with private access. Every opening is written to the activity log.</p>
     <div class="grid3"><label class="f">Document type<select id="dtype">${O.DOC_TYPES.map((x) => `<option>${esc(x)}</option>`).join('')}</select></label><label class="f">File (PDF, JPG, PNG or WEBP, up to 8 MB)<input type="file" id="dfile" accept=".pdf,.jpg,.jpeg,.png,.webp" multiple></label></div>
     <div class="tablewrap"><table><thead><tr><th>Type</th><th>File</th><th>Added</th><th></th></tr></thead><tbody>${(P.docs || []).map((d) => `<tr><td><b>${esc(d.type)}</b></td><td>${esc(d.name)} <small>${Math.round(d.size / 1024)} KB</small></td><td>${dt(d.at)} <small>by ${esc(d.by)}</small></td><td><a class="btn sm" href="/api/admin/nurses/${esc(id)}/docs/${esc(d.file)}" target="_blank" rel="noopener">Open</a> <button class="btn sm danger" data-doc-rm="${esc(d.file)}">Delete</button></td></tr>`).join('') || '<tr><td colspan="4" class="empty">No documents yet.</td></tr>'}</tbody></table></div>`;
    $('#dfile').onchange = guard(async (e) => {
      for (const f of e.target.files) {
        if (f.size > 8 * 1048576) { toast(f.name + ' is larger than 8 MB', true); continue; }
        const r = await api('/nurses/' + encodeURIComponent(id) + '/docs', { method: 'POST', raw: true, body: f, headers: { 'Content-Type': 'application/octet-stream', 'X-Filename': encodeURIComponent(f.name), 'X-Doctype': encodeURIComponent($('#dtype').value) } });
        P.docs = r.docs;
      }
      drawDocs(); toast('Document saved privately');
    });
  }
  async function loadShifts(list) {
    const sh = list || (await api('/nurses/' + encodeURIComponent(id) + '/shifts')).shifts;
    const done = sh.filter((s) => s.status === 'Completed').length, absent = sh.filter((s) => s.status === 'Absent').length, late = sh.filter((s) => s.status === 'Late').length;
    $('#shlist').innerHTML = `<div class="kpis"><div class="kpi"><div class="label">Completed</div><div class="val">${done}</div></div><div class="kpi"><div class="label">Late</div><div class="val">${late}</div></div><div class="kpi"><div class="label">Absent</div><div class="val">${absent}</div></div><div class="kpi"><div class="label">Attendance</div><div class="val">${done + late + absent ? Math.round(((done + late) / (done + late + absent)) * 100) + '%' : 'n/a'}</div></div></div>
     <div class="tablewrap"><table><thead><tr><th>Date</th><th>Shift</th><th>Client</th><th>In</th><th>Out</th><th>Status</th><th>Notes</th><th></th></tr></thead><tbody>${sh.map((s) => `<tr><td>${esc(s.date)}</td><td>${esc(s.shift)}</td><td>${esc(s.client)}</td><td>${esc(s.checkIn)}</td><td>${esc(s.checkOut)}</td><td><select data-sh-st="${esc(s.id)}">${O.SHIFT_STATUS.map((x) => `<option${x === s.status ? ' selected' : ''}>${x}</option>`).join('')}</select></td><td>${esc(s.notes)}</td><td><button class="btn sm danger" data-sh-rm="${esc(s.id)}">Remove</button></td></tr>`).join('') || '<tr><td colspan="8" class="empty">No shifts logged yet.</td></tr>'}</tbody></table></div>`;
    $$('[data-sh-st]').forEach((s) => (s.onchange = guard(async () => { const r = await api(`/nurses/${encodeURIComponent(id)}/shifts/${s.dataset.shSt}`, { method: 'PUT', body: { status: s.value } }); loadShifts(r.shifts); toast('Shift updated'); })));
  }
  $('#shf').onsubmit = guard(async (e) => { e.preventDefault(); const r = await api('/nurses/' + encodeURIComponent(id) + '/shifts', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); e.target.reset(); loadShifts(r.shifts); toast('Shift added'); });

  // calendar of blocked dates
  const blocked = new Set(N.avail?.blocked || []);
  const drawCal = () => { const d0 = new Date(); d0.setHours(0, 0, 0, 0); const start = new Date(d0); start.setDate(d0.getDate() - ((d0.getDay() + 6) % 7)); let h = '<div class="ncal">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => `<b>${x}</b>`).join('');
    for (let i = 0; i < 63; i++) { const d = new Date(start); d.setDate(start.getDate() + i); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; h += d < d0 ? `<span class="past">${d.getDate()}</span>` : `<button type="button" data-day="${k}" class="${blocked.has(k) ? 'no' : ''}">${d.getDate() === 1 || i === 0 ? d.toLocaleString('en', { month: 'short' }) + ' ' : ''}${d.getDate()}</button>`; }
    $('#ncal').innerHTML = h + '</div>'; };
  drawCal();
  $('#ncal').onclick = (e) => { const b = e.target.closest('[data-day]'); if (!b) return; blocked.has(b.dataset.day) ? blocked.delete(b.dataset.day) : blocked.add(b.dataset.day); b.classList.toggle('no'); };

  // photos, repeaters, feedback, docs, shifts (one click handler)
  const rowFields = (key) => F[key];
  c.onclick = guard(async (e) => {
    const t = e.target;
    if (t.id === 'phadd') return pickMedia((u) => { if (!N.photos.includes(u)) N.photos.push(u); $('#phbox').innerHTML = photos(); });
    if (t.dataset.phRm) { N.photos.splice(+t.dataset.phRm, 1); $('#phbox').innerHTML = photos(); return; }
    if (t.dataset.phLeft) { const i = +t.dataset.phLeft; [N.photos[i - 1], N.photos[i]] = [N.photos[i], N.photos[i - 1]]; $('#phbox').innerHTML = photos(); return; }
    if (t.dataset.add) { t.previousElementSibling.insertAdjacentHTML('beforeend', repRow(rowFields(t.dataset.add), t.dataset.add === 'reviews' ? { published: false, date: new Date().toISOString().slice(0, 10) } : {})); return; }
    if (t.hasAttribute('data-rm-row')) { if (confirm('Remove this row?')) t.closest('.rrow').remove(); return; }
    if (t.dataset.fb) { const l = D.feedback.find((x) => x.id === t.dataset.fb); const f = l.fields; $('[data-rep=reviews]').insertAdjacentHTML('beforeend', repRow(F.reviews, { name: (f.name || '').split(' ')[0], city: f.city, date: new Date(l.at).toISOString().slice(0, 10), overall: f.overall, behaviour: f.behaviour, punctuality: f.punctuality, communication: f.communication, skills: f.skills, text: f.review, published: false, source: 'lead ' + l.id })); toast('Added below. Tick "Show on website" after you confirm the booking, then Save.'); return; }
    if (t.dataset.docRm) { if (!confirm('Delete this private document permanently?')) return; const r = await api(`/nurses/${encodeURIComponent(id)}/docs/${t.dataset.docRm}`, { method: 'DELETE' }); P.docs = r.docs; drawDocs(); toast('Document deleted'); return; }
    if (t.dataset.shRm) { if (!confirm('Remove this shift?')) return; const r = await api(`/nurses/${encodeURIComponent(id)}/shifts/${t.dataset.shRm}`, { method: 'DELETE' }); loadShifts(r.shifts); return; }
  });

  const readRep = (box) => $$('.rrow', box).map((r) => Object.fromEntries($$('[data-f]', r).map((x) => [x.dataset.f, x.type === 'checkbox' ? x.checked : x.value])));
  const collect = () => {
    const n = JSON.parse(JSON.stringify(N));
    $$('[data-k]', c).forEach((x) => setP(n, x.dataset.k, x.type === 'checkbox' ? x.checked : x.dataset.list ? x.value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean) : x.value));
    $$('[data-multi]', c).forEach((b) => setP(n, b.dataset.multi, $$('input:checked', b).map((x) => x.value)));
    $$('[data-rep]:not([data-priv])', c).forEach((b) => (n[b.dataset.rep] = readRep(b)));
    n.avail.blocked = [...blocked]; n.published = $('#npub').checked;
    let p = null;
    if (P) { p = JSON.parse(JSON.stringify(P)); $$('[data-pk]', c).forEach((x) => setP(p, x.dataset.pk, x.value)); $$('[data-rep][data-priv]', c).forEach((b) => (p[b.dataset.rep] = readRep(b))); }
    return { nurse: n, ...(p ? { private: p } : {}) };
  };
  if ($('#nlist')) $('#nlist').onclick = guard(async () => { await api('/nurses/' + encodeURIComponent(id), { method: 'PUT', body: collect() }); await api('/nurses/' + encodeURIComponent(id) + '/list', { method: 'POST' }); toast('Listed. The website updates in a few minutes.'); refreshPub(); nurseEditor(c, id); });
  if ($('#nunlist')) $('#nunlist').onclick = guard(async () => { if (!confirm('Take this nurse off the website?')) return; await api('/nurses/' + encodeURIComponent(id) + '/unlist', { method: 'POST' }); toast('Taken off. The website updates in a few minutes.'); refreshPub(); nurseEditor(c, id); });
  $('#nsave').onclick = guard(async () => { const r = await api('/nurses/' + encodeURIComponent(id), { method: 'PUT', body: collect() }); if (r.publishing) { toast(r.nurse.published ? 'Saved. The website updates in a few minutes.' : 'Saved. Taking her off the website in a few minutes.'); refreshPub(); } else afterSave(r.nurse.published ? 'Nurse profile saved' : 'Saved as draft'); const cur = $('#ntabs button.on')?.dataset.t; await nurseEditor(c, id); $(`#ntabs [data-t="${cur}"]`)?.click(); });
  $('#nprev').onclick = async () => {
    const w = window.open('about:blank', '_blank'); const go = () => { if (w) w.location = '/api/admin/nurses/' + encodeURIComponent(id) + '/preview'; };
    try { const body = collect(); body.nurse.published = N.published; await api('/nurses/' + encodeURIComponent(id), { method: 'PUT', body }); afterSave('Changes saved, preview opened'); } catch (e) { toast('Preview shows the last saved version: ' + e.message); }
    go();
  };
  if ($('#ndel')) $('#ndel').onclick = guard(async () => { if (!confirm(`Delete ${N.name} (${N.id}) with all private details and documents? This cannot be undone.`)) return; await api('/nurses/' + encodeURIComponent(id), { method: 'DELETE' }); afterSave('Nurse deleted'); location.hash = '#/nurses'; });
}

boot();
