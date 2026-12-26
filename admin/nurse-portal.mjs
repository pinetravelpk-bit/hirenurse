// Nurse login. Nurses sign in with their mobile number and a password to see and complete their own profile.
//   nurse-accounts.json  phone, password hash, link to a registration and/or a nurse profile (mode 0600)
//   nurse-sessions.json  login sessions (cookie hn_nurse, path /api/nurse)
//   nurse-changes.json   public profile changes a nurse sent, waiting for the team to approve
// Before the team creates the profile, a nurse edits her own registration directly.
// After that, private details save at once, but anything shown on the website waits for approval.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export const normPhone = (v) => {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('0092')) d = d.slice(2);
  if (d.startsWith('0') && d.length === 11) d = '92' + d.slice(1);
  if (d.length === 10 && d.startsWith('3')) d = '92' + d;
  return d.length >= 10 && d.length <= 15 ? d : '';
};
const PUB = ['name', 'gender', 'city', 'title', 'areas', 'languages', 'intro', 'video', 'experience', 'degrees', 'pnmcNo', 'pnmcExpiry', 'certs', 'lifeSupport', 'training', 'specs', 'skills', 'otherSkills', 'jobs', 'avail'];
const PUB_LIVE = PUB.filter((k) => k !== 'name'); // a name change also changes the profile address, so the team does it
const AVAIL = ['immediate', 'from', 'employment', 'shifts', 'timings', 'locations', 'note'];
const PRIV = ['whatsapp', 'email', 'dob', 'address', 'city', 'emergency', 'social', 'bank', 'references', 'salary'];
const NON_NURSE = ['Caregiver', 'Patient Attendant', 'Nursing Assistant'];
const MAX_PHOTOS = 12;
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const hashPw = (pw) => { const salt = crypto.randomBytes(16).toString('hex'); return { salt, hash: crypto.scryptSync(String(pw), salt, 64).toString('hex') }; };
const checkPw = (a, pw) => { if (!a.hash) return false; const h = crypto.scryptSync(String(pw || ''), a.salt, 64); return crypto.timingSafeEqual(h, Buffer.from(a.hash, 'hex')); };
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const tokRe = /^[a-f0-9]{16}\.(jpg|png|webp|pdf)$/;
const TYPES = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const pwProblem = (pw) => (String(pw || '').length < 8 ? 'Use a password of at least 8 characters.' : String(pw).length > 200 ? 'That password is too long.' : '');

