// Nurse profiles for the admin panel.
// Three files keep public and private data apart:
//   nurses.json          profile data the team edits (no private details)
//   nurses-private.json  CNIC, phone, WhatsApp, address, social media, bank, documents list, notes (mode 0600)
//   nurses-public.json   written on every save: only published profiles and only public fields. The site build reads this file alone.
// Private documents live in DATA/private/nurse-docs/<id>/ and are served only through the signed-in admin API.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { createPortal } from './nurse-portal.mjs';
import { SPECIALIZATIONS, SKILLS, CHECKS, DEGREES, TITLES, EMPLOYMENT, SHIFTS, TIMINGS, ORG_TYPES, LANGS, SHIFT_STATUS, RATING_KEYS, NURSE_CITIES, MIN_PHOTOS } from '../lib/nurse-fields.mjs';

export const DOC_TYPES = ['CNIC front', 'CNIC back', 'Degree or diploma', 'Transcript', 'PNMC certificate', 'Experience letter', 'Police verification', 'Training certificate', 'Reference letter', 'Original photo', 'Other'];
const keysOf = (list) => list.map((x) => (Array.isArray(x) ? x[0] : x));
const SPEC_KEYS = keysOf(SPECIALIZATIONS), SKILL_KEYS = keysOf(SKILLS), CHECK_KEYS = keysOf(CHECKS);