export function createPortal(c) {
  const { DATA, send, readJsonBody, readBody, sniff, limited, ipOf, log, markDirty, mailReady, sendMail, base, secure, readJson, writeJson,
    find, regs, saveRegs, getPriv, setPriv, savePriv, saveAll, cleanNurse, cleanPrivate, publishProblems, MIN_PHOTOS, DOC_TYPES, REG_DIR, PRIV_DIR, MEDIA_DIR, slugify } = c;
  const STAGE = path.join(DATA, 'private', 'nurse-changes');
  let accounts = readJson('nurse-accounts.json', []);
  const sessions = readJson('nurse-sessions.json', {});
  const changes = readJson('nurse-changes.json', {});
  const secret = (n, v) => { writeJson(n, v); try { fs.chmodSync(path.join(DATA, n), 0o600); } catch {} };
  const saveAcc = () => secret('nurse-accounts.json', accounts);
  const saveSess = () => secret('nurse-sessions.json', sessions);
  const saveChanges = () => secret('nurse-changes.json', changes);

  // ---------- accounts ----------
  const byPhone = (p) => (p ? accounts.find((a) => a.phone === p) : null);
  const nurseOf = (a) => { const r = a.reg && regs[a.reg]; const id = a.nurse || (r && r.nurse) || ''; return (id && find(id)) || null; };
  const linked = (a) => !!(nurseOf(a) || (a.reg && regs[a.reg]));
  const nameOf = (a) => nurseOf(a)?.name || regs[a.reg]?.profile?.name || 'Nurse';
  const newAccount = (phone, link) => { const a = { id: crypto.randomBytes(6).toString('hex'), phone, salt: '', hash: '', reg: link.reg || '', nurse: link.nurse || '', created: Date.now(), last: 0 }; accounts.push(a); return a; };
  const issue = (a, days) => { const token = crypto.randomBytes(24).toString('hex'); a.reset = { h: sha(token), exp: Date.now() + days * 864e5 }; a.help = 0; saveAcc(); return token; };

  // registration form: one login per mobile number
  const registerProblem = (phone, pw) => {
    const p = normPhone(phone); if (!p) return 'Please check your mobile number.';
    const a = byPhone(p); if (a && linked(a)) return 'This mobile number is already registered. Please log in at hirenurse.pk/nurse-login/ to update your profile.';
    return pwProblem(pw);
  };
  const createForReg = (regId, phone, pw) => {
    const p = normPhone(phone); accounts = accounts.filter((a) => !(a.phone === p && !linked(a)));
    const a = newAccount(p, { reg: regId }); Object.assign(a, hashPw(pw)); saveAcc();
  };
  const dropReg = (regId) => { const before = accounts.length; accounts = accounts.filter((a) => !(a.reg === regId && !nurseOf(a))); if (accounts.length !== before) saveAcc(); };
  const dropNurse = async (id) => {
    accounts = accounts.filter((a) => a.nurse !== id && !(a.reg && regs[a.reg]?.nurse === id)); saveAcc();
    delete changes[id]; saveChanges(); await fsp.rm(path.join(STAGE, id), { recursive: true, force: true });
  };

  // ---------- sessions ----------
  const sidOf = (req) => { const m = (req.headers.cookie || '').match(/(?:^|;\s*)hn_nurse=([a-f0-9]{64})/); return m ? m[1] : ''; };
  const startSession = (a) => {
    const sid = crypto.randomBytes(32).toString('hex'), now = Date.now();
    for (const [k, v] of Object.entries(sessions)) if (v.exp < now) delete sessions[k];
    sessions[sid] = { acc: a.id, exp: now + 30 * 864e5 }; a.last = now; saveSess(); saveAcc();
    return `hn_nurse=${sid}; HttpOnly${secure}; SameSite=Strict; Path=/api/nurse; Max-Age=${30 * 86400}`;
  };
  const current = (req) => { const s = sessions[sidOf(req)]; if (!s || s.exp < Date.now()) return null; return accounts.find((a) => a.id === s.acc) || null; };
  const endSessions = (a, keep = '') => { for (const [k, v] of Object.entries(sessions)) if (v.acc === a.id && k !== keep) delete sessions[k]; saveSess(); };
  const bye = 'hn_nurse=; HttpOnly' + secure + '; SameSite=Strict; Path=/api/nurse; Max-Age=0';

  // ---------- what the nurse sees ----------
  const pubOf = (src = {}, keys = PUB) => Object.fromEntries(keys.map((k) => [k, src[k]]));
  const privOf = (p = {}) => ({
    phone: p.phone || '', cnic: p.cnic ? String(p.cnic).replace(/^(\d{5}).*(\d)$/, '$1-*******-$2') : '',
    ...pubOf(p, PRIV), references: (p.references || []).map(({ name, designation, org, phone }) => ({ name, designation, org, phone })),
  });
  function todo(v) {
    const p = v.profile || {}, q = v.private || {}, docs = (v.docs || []).map((d) => d.type), nurse = !NON_NURSE.includes(p.title);
    const items = [
      ['photos', `Add at least ${MIN_PHOTOS} photos`, (v.photos || []).length >= MIN_PHOTOS],
      ['basic', 'Write about yourself (at least 80 characters)', String(p.intro || '').length >= 80],
      ['skills', 'Tick the care you can give', (p.specs || []).length > 0],
      ['quals', 'Add your qualification', (p.degrees || []).length > 0],
      ['quals', 'Add your years of experience', p.experience != null],
      ...(nurse ? [['quals', 'Add your PNMC number and expiry date', !!(p.pnmcNo && p.pnmcExpiry)]] : []),
      ['basic', 'Choose the languages you speak', (p.languages || []).length > 0],
      ['skills', 'Tick your clinical skills', (p.skills || []).length > 0],
      ['exp', 'Add your current or last job', (p.jobs || []).length > 0],
      ['avail', 'Choose the shifts you accept', (p.avail?.shifts || []).length > 0],
      ['private', 'Add an emergency contact', !!(q.emergency?.name && q.emergency?.phone)],
      ['exp', 'Add a reference we can call', (q.references || []).length > 0],
      ['docs', 'Upload your CNIC (front)', docs.includes('CNIC front')],
      ['docs', 'Upload your degree or diploma', docs.includes('Degree or diploma')],
      ...(nurse ? [['docs', 'Upload your PNMC certificate', docs.includes('PNMC certificate')]] : []),
    ];
    return { percent: Math.round((items.filter((x) => x[2]).length / items.length) * 100), missing: items.filter((x) => !x[2]).map(([section, text]) => ({ section, text })) };
  }
  function view(a) {
    const n = nurseOf(a), r = a.reg && regs[a.reg];
    let v;
    if (n) {
      const ch = changes[n.id], P = getPriv(n.id) || {}, live = n.published && !publishProblems(n).length;
      v = { stage: live ? 'live' : 'draft', id: n.id, url: live ? `/nurses/${n.slug}/` : '', profile: { ...pubOf(n), ...(ch?.fields || {}) },
        private: privOf(P), photos: (ch?.photos || n.photos).map((k) => ({ key: k, url: k.startsWith('/media/') ? k : '/api/nurse/file/' + k })),
        docs: (P.docs || []).map((d) => ({ type: d.type, name: d.name, at: d.at })), pending: ch ? { at: ch.at } : null };
    } else if (r) {
      v = { stage: 'review', id: '', url: '', profile: pubOf(r.profile), private: privOf(r.private), photos: r.photos.filter((t) => !t.endsWith('.pdf')).map((t) => ({ key: t, url: '/api/nurse/file/' + t })), docs: r.docs.map((d) => ({ type: d.type, name: d.name })), pending: null };
    } else v = { stage: 'none', profile: {}, private: {}, photos: [], docs: [], pending: null };
    return { ...v, ...todo(v), minPhotos: MIN_PHOTOS, docTypes: DOC_TYPES.filter((d) => d !== 'Original photo') };
  }

  // ---------- saving ----------
  const mergePriv = (old = {}, inp = {}) => {
    const x = cleanPrivate({ ...old, ...pubOf(inp, PRIV), cnic: old.cnic || inp.cnic, phone: old.phone });
    x.references = x.references.map((ref) => { const o = (old.references || []).find((y) => y.name === ref.name); return { ...ref, verified: o?.verified || '', note: o?.note || '' }; });
    return { ...old, ...x, ...(old.docs ? { docs: old.docs } : {}) };
  };
  const stripMeta = ({ id, num, slug, published, reviews, stats, checks, photos, created, updated, hidePnmc, ...rest }) => rest;
  async function saveDetails(a, b) {
    const n = nurseOf(a), r = a.reg && regs[a.reg], inp = b.profile || {};
    const avail = (old) => ({ ...(old || {}), ...pubOf(inp.avail || {}, AVAIL) });
    if (n) {
      const cand = cleanNurse({ ...n, ...pubOf(inp, PUB_LIVE), avail: avail(n.avail) }, n);
      const fields = {}; for (const k of PUB_LIVE) if (!same(cand[k], n[k])) fields[k] = cand[k];
      const ch = changes[n.id];
      if (Object.keys(fields).length || ch?.photos) changes[n.id] = { at: Date.now(), fields, ...(ch?.photos ? { photos: ch.photos } : {}) }; else delete changes[n.id];
      saveChanges();
      setPriv(n.id, mergePriv(getPriv(n.id) || {}, b.private || {})); savePriv();
      log('nurse ' + n.id, Object.keys(fields).length ? `Nurse sent profile changes for approval (${Object.keys(fields).join(', ')})` : 'Nurse updated private details');
    } else if (r) {
      const cand = cleanNurse({ ...r.profile, ...pubOf(inp, PUB), avail: avail(r.profile.avail), photos: [] }, { id: '', num: 0, created: r.at });
      if (!cand.name) return 'Please add your name.';
      r.profile = stripMeta(cand); r.private = mergePriv(r.private, b.private || {}); r.edited = Date.now(); saveRegs();
    } else return 'Your registration was removed. Please contact our team.';
    return '';
  }
  async function savePhotos(a, list) {
    const n = nurseOf(a), r = a.reg && regs[a.reg];
    list = [...new Set(Array.isArray(list) ? list : [])];
    if (n) {
      const dir = path.join(STAGE, n.id);
      const keys = list.filter((k) => n.photos.includes(k) || (tokRe.test(k) && fs.existsSync(path.join(dir, k)))).slice(0, MAX_PHOTOS);
      const ch = changes[n.id] || { fields: {} };
      if (same(keys, n.photos)) delete ch.photos; else ch.photos = keys;
      if (ch.photos || Object.keys(ch.fields || {}).length) changes[n.id] = { ...ch, at: Date.now() }; else delete changes[n.id];
      saveChanges();
      try { for (const f of await fsp.readdir(dir)) if (!keys.includes(f)) await fsp.rm(path.join(dir, f), { force: true }); } catch {}
    } else if (r) {
      const keep = list.filter((t) => r.photos.includes(t));
      for (const t of r.photos) if (!keep.includes(t)) await fsp.rm(path.join(REG_DIR, a.reg, t), { force: true });
      r.photos = keep; r.edited = Date.now(); saveRegs();
    }
  }
  async function upload(a, req) {
    const n = nurseOf(a), r = a.reg && regs[a.reg];
    if (!n && !r) return 'Your registration was removed. Please contact our team.';
    const buf = await readBody(req, 6 << 20); const ext = sniff(buf);
    const kind = req.headers['x-kind'] === 'photo' ? 'photo' : 'doc';
    if (!ext || (kind === 'photo' && ext === 'pdf')) return kind === 'photo' ? 'Photos must be JPG, PNG or WEBP.' : 'Documents must be PDF, JPG, PNG or WEBP.';
    let type = 'Other'; try { const t = decodeURIComponent(req.headers['x-doctype'] || ''); if (DOC_TYPES.includes(t)) type = t; } catch {}
    let fname = 'file'; try { fname = String(decodeURIComponent(req.headers['x-filename'] || 'file')).replace(/[<>"`]/g, '').slice(0, 80); } catch {}
    const token = crypto.randomBytes(8).toString('hex') + '.' + ext;
    if (n) {
      if (kind === 'photo') {
        const cur = changes[n.id]?.photos || n.photos; if (cur.length >= MAX_PHOTOS) return `You can have up to ${MAX_PHOTOS} photos. Remove one first.`;
        const dir = path.join(STAGE, n.id); await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
        await fsp.writeFile(path.join(dir, token), buf, { mode: 0o600 });
        changes[n.id] = { fields: {}, ...(changes[n.id] || {}), photos: [...cur, token], at: Date.now() }; saveChanges();
        log('nurse ' + n.id, 'Nurse added a photo for approval');
      } else {
        const dir = path.join(PRIV_DIR, n.id); await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
        await fsp.writeFile(path.join(dir, token), buf, { mode: 0o600 });
        const P = getPriv(n.id) || cleanPrivate({}); P.docs ||= []; P.docs.unshift({ file: token, type, name: fname, size: buf.length, at: Date.now(), by: 'nurse' }); setPriv(n.id, P); savePriv();
        log('nurse ' + n.id, `Nurse uploaded a document (${type})`);
      }
    } else {
      if (kind === 'photo' && r.photos.length >= MAX_PHOTOS) return `You can have up to ${MAX_PHOTOS} photos. Remove one first.`;
      if (kind === 'doc' && r.docs.length >= 20) return 'You have uploaded 20 documents. Please contact our team to add more.';
      const dir = path.join(REG_DIR, a.reg); await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
      await fsp.writeFile(path.join(dir, token), buf, { mode: 0o600 });
      if (kind === 'photo') r.photos.push(token); else r.docs.push({ token, type, name: fname });
      r.edited = Date.now(); saveRegs();
    }
    return '';
  }

  // ---------- public API: /api/nurse/* ----------
  async function handlePublic(req, res, p) {
    const route = p.slice('/api/nurse'.length) || '/', M = req.method, ip = ipOf(req);
    if (M !== 'GET' && req.headers['x-hn'] !== '1') return send(res, 403, { error: 'Missing header' });
    if (route === '/login' && M === 'POST') {
      if (limited('nlogin:' + ip, 8, 15 * 60e3)) return send(res, 429, { error: 'Too many tries. Please wait 15 minutes.' });
      const b = await readJsonBody(req); const ph = normPhone(b.phone);
      if (ph && limited('nloginp:' + ph, 10, 60 * 60e3)) return send(res, 429, { error: 'Too many tries for this number. Please wait an hour or ask our team for a login link.' });
      const a = byPhone(ph);
      if (!a || !checkPw(a, b.password)) return send(res, 401, { error: a && !a.hash ? 'Your login is not set up yet. Ask our team for a login link on WhatsApp.' : 'Wrong mobile number or password.' });
      return send(res, 200, { ok: true }, { 'Set-Cookie': startSession(a) });
    }
    if (route === '/set' && M === 'POST') {
      if (limited('nset:' + ip, 10, 15 * 60e3)) return send(res, 429, { error: 'Too many tries. Please wait 15 minutes.' });
      const b = await readJsonBody(req); const h = sha(b.token || '');
      const a = accounts.find((x) => x.reset && x.reset.h === h && x.reset.exp > Date.now());
      if (!a) return send(res, 400, { error: 'This link has expired or was already used. Ask our team for a new one.' });
      const bad = pwProblem(b.password); if (bad) return send(res, 400, { error: bad });
      Object.assign(a, hashPw(b.password)); delete a.reset; endSessions(a); log('nurse ' + (nurseOf(a)?.id || 'registration'), 'Nurse set a login password');
      return send(res, 200, { ok: true }, { 'Set-Cookie': startSession(a) });
    }
    if (route === '/forgot' && M === 'POST') {
      if (limited('nforgot:' + ip, 5, 15 * 60e3)) return send(res, 429, { error: 'Too many tries. Please wait 15 minutes.' });
      const b = await readJsonBody(req); const a = byPhone(normPhone(b.phone));
      if (a && linked(a)) {
        a.help = Date.now(); saveAcc();
        log('website', `${nameOf(a)} asked for a new nurse login link`);
        const n = nurseOf(a); const email = n ? getPriv(n.id)?.email : regs[a.reg]?.private?.email;
        if (email && mailReady()) {
          const token = issue(a, 2); a.help = Date.now(); saveAcc();
          sendMail(email, 'Your HireNurse.pk nurse login link', `Hello ${nameOf(a)},\n\nOpen this link to set a new password for your nurse login:\n${base}/nurse-login/#set=${token}\n\nThe link works for 2 days. If you did not ask for it, you can ignore this email.\n\nHireNurse.pk`).catch((e) => console.error('nurse reset mail', e.message));
        }
      }
      return send(res, 200, { ok: true, message: 'If this number is registered, our team will send you a new login link on WhatsApp soon. If you added an email, check it too.' });
    }
    if (route === '/logout' && M === 'POST') { const sid = sidOf(req); if (sid) { delete sessions[sid]; saveSess(); } return send(res, 200, { ok: true }, { 'Set-Cookie': bye }); }

    const a = current(req);
    if (!a) return send(res, 401, { error: 'Please log in.' });
    if (route === '/me' && M === 'GET') return send(res, 200, view(a), { 'Cache-Control': 'no-store' });
    if (route === '/me' && M === 'PUT') {
      if (limited('nsave:' + a.id, 60, 60 * 60e3)) return send(res, 429, { error: 'Too many saves. Please wait a little.' });
      const err = await saveDetails(a, await readJsonBody(req, 256 << 10)); if (err) return send(res, 400, { error: err });
      return send(res, 200, view(a));
    }
    if (route === '/photos' && M === 'PUT') { const b = await readJsonBody(req); await savePhotos(a, b.photos); return send(res, 200, view(a)); }
    if (route === '/upload' && M === 'POST') {
      if (limited('nup:' + a.id, 60, 60 * 60e3)) return send(res, 429, { error: 'Too many uploads. Please try again in an hour.' });
      const err = await upload(a, req); if (err) return send(res, 400, { error: err });
      return send(res, 200, view(a));
    }
    let m;
    if ((m = route.match(/^\/file\/([a-f0-9]{16}\.(?:jpg|png|webp))$/)) && M === 'GET') {
      const n = nurseOf(a), r = a.reg && regs[a.reg]; let f = '';
      if (n && (changes[n.id]?.photos || []).includes(m[1])) f = path.join(STAGE, n.id, m[1]);
      else if (!n && r && r.photos.includes(m[1])) f = path.join(REG_DIR, a.reg, m[1]);
      if (!f) return send(res, 404, { error: 'Not found' });
      try { return send(res, 200, await fsp.readFile(f), { 'Content-Type': TYPES[m[1].split('.').pop()], 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' }); } catch { return send(res, 404, { error: 'Not found' }); }
    }
    if (route === '/password' && M === 'POST') {
      const b = await readJsonBody(req);
      if (!checkPw(a, b.old)) return send(res, 400, { error: 'Your current password is wrong.' });
      const bad = pwProblem(b.password); if (bad) return send(res, 400, { error: bad });
      Object.assign(a, hashPw(b.password)); saveAcc(); endSessions(a, sidOf(req));
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: 'Not found' });
  }

  // ---------- admin API (called from nurses.mjs handle) ----------
  const summaryLists = () => ({
    changes: Object.entries(changes).filter(([id]) => find(id)).map(([id, ch]) => ({ id, name: find(id).name, at: ch.at, fields: Object.keys(ch.fields || {}).length + (ch.photos ? 1 : 0) })).sort((x, y) => y.at - x.at),
    help: accounts.filter((a) => a.help && linked(a)).map((a) => ({ name: nameOf(a), nurse: nurseOf(a)?.id || '', reg: nurseOf(a) ? '' : a.reg, at: a.help })).sort((x, y) => y.at - x.at),
  });
  async function approve(n, U) {
    const ch = changes[n.id]; if (!ch) return { error: 'No changes are waiting for this nurse.' };
    let photos = n.photos;
    if (ch.photos) {
      photos = []; await fsp.mkdir(MEDIA_DIR, { recursive: true });
      for (const [i, k] of ch.photos.entries()) {
        if (k.startsWith('/media/')) { if (n.photos.includes(k)) photos.push(k); continue; }
        const name = `${slugify(n.name) || 'nurse'}-${n.id.toLowerCase()}-${Date.now().toString(36)}${i}-${crypto.randomBytes(2).toString('hex')}.${k.split('.').pop()}`;
        try { await fsp.copyFile(path.join(STAGE, n.id, k), path.join(MEDIA_DIR, name)); photos.push('/media/' + name); } catch {}
      }
    }
    const next = cleanNurse({ ...n, ...(ch.fields || {}), photos }, n);
    Object.assign(n, next); for (const k of Object.keys(n)) if (!(k in next)) delete n[k];
    delete changes[n.id]; saveChanges(); saveAll();
    await fsp.rm(path.join(STAGE, n.id), { recursive: true, force: true });
    markDirty(U, `Approved profile changes from nurse ${n.name} (${n.id})`);
    if (n.published && c.requestPublish) c.requestPublish(U);
    return { ok: true, problems: publishProblems(n) };
  }
  async function handleAdmin(req, res, route, user, M, canPrivate) {
    const U = user.username; let m;
    if ((m = route.match(/^\/(nurses|registrations)\/(HN-N-\d{4,6}|[a-f0-9]{12})\/login-link$/)) && M === 'POST') {
      if (!canPrivate(user)) return send(res, 403, { error: 'Only team members with access to private details can create login links.' });
      const isNurse = m[1] === 'nurses', id = m[2];
      const n = isNurse && find(id), r = !isNurse && regs[id];
      if (isNurse ? !n : !r) return send(res, 404, { error: 'Not found' });
      const rawPhone = isNurse ? getPriv(id)?.phone : r.private?.phone, ph = normPhone(rawPhone);
      if (!ph) return send(res, 400, { error: 'Add the nurse\x27s mobile number in the private details first. It is her login.' });
      let a = accounts.find((x) => (isNurse ? x.nurse === id || (x.reg && regs[x.reg]?.nurse === id) : x.reg === id));
      const other = byPhone(ph);
      if (other && other !== a) {
        if (linked(other) && (isNurse ? nurseOf(other)?.id !== id : other.reg !== id)) return send(res, 409, { error: `This mobile number is already the login of ${nameOf(other)}${nurseOf(other) ? ' (' + nurseOf(other).id + ')' : ''}.` });
        accounts = accounts.filter((x) => x !== other); if (!a) a = other;
      }
      if (!a) a = newAccount(ph, isNurse ? { nurse: id } : { reg: id });
      a.phone = ph; if (isNurse) a.nurse = id;
      const token = issue(a, 7);
      log(U, `Created a nurse login link for ${nameOf(a)}`);
      return send(res, 200, { ok: true, path: '/nurse-login/#set=' + token, phone: ph, days: 7 });
    }
    if ((m = route.match(/^\/nurses\/(HN-N-\d{4,6})\/portal$/)) && M === 'GET') {
      const n = find(m[1]); if (!n) return send(res, 404, { error: 'Not found' });
      const a = accounts.find((x) => nurseOf(x)?.id === n.id), ch = changes[n.id];
      const fileUrl = (k) => (k.startsWith('/media/') ? k : `/api/admin/nurses/${n.id}/portal-file/${k}`);
      return send(res, 200, {
        account: a ? { hasPassword: !!a.hash, last: a.last, help: a.help || 0 } : null,
        change: ch ? { at: ch.at, fields: Object.entries(ch.fields || {}).map(([k, v]) => ({ k, old: n[k], new: v })), photos: ch.photos ? ch.photos.map(fileUrl) : null, oldPhotos: n.photos } : null,
      });
    }
    if ((m = route.match(/^\/nurses\/(HN-N-\d{4,6})\/portal-file\/([a-f0-9]{16}\.(?:jpg|png|webp))$/)) && M === 'GET') {
      if (!(changes[m[1]]?.photos || []).includes(m[2])) return send(res, 404, { error: 'Not found' });
      try { return send(res, 200, await fsp.readFile(path.join(STAGE, m[1], m[2])), { 'Content-Type': TYPES[m[2].split('.').pop()], 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff' }); } catch { return send(res, 404, { error: 'Not found' }); }
    }
    if ((m = route.match(/^\/nurses\/(HN-N-\d{4,6})\/changes$/)) && M === 'POST') {
      const n = find(m[1]); if (!n) return send(res, 404, { error: 'Not found' });
      const b = await readJsonBody(req);
      if (b.action === 'approve') { const r = await approve(n, U); return send(res, r.error ? 400 : 200, r); }
      if (b.action === 'reject') { delete changes[n.id]; saveChanges(); await fsp.rm(path.join(STAGE, n.id), { recursive: true, force: true }); log(U, `Rejected profile changes from nurse ${n.name} (${n.id})`); return send(res, 200, { ok: true }); }
      return send(res, 400, { error: 'Unknown action' });
    }
    if (route === '/nurses/login-help' && M === 'POST') {
      const b = await readJsonBody(req); const a = accounts.find((x) => (b.nurse && nurseOf(x)?.id === b.nurse) || (b.reg && x.reg === b.reg));
      if (a) { a.help = 0; saveAcc(); }
      return send(res, 200, { ok: true });
    }
    return false;
  }

  return { handlePublic, handleAdmin, registerProblem, createForReg, dropReg, dropNurse, summaryLists, hasLogin: (regId) => accounts.some((a) => a.reg === regId && a.hash) };
}