const str = (v, max = 500) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
const plain = (v, max = 200) => str(v, max).replace(/[<>"`]/g, '');
const num = (v, max = 1e9) => { if (v === '' || v == null) return null; const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
const month = (v) => (/^\d{4}-\d{2}$/.test(String(v || '')) ? String(v) : '');
const year = (v) => { const n = num(v); return n && n > 1950 && n < 2100 ? n : null; };
const oneOf = (v, list) => (list.includes(v) ? v : '');
const pick = (arr, list, max = 40) => [...new Set((Array.isArray(arr) ? arr : []).filter((x) => list.includes(x)))].slice(0, max);
const words = (arr, max = 20, len = 80) => [...new Set((Array.isArray(arr) ? arr : String(arr || '').split(/[,\n]/)).map((x) => plain(x, len)).filter(Boolean))].slice(0, max);
const list = (arr, fn, max = 30) => (Array.isArray(arr) ? arr : []).slice(0, max).map(fn).filter(Boolean);
const phone = (v) => str(v, 30).replace(/[^\d+ ()-]/g, '');
const url = (v) => { const u = str(v, 300); return /^https?:\/\/[^\s<>"]+$/i.test(u) ? u : ''; };
const photoUrl = (v) => (/^\/media\/[\w-]+\.(webp|png|jpg)$/.test(String(v || '')) ? String(v) : '');
export const youtubeId = (v) => { const m = String(v || '').match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/); return m ? m[1] : ''; };
const ratingVal = (v) => { const n = Number(v); return n >= 1 && n <= 5 ? Math.round(n * 2) / 2 : null; };
const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const idRe = /^HN-N-\d{4,6}$/;

function cleanNurse(b, old) {
  const n = {
    id: old.id, num: old.num, created: old.created, updated: Date.now(),
    published: !!b.published,
    name: plain(b.name, 80), title: oneOf(b.title, TITLES) || plain(b.title, 60), gender: oneOf(b.gender, ['Female', 'Male']),
    birthYear: year(b.birthYear), city: oneOf(b.city, NURSE_CITIES), areas: words(b.areas, 25, 50), languages: pick(b.languages, LANGS, 10),
    intro: str(b.intro, 2500).replace(/[<>]/g, ''), video: youtubeId(b.video) ? `https://www.youtube.com/watch?v=${youtubeId(b.video)}` : '',
    experience: num(b.experience, 60),
    photos: [...new Set(list(b.photos, photoUrl, 12))],
    degrees: list(b.degrees, (d) => { const x = { degree: oneOf(d?.degree, DEGREES) || plain(d?.degree, 80), institute: plain(d?.institute, 120), year: year(d?.year) }; return x.degree ? x : null; }, 8),
    pnmcNo: plain(b.pnmcNo, 40), pnmcExpiry: date(b.pnmcExpiry), hidePnmc: !!b.hidePnmc,
    certs: list(b.certs, (c) => { const x = { name: plain(c?.name, 100), issuer: plain(c?.issuer, 100), year: year(c?.year) }; return x.name ? x : null; }, 20),
    lifeSupport: Object.fromEntries(['firstAid', 'bls', 'acls'].map((k) => [k, { has: !!b.lifeSupport?.[k]?.has, valid: month(b.lifeSupport?.[k]?.valid) }])),
    training: words(b.training, 15, 120),
    specs: pick(b.specs, SPEC_KEYS), skills: pick(b.skills, SKILL_KEYS), otherSkills: words(b.otherSkills, 12, 60),
    jobs: list(b.jobs, (j) => { const x = { org: plain(j?.org, 120), type: oneOf(j?.type, ORG_TYPES), designation: plain(j?.designation, 80), department: plain(j?.department, 80), city: plain(j?.city, 40), from: month(j?.from), to: month(j?.to) }; return x.org ? x : null; }, 15),
    checks: Object.fromEntries(CHECK_KEYS.map((k) => [k, date(b.checks?.[k])])),
    avail: {
      immediate: !!b.avail?.immediate, from: date(b.avail?.from),
      employment: pick(b.avail?.employment, EMPLOYMENT), shifts: pick(b.avail?.shifts, SHIFTS), timings: pick(b.avail?.timings, TIMINGS),
      hourly: num(b.avail?.hourly, 1e6), daily: num(b.avail?.daily, 1e6), monthly: num(b.avail?.monthly, 1e7),
      locations: words(b.avail?.locations, 15, 60), note: plain(b.avail?.note, 300),
      blocked: [...new Set(list(b.avail?.blocked, date, 400))].sort(),
    },
    reviews: list(b.reviews, (r) => {
      const x = { id: /^[a-f0-9]{8}$/.test(r?.id) ? r.id : crypto.randomBytes(4).toString('hex'), name: plain(r?.name, 40), city: plain(r?.city, 40), date: date(r?.date), text: str(r?.text, 1200).replace(/[<>]/g, ''), overall: ratingVal(r?.overall), published: !!r?.published, source: plain(r?.source, 40) };
      for (const [k] of RATING_KEYS) x[k] = ratingVal(r?.[k]);
      return x.name && x.overall ? x : null;
    }, 200),
    stats: { assignments: num(b.stats?.assignments, 1e5), repeat: num(b.stats?.repeat, 1e5) },
  };
  n.slug = `${slugify(n.name.split(' ')[0]) || 'nurse'}-${String(n.num).padStart(4, '0')}`;
  return n;
}

function cleanPrivate(b = {}) {
  return {
    cnic: str(b.cnic, 20).replace(/[^\d-]/g, ''), dob: date(b.dob), phone: phone(b.phone), whatsapp: phone(b.whatsapp), email: plain(b.email, 120),
    address: str(b.address, 400).replace(/[<>]/g, ''), city: plain(b.city, 60),
    emergency: { name: plain(b.emergency?.name, 80), relation: plain(b.emergency?.relation, 40), phone: phone(b.emergency?.phone) },
    social: Object.fromEntries(['facebook', 'instagram', 'linkedin', 'tiktok', 'youtube', 'other'].map((k) => [k, url(b.social?.[k])])),
    bank: { bank: plain(b.bank?.bank, 80), title: plain(b.bank?.title, 80), account: plain(b.bank?.account, 40), method: plain(b.bank?.method, 40) },
    interview: str(b.interview, 5000).replace(/[<>]/g, ''), interviewer: plain(b.interviewer, 60), interviewDate: date(b.interviewDate),
    salary: plain(b.salary, 80), notes: str(b.notes, 5000).replace(/[<>]/g, ''),
    payments: list(b.payments, (p) => { const x = { date: date(p?.date), amount: num(p?.amount, 1e8), type: plain(p?.type, 40), note: plain(p?.note, 200) }; return x.date && x.amount != null ? x : null; }, 500),
    references: list(b.references, (r) => { const x = { name: plain(r?.name, 80), designation: plain(r?.designation, 80), org: plain(r?.org, 120), phone: phone(r?.phone), verified: date(r?.verified), note: plain(r?.note, 300) }; return x.name ? x : null; }, 10),
  };
}

// What a profile needs before it can go live
export function publishProblems(n) {
  const p = [];
  if (!n.name) p.push('Add the full name.');
  if ((n.photos || []).length < MIN_PHOTOS) p.push(`Add at least ${MIN_PHOTOS} photos (now ${(n.photos || []).length}).`);
  if (!n.gender) p.push('Choose the gender.');
  if (!n.city) p.push('Choose the city.');
  if (!n.title) p.push('Add the professional title.');
  if (String(n.intro || '').length < 80) p.push('Write a professional introduction of at least 80 characters.');
  if (!(n.specs || []).length) p.push('Tick at least one specialization.');
  return p;
}

// A plain, factual introduction built from the nurse's own details, used when she wrote none
export function autoIntro(n) {
  const lab = (list, k) => (list.find((x) => x[0] === k) || [, k])[1].toLowerCase();
  const join = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0] || '');
  const parts = [`${n.title || 'Nurse'} in ${n.city || 'Pakistan'}${n.experience ? ` with ${n.experience} year${n.experience == 1 ? '' : 's'} of experience` : ''}.`];
  const deg = (n.degrees || [])[0]; if (deg?.degree) parts.push(`Qualification: ${deg.degree}${deg.institute ? ', ' + deg.institute : ''}.`);
  if ((n.specs || []).length) parts.push(`Gives ${join(n.specs.slice(0, 4).map((k) => lab(SPECIALIZATIONS, k)))}.`);
  if ((n.languages || []).length) parts.push(`Speaks ${join(n.languages)}.`);
  const sh = n.avail?.shifts || []; if (sh.length) parts.push(`Works ${join(sh.map((x) => x.toLowerCase()))}.`);
  if ((n.areas || []).length) parts.push(`Can work in ${join(n.areas.slice(0, 4))}.`);
  let t = parts.join(' ');
  if (t.length < 80) t += ' Book an interview through HireNurse.pk to discuss your patient\x27s needs.';
  return t;
}

// Only the fields that may appear on the website
function publicNurse(n, priv) {
  return {
    id: n.id, slug: n.slug, name: n.name, title: n.title, gender: n.gender, birthYear: n.birthYear, city: n.city, areas: n.areas, languages: n.languages,
    intro: n.intro, video: youtubeId(n.video), experience: n.experience, photos: n.photos,
    degrees: n.degrees, pnmcNo: n.hidePnmc ? '' : n.pnmcNo, pnmcExpiry: n.pnmcExpiry, hasPnmc: !!n.pnmcNo,
    certs: n.certs, lifeSupport: n.lifeSupport, training: n.training,
    specs: n.specs, skills: n.skills, otherSkills: n.otherSkills,
    jobs: n.jobs, checks: n.checks, refsVerified: (priv?.references || []).filter((r) => r.verified).length,
    avail: n.avail, stats: n.stats,
    reviews: (n.reviews || []).filter((r) => r.published).map(({ id, source, published, ...r }) => r),
    updated: n.updated,
  };
}

export function createNurseApi({ DATA, readJson, writeJson, send, readJsonBody, readBody, sniff, log, markDirty, getLeads, mailReady, sendMail, getUsers, day, addLead, limited, ipOf, deviceOf, base, secure, requestPublish }) {
  const PRIV_DIR = path.join(DATA, 'private', 'nurse-docs');
  let nurses = readJson('nurses.json', []);
  let priv = readJson('nurses-private.json', {});
  let shifts = readJson('nurse-shifts.json', []);
  // Registrations sent from the public "Register as a Nurse" form. Private details and files are kept apart from leads.json.
  const PENDING = path.join(DATA, 'private', 'pending'), REG_DIR = path.join(DATA, 'private', 'registrations'), MEDIA_DIR = path.join(DATA, 'uploads');
  let regs = readJson('registrations.json', {});
  const saveRegs = () => { writeJson('registrations.json', regs); try { fs.chmodSync(path.join(DATA, 'registrations.json'), 0o600); } catch {} };
  const tokRe = /^[a-f0-9]{16}\.(jpg|png|webp|pdf)$/;
  const sweepPending = async () => { try { for (const f of await fsp.readdir(PENDING)) { const st = await fsp.stat(path.join(PENDING, f)); if (Date.now() - st.mtimeMs > 24 * 36e5) await fsp.rm(path.join(PENDING, f), { force: true }); } } catch {} };
  setInterval(sweepPending, 3 * 36e5).unref();
  const savePriv = () => { writeJson('nurses-private.json', priv); try { fs.chmodSync(path.join(DATA, 'nurses-private.json'), 0o600); } catch {} };
  const writePublic = () => writeJson('nurses-public.json', nurses.filter((n) => n.published && !publishProblems(n).length).map((n) => publicNurse(n, priv[n.id])));
  const saveAll = () => { writeJson('nurses.json', nurses); writePublic(); };
  const canPrivate = (u) => u.role === 'owner' || !!u.privateAccess;
  const find = (id) => nurses.find((n) => n.id === id);
  const blankPriv = () => cleanPrivate({});
  const portal = createPortal({ DATA, send, readJsonBody, readBody, sniff, limited, ipOf, log, markDirty, mailReady, sendMail, base, secure, readJson, writeJson,
    find, regs, saveRegs, getPriv: (id) => priv[id], setPriv: (id, v) => { priv[id] = v; }, savePriv, saveAll, cleanNurse, cleanPrivate, publishProblems, MIN_PHOTOS, DOC_TYPES, REG_DIR, PRIV_DIR, MEDIA_DIR, slugify, requestPublish });

  const expiry = (n) => {
    if (!n.pnmcExpiry) return n.pnmcNo ? 'nodate' : 'none';
    const d = (new Date(n.pnmcExpiry + 'T00:00:00Z') - Date.now()) / 864e5;
    return d < 0 ? 'expired' : d <= 30 ? 'soon' : d <= 60 ? 'later' : 'ok';
  };
  const alerts = () => nurses.filter((n) => ['expired', 'soon', 'later'].includes(expiry(n))).map((n) => ({ id: n.id, name: n.name, expiry: n.pnmcExpiry, state: expiry(n), published: n.published })).sort((a, b) => a.expiry.localeCompare(b.expiry));
  const completeness = (n) => {
    const parts = [n.name, n.photos.length >= MIN_PHOTOS, n.gender, n.city, n.title, n.intro.length >= 80, n.languages.length, n.experience != null, n.degrees.length, n.pnmcNo, n.pnmcExpiry, n.specs.length, n.skills.length, n.jobs.length, CHECK_KEYS.some((k) => n.checks[k]), n.avail.shifts.length, n.avail.daily || n.avail.monthly || n.avail.hourly, n.video];
    return Math.round((parts.filter(Boolean).length / parts.length) * 100);
  };
  const summary = (n) => ({ id: n.id, slug: n.slug, name: n.name, title: n.title, city: n.city, gender: n.gender, photo: n.photos[0] || '', published: n.published, live: n.published && !publishProblems(n).length, problems: publishProblems(n), expiry: n.pnmcExpiry, expiryState: expiry(n), checks: CHECK_KEYS.filter((k) => n.checks[k]).length, complete: completeness(n), updated: n.updated, reviews: n.reviews.length, immediate: n.avail.immediate });

  // Daily email to owners about PNMC registrations that expire within 30 days or have expired
  let alertDay = readJson('nurse-alerts.json', { day: '' }).day;
  const checkAlerts = async () => {
    const d = day(); if (d === alertDay) return;
    alertDay = d; writeJson('nurse-alerts.json', { day: d });
    const due = alerts().filter((a) => a.state !== 'later');
    if (!due.length || !mailReady()) return;
    const to = getUsers().filter((u) => u.role === 'owner' && u.email).map((u) => u.email);
    const body = ['PNMC registration reminders from the HireNurse.pk admin panel:', '', ...due.map((a) => `- ${a.name} (${a.id}): ${a.state === 'expired' ? 'expired on' : 'expires on'} ${a.expiry}`), '', 'Update the date in Admin > Nurses after the nurse renews.'].join('\n');
    for (const t of to) { try { await sendMail(t, 'PNMC registration reminders', body); } catch (e) { console.error('alert mail', e.message); } }
  };
  setTimeout(checkAlerts, 30e3); setInterval(checkAlerts, 60 * 60e3).unref();
  if (!fs.existsSync(path.join(DATA, 'nurses-public.json'))) { try { writePublic(); } catch {} }

  async function handle(req, res, route, user, M) {
    const U = user.username;
    let m;
    { const r = await portal.handleAdmin(req, res, route, user, M, canPrivate); if (r !== false) return r; }
    if (route === '/nurses/options' && M === 'GET') return send(res, 200, { SPECIALIZATIONS, SKILLS, CHECKS, DEGREES, TITLES, EMPLOYMENT, SHIFTS, TIMINGS, ORG_TYPES, LANGS, SHIFT_STATUS, RATING_KEYS, NURSE_CITIES, MIN_PHOTOS, DOC_TYPES });
    if (route === '/nurses' && M === 'GET') {
      const pending = pendingList();
      return send(res, 200, { nurses: nurses.map(summary), pending, alerts: alerts(), canPrivate: canPrivate(user), ...portal.summaryLists(), publicIds: nurses.filter((n) => n.published && !publishProblems(n).length).map((n) => n.id) });
    }
    if (route === '/nurses' && M === 'POST') {
      const b = await readJsonBody(req);
      const numNext = nurses.reduce((a, n) => Math.max(a, n.num || 0), 0) + 1;
      const base = { id: 'HN-N-' + String(numNext).padStart(4, '0'), num: numNext, created: Date.now() };
      let seed = { name: b.name }, p = {};
      const lead = b.fromLead && getLeads().find((l) => l.id === b.fromLead);
      const reg = lead && regs[lead.id];
      if (reg && reg.nurse && find(reg.nurse)) return send(res, 200, { ok: true, id: reg.nurse, existing: true });
      if (reg) {
        const n = cleanNurse({ ...reg.profile, photos: [] }, base); n.published = false;
        await fsp.mkdir(MEDIA_DIR, { recursive: true });
        const src = path.join(REG_DIR, lead.id);
        for (const [i, t] of reg.photos.entries()) { const name = `${slugify(n.name) || 'nurse'}-${n.id.toLowerCase()}-${i + 1}-${crypto.randomBytes(2).toString('hex')}.${t.split('.').pop()}`; try { await fsp.copyFile(path.join(src, t), path.join(MEDIA_DIR, name)); n.photos.push('/media/' + name); } catch {} }
        const P = { ...cleanPrivate({ ...reg.private, notes: `Created from website registration ${lead.id} on ${new Date(lead.at).toISOString().slice(0, 10)}.` }), docs: [] };
        const ddir = path.join(PRIV_DIR, n.id); await fsp.mkdir(ddir, { recursive: true, mode: 0o700 });
        for (const d of reg.docs) { const file = crypto.randomBytes(8).toString('hex') + '.' + d.token.split('.').pop(); try { await fsp.copyFile(path.join(src, d.token), path.join(ddir, file)); fs.chmodSync(path.join(ddir, file), 0o600); P.docs.push({ file, type: d.type, name: d.name || d.type, size: fs.statSync(path.join(ddir, file)).size, at: Date.now(), by: 'registration form' }); } catch {} }
        nurses.push(n); priv[n.id] = P; reg.nurse = n.id; saveAll(); savePriv(); saveRegs();
        log(U, `Created nurse ${n.name} (${n.id}) from registration ${lead.id}`);
        return send(res, 200, { ok: true, id: n.id });
      }
      if (lead) {
        const f = lead.fields || {};
        seed = { name: f.name, city: NURSE_CITIES.includes(f.city) ? f.city : '', experience: f.experience, pnmcNo: f.registration, degrees: f.qualification ? [{ degree: f.qualification }] : [], intro: '' };
        p = { phone: f.phone, whatsapp: f.phone, email: f.email, notes: `Created from website lead ${lead.id} on ${new Date(lead.at).toISOString().slice(0, 10)}.${f.notes ? '\nLead notes: ' + f.notes : ''}` };
      }
      if (!plain(seed.name, 80)) return send(res, 400, { error: 'Add the nurse\x27s name.' });
      const n = cleanNurse(seed, base); n.published = false;
      nurses.push(n); priv[n.id] = cleanPrivate(p); saveAll(); savePriv();
      if (lead) { lead.nurse = n.id; writeJson('leads.json', getLeads()); }
      log(U, `Added nurse ${n.name} (${n.id})`);
      return send(res, 200, { ok: true, id: n.id });
    }
    // one click: put a reviewed nurse on the website (fills a factual intro if she wrote none) and publish
    if ((m = route.match(/^\/nurses\/(HN-N-\d{4,6})\/(list|unlist)$/)) && M === 'POST') {
      const n = find(m[1]); if (!n) return send(res, 404, { error: 'Nurse not found.' });
      if (m[2] === 'unlist') { n.published = false; n.updated = Date.now(); saveAll(); markDirty(U, `Took ${n.name} (${n.id}) off the website`); requestPublish(U); return send(res, 200, { ok: true }); }
      if (String(n.intro || '').length < 80) n.intro = autoIntro(n);
      const probs = publishProblems(n);
      if (probs.length) { saveAll(); return send(res, 400, { error: 'This profile cannot go on the website yet: ' + probs.join(' '), problems: probs }); }
      n.published = true; n.updated = Date.now(); saveAll();
      markDirty(U, `Listed ${n.name} (${n.id}) on the website`);
      const started = requestPublish(U);
      return send(res, 200, { ok: true, slug: n.slug, publishing: started });
    }
    if ((m = route.match(/^\/nurses\/(HN-N-\d{4,6})$/))) {
      const n = find(m[1]); if (!n) return send(res, 404, { error: 'Nurse not found.' });
      if (M === 'GET') {
        const showPriv = canPrivate(user) && url_flag(req, 'private');
        if (showPriv) log(U, `Viewed private details of ${n.id}`);
        const feedback = getLeads().filter((l) => l.kind === 'feedback' && String(l.fields?.nurse || '').toUpperCase().includes(n.id)).slice(0, 50);
        const done = shifts.filter((s) => s.nurse === n.id && s.status === 'Completed').length;
        return send(res, 200, { nurse: n, private: showPriv ? { ...blankPriv(), ...(priv[n.id] || {}), docs: priv[n.id]?.docs || [] } : null, canPrivate: canPrivate(user), problems: publishProblems(n), complete: completeness(n), expiryState: expiry(n), feedback, shiftsCompleted: done });
      }
      if (M === 'PUT') {
        const b = await readJsonBody(req, 512 << 10);
        const next = cleanNurse(b.nurse || {}, n);
        if (next.published) { const probs = publishProblems(next); if (probs.length) return send(res, 400, { error: 'This profile cannot be published yet: ' + probs.join(' '), problems: probs }); }
        if (b.private) {
          if (!canPrivate(user)) return send(res, 403, { error: 'You do not have access to private nurse details.' });
          priv[n.id] = { ...cleanPrivate(b.private), docs: priv[n.id]?.docs || [] }; savePriv();
        }
        const wasPublic = n.published;
        Object.assign(n, next); for (const k of Object.keys(n)) if (!(k in next)) delete n[k];
        saveAll();
        markDirty(U, `Saved nurse ${n.name} (${n.id})${n.published ? '' : ' (not published)'}`);
        const publishing = (wasPublic || n.published) ? requestPublish(U) : false;
        return send(res, 200, { ok: true, nurse: n, problems: publishProblems(n), complete: completeness(n), publishing });
      }
      if (M === 'DELETE') {
        if (user.role !== 'owner') return send(res, 403, { error: 'Only the owner can delete a nurse profile.' });
        await portal.dropNurse(n.id);
        nurses = nurses.filter((x) => x.id !== n.id); delete priv[n.id]; shifts = shifts.filter((s) => s.nurse !== n.id);
        await fsp.rm(path.join(PRIV_DIR, n.id), { recursive: true, force: true });
        saveAll(); savePriv(); writeJson('nurse-shifts.json', shifts);
        markDirty(U, `Deleted nurse ${n.name} (${n.id}) and private files`);
        return send(res, 200, { ok: true });
      }
    }
    // private documents
    if ((m = route.match(/^\/nurses\/(HN-N-\d{4,6})\/docs(?:\/([a-f0-9]{16}\.(?:pdf|jpg|png|webp)))?$/))) {
      const n = find(m[1]); if (!n) return send(res, 404, { error: 'Nurse not found.' });
      if (!canPrivate(user)) return send(res, 403, { error: 'You do not have access to private nurse documents.' });
      const P = (priv[n.id] ||= blankPriv()); P.docs ||= [];
      const dir = path.join(PRIV_DIR, n.id);
      if (M === 'POST' && !m[2]) {
        const buf = await readBody(req, 8 << 20); const ext = sniff(buf);
        if (!ext) return send(res, 400, { error: 'Only PDF, JPG, PNG or WEBP files are allowed.' });
        await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
        const file = crypto.randomBytes(8).toString('hex') + '.' + ext;
        await fsp.writeFile(path.join(dir, file), buf, { mode: 0o600 });
        const type = DOC_TYPES.includes(decodeURIComponent(req.headers['x-doctype'] || '')) ? decodeURIComponent(req.headers['x-doctype']) : 'Other';
        const name = plain(decodeURIComponent(req.headers['x-filename'] || 'file'), 80);
        P.docs.unshift({ file, type, name, size: buf.length, at: Date.now(), by: U }); savePriv();
        log(U, `Uploaded private document (${type}) for ${n.id}`);
        return send(res, 200, { ok: true, docs: P.docs });
      }
      if (m[2] && M === 'GET') {
        const d = P.docs.find((x) => x.file === m[2]); if (!d) return send(res, 404, { error: 'Not found' });
        log(U, `Opened private document (${d.type}) of ${n.id}`);
        try {
          const b = await fsp.readFile(path.join(dir, d.file));
          const types = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
          return send(res, 200, b, { 'Content-Type': types[d.file.split('.').pop()], 'Cache-Control': 'no-store, private', 'Content-Disposition': `inline; filename="${n.id}-${d.type.replace(/[^\w]+/g, '-')}.${d.file.split('.').pop()}"`, 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' });
        } catch { return send(res, 404, { error: 'File missing on the server.' }); }
      }
      if (m[2] && M === 'DELETE') {
        P.docs = P.docs.filter((x) => x.file !== m[2]); savePriv();
        await fsp.rm(path.join(dir, m[2]), { force: true });
        log(U, `Deleted a private document of ${n.id}`);
        return send(res, 200, { ok: true, docs: P.docs });
      }
    }
    // shifts and attendance
    if ((m = route.match(/^\/nurses\/(HN-N-\d{4,6})\/shifts(?:\/([a-f0-9]{8}))?$/))) {
      const n = find(m[1]); if (!n) return send(res, 404, { error: 'Nurse not found.' });
      if (M === 'GET' && !m[2]) return send(res, 200, { shifts: shifts.filter((s) => s.nurse === n.id) });
      if (M === 'POST' && !m[2]) {
        const b = await readJsonBody(req);
        const s = { id: crypto.randomBytes(4).toString('hex'), nurse: n.id, date: date(b.date), shift: oneOf(b.shift, [...SHIFTS, ...TIMINGS]) || plain(b.shift, 30), client: plain(b.client, 80), checkIn: /^\d{2}:\d{2}$/.test(b.checkIn) ? b.checkIn : '', checkOut: /^\d{2}:\d{2}$/.test(b.checkOut) ? b.checkOut : '', status: oneOf(b.status, SHIFT_STATUS) || 'Scheduled', notes: plain(b.notes, 300), by: U, at: Date.now() };
        if (!s.date) return send(res, 400, { error: 'Pick the shift date.' });
        shifts.unshift(s); shifts = shifts.slice(0, 50000); writeJson('nurse-shifts.json', shifts);
        log(U, `Logged ${s.status.toLowerCase()} shift for ${n.id} on ${s.date}`);
        return send(res, 200, { ok: true, shifts: shifts.filter((x) => x.nurse === n.id) });
      }
      if (M === 'PUT' && m[2]) {
        const s = shifts.find((x) => x.id === m[2] && x.nurse === n.id); if (!s) return send(res, 404, { error: 'Shift not found.' });
        const b = await readJsonBody(req);
        if (b.status) s.status = oneOf(b.status, SHIFT_STATUS) || s.status;
        if ('checkIn' in b) s.checkIn = /^\d{2}:\d{2}$/.test(b.checkIn) ? b.checkIn : '';
        if ('checkOut' in b) s.checkOut = /^\d{2}:\d{2}$/.test(b.checkOut) ? b.checkOut : '';
        writeJson('nurse-shifts.json', shifts); log(U, `Updated shift of ${n.id} on ${s.date}`);
        return send(res, 200, { ok: true, shifts: shifts.filter((x) => x.nurse === n.id) });
      }
      if (M === 'DELETE' && m[2]) { shifts = shifts.filter((x) => x.id !== m[2]); writeJson('nurse-shifts.json', shifts); log(U, `Removed a shift of ${n.id}`); return send(res, 200, { ok: true, shifts: shifts.filter((x) => x.nurse === n.id) }); }
    }
    if ((m = route.match(/^\/(nurses|registrations)\/([A-Za-z0-9-]{6,14})\/preview$/)) && M === 'GET') {
      let n, note;
      if (m[1] === 'nurses') {
        const x = find(m[2]); if (!x) return send(res, 404, { error: 'Not found' });
        n = publicNurse(x, priv[x.id] || {}); const probs = publishProblems(x);
        note = !x.published ? 'Draft: not on the website' : probs.length ? 'Not on the website until fixed: ' + probs.join(', ') : 'Shown on the website after the next publish';
      } else {
        const r = regs[m[2]]; if (!r) return send(res, 404, { error: 'Not found' });
        const base = cleanNurse({ ...r.profile, photos: [] }, { id: 'HN-N-0000', num: 0, created: r.at });
        n = { ...publicNurse(base, {}), photos: r.photos.filter((t) => !t.endsWith('.pdf')).map((t) => `/api/admin/registrations/${m[2]}/file/${t}`) };
        n.slug = 'preview'; n.id = 'New registration'; note = 'Website registration: checks, reviews and the nurse ID are added after you create the profile';
      }
      return send(res, 200, await previewPage(n, note), { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' });
    }
    if ((m = route.match(/^\/registrations\/([a-f0-9]{12})(?:\/file\/([a-f0-9]{16}\.(?:jpg|png|webp|pdf)))?$/)) && M === 'GET') {
      const r = regs[m[1]]; if (!r) return send(res, 404, { error: 'No full registration for this lead.' });
      if (m[2]) {
        const isPhoto = r.photos.includes(m[2]); const doc = r.docs.find((d) => d.token === m[2]);
        if (!isPhoto && !doc) return send(res, 404, { error: 'Not found' });
        if (doc && !canPrivate(user)) return send(res, 403, { error: 'You do not have access to private documents.' });
        if (doc) log(U, `Opened a registration document (${doc.type}) of lead ${m[1]}`);
        try { const b = await fsp.readFile(path.join(REG_DIR, m[1], m[2])); return send(res, 200, b, { 'Content-Type': { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[m[2].split('.').pop()], 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff' }); } catch { return send(res, 404, { error: 'File missing.' }); }
      }
      const priv = canPrivate(user);
      if (priv) log(U, `Viewed private registration details of lead ${m[1]}`);
      return send(res, 200, { profile: r.profile, photos: r.photos, docs: priv ? r.docs : r.docs.map((d) => ({ type: d.type })), private: priv ? r.private : null, nurse: r.nurse, canPrivate: priv });
    }
    return false;
  }
  // Full page preview in the website design, built from public fields only. Forms are switched off.
  let renderMod = null;
  async function previewPage(n, note) {
    renderMod ||= await import('../lib/render.mjs');
    let head = '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
    try {
      const built = await fsp.readFile(new URL('../out/nurses/index.html', import.meta.url), 'utf8').catch(() => fsp.readFile('/var/www/hirenurse.pk/nurses/index.html', 'utf8'));
      head = (built.match(/<head>([\s\S]*?)<\/head>/) || [, head])[1].replace(/<script[\s\S]*?<\/script>/g, '').replace(/<title>[\s\S]*?<\/title>/, '').replace(/<meta name="robots"[^>]*>/g, '');
    } catch {}
    const e = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
    const bar = `<div style="position:sticky;top:0;z-index:9999;background:#7a4b00;color:#fff;font:600 14px/1.4 system-ui,sans-serif;padding:10px 16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="background:#fff;color:#7a4b00;border-radius:20px;padding:2px 10px">ADMIN PREVIEW</span><span>${e(note)}. Only you can see this page. Phone, CNIC, address and documents are never shown here or on the website.</span><button onclick="window.close()" style="margin-left:auto;border:0;border-radius:8px;padding:6px 12px;font:700 14px system-ui,sans-serif;cursor:pointer;background:#fff;color:#7a4b00">Close preview</button></div>`;
    const off = `<script>document.addEventListener('submit',function(ev){ev.preventDefault();ev.stopImmediatePropagation();alert('This is a preview. Forms do not send anything here.');},true);</script>`;
    return `<!DOCTYPE html><html lang="en-PK"><head>${head}<title>Preview: ${e(n.name)}</title><meta name="robots" content="noindex,nofollow"></head><body>${bar}${renderMod.renderNursePreview(n)}${off}<script src="/interactions.js"></script></body></html>`;
  }

  const url_flag = (req, k) => new URL(req.url, 'http://x').searchParams.get(k) === '1';

  // ---- public: registration uploads (photos and documents go to a private folder, never to /media) ----
  async function publicUpload(req, res) {
    if (limited('regup:' + ipOf(req), 30, 60 * 60e3)) return send(res, 429, { error: 'Too many uploads. Please try again in an hour.' });
    const buf = await readBody(req, 6 << 20); const ext = sniff(buf);
    const kind = req.headers['x-kind'] === 'photo' ? 'photo' : 'doc';
    if (!ext || (kind === 'photo' && ext === 'pdf')) return send(res, 400, { error: kind === 'photo' ? 'Photos must be JPG, PNG or WEBP.' : 'Documents must be PDF, JPG, PNG or WEBP.' });
    await fsp.mkdir(PENDING, { recursive: true, mode: 0o700 });
    const token = crypto.randomBytes(8).toString('hex') + '.' + ext;
    await fsp.writeFile(path.join(PENDING, token), buf, { mode: 0o600 });
    return send(res, 200, { token });
  }
  // ---- public: the full registration ----
  // nurse registrations from the website that have no profile yet (shown on the Nurses page, not in the Leads inbox)
  const pendingList = () => {
    const byId = new Map(getLeads().map((l) => [l.id, l]));
    const pending = Object.entries(regs).filter(([id, r]) => byId.has(id) && !(r.nurse && find(r.nurse)))
      .map(([id, r]) => ({ id, at: r.at, name: r.profile.name, city: r.profile.city, title: r.profile.title, specs: r.profile.specs.length, photos: r.photos.length, docs: r.docs.length, status: byId.get(id).status }));
    const done = new Set(Object.values(priv).map((p) => (/website (?:lead|registration) ([a-f0-9]{12})/.exec(p.notes || '') || [])[1]).filter(Boolean));
    for (const l of getLeads()) {
      if (!['register', 'cv'].includes(l.kind) || regs[l.id] || (l.nurse && find(l.nurse)) || done.has(l.id)) continue;
      const f = l.fields || {};
      pending.push({ id: l.id, at: l.at, name: f.name || 'No name', city: f.city || '', title: f.qualification || (l.kind === 'cv' ? 'CV' : ''), short: true, photos: 0, docs: 0, status: l.status });
    }
    return pending.sort((x, y) => y.at - x.at);
  };
  async function publicRegister(req, res) {
    if (limited('reg:' + ipOf(req), 5, 60 * 60e3)) return send(res, 429, { error: 'Too many registrations from this connection. Please try again later.' });
    const b = await readJsonBody(req, 96 << 10);
    const trap = !!b.website; // hidden field: only flagged, a real nurse's browser may autofill it
    const n = cleanNurse({ ...(b.profile || {}), published: false, reviews: [], stats: {}, checks: {}, photos: [] }, { id: '', num: 0, created: Date.now() });
    const pv = cleanPrivate(b.private || {});
    if (pv.dob) n.birthYear = +pv.dob.slice(0, 4);
    const photos = [...new Set((b.photos || []).filter((t) => tokRe.test(t) && !t.endsWith('.pdf')))].slice(0, 8);
    const docs = (b.docs || []).filter((d) => d && tokRe.test(d.token)).slice(0, 15).map((d) => ({ token: d.token, type: DOC_TYPES.includes(d.type) ? d.type : 'Other', name: plain(d.name, 80) }));
    if (pv.phone && b.password !== undefined) { const pwErr = portal.registerProblem(pv.phone, b.password); if (pwErr) return send(res, 400, { error: pwErr }); }
    const miss = [];
    if (!n.name) miss.push('full name'); if (!pv.phone) miss.push('phone number'); if (!n.gender) miss.push('gender'); if (!n.city) miss.push('city'); if (!n.title) miss.push('professional title');
    if (!pv.cnic) miss.push('CNIC number'); if (!n.specs.length) miss.push('at least one specialization'); if (photos.length < MIN_PHOTOS) miss.push(`${MIN_PHOTOS} photos`); if (!b.consent) miss.push('your consent');
    if (miss.length) return send(res, 400, { error: 'Please add: ' + miss.join(', ') + '.' });
    for (const t of [...photos, ...docs.map((d) => d.token)]) if (!fs.existsSync(path.join(PENDING, t))) return send(res, 400, { error: 'An upload expired. Please upload the files again.' });
    const id = crypto.randomBytes(6).toString('hex');
    const dir = path.join(REG_DIR, id); await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
    for (const t of [...photos, ...docs.map((d) => d.token)]) await fsp.rename(path.join(PENDING, t), path.join(dir, t));
    const { id: _i, num: _n, slug: _s, published: _p, reviews: _r, stats: _st, checks: _c, photos: _ph, created: _cr, updated: _u, ...profile } = n;
    regs[id] = { at: Date.now(), profile, private: pv, photos, docs, nurse: '' };
    saveRegs();
    if (b.password) portal.createForReg(id, pv.phone, b.password);
    const deg = n.degrees[0];
    addLead({ id, at: Date.now(), kind: 'register', status: 'new', page: plain(b.page, 300) || '/for-nurses/', device: deviceOf(req.headers['user-agent']), note: trap ? 'Hidden spam field was filled. Check before calling.' : '', reg: true,
      fields: { name: n.name, phone: pv.phone, ...(pv.email ? { email: pv.email } : {}), city: n.city, qualification: deg ? deg.degree : '', experience: n.experience != null ? String(n.experience) : '', registration: n.pnmcNo, notes: `Full registration: ${n.title}, ${photos.length} photos, ${docs.length} document${docs.length === 1 ? '' : 's'}. Specializations: ${n.specs.map((k) => (SPECIALIZATIONS.find((x) => x[0] === k) || [, k])[1]).join(', ')}.` } });
    return send(res, 200, { ok: true, ref: 'R-' + id.slice(0, 6).toUpperCase() });
  }
  const dropLead = async (leadId) => { portal.dropReg(leadId); if (regs[leadId]) { delete regs[leadId]; saveRegs(); await fsp.rm(path.join(REG_DIR, leadId), { recursive: true, force: true }); } };

  return { handle, publicUpload, publicRegister, portal: portal.handlePublic, dropLead, alerts, newRegs: () => pendingList().filter((r) => r.status === 'new').length, count: () => ({ total: nurses.length, live: nurses.filter((n) => n.published && !publishProblems(n).length).length }), canPrivate };
}
