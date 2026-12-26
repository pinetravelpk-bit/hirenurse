// Public nurse profiles. Data comes from nurses-public.json, written by the admin panel (admin/nurses.mjs)
// with published profiles and public fields only. Phone numbers, WhatsApp, CNIC, address, social media,
// bank details and documents never reach this file, so they can never appear on the website.
import QRCode from 'qrcode';
import { ov } from './overrides.mjs';
import { site, abs } from './site.mjs';
import { SPECIALIZATIONS, SKILLS, CHECKS, RATING_KEYS, NURSE_CITIES, labelOf, MIN_PHOTOS } from './nurse-fields.mjs';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const okPhoto = (u) => /^\/media\/[\w-]+\.(webp|png|jpg)$/.test(String(u || '')) || /^\/api\/admin\/registrations\/[a-f0-9]{12}\/file\/[a-f0-9]{16}\.(webp|png|jpg)$/.test(String(u || ''));
const whyOut = (n) => !n ? 'empty entry' : !/^HN-N-\d{4,6}$/.test(n.id) ? 'bad id' : !/^[a-z0-9-]+$/.test(n.slug || '') ? 'bad slug' : !n.name ? 'no name' : (n.photos || []).filter(okPhoto).length < MIN_PHOTOS ? `only ${(n.photos || []).filter(okPhoto).length} usable photos (${(n.photos || []).join(' ')})` : '';
const ALL_NURSES = Array.isArray(ov.nurses) ? ov.nurses : [];
export const nurseList = ALL_NURSES.filter((n) => !whyOut(n)).map((n) => ({ areas: [], languages: [], specs: [], skills: [], otherSkills: [], degrees: [], certs: [], training: [], jobs: [], reviews: [], checks: {}, stats: {}, lifeSupport: {}, intro: '', ...n, avail: { shifts: [], timings: [], employment: [], locations: [], ...(n.avail || {}) } }));
if (!globalThis.__hnNurseLog) { globalThis.__hnNurseLog = 1; console.log(`[nurses] ${ALL_NURSES.length} in nurses-public.json, ${nurseList.length} shown` + ALL_NURSES.filter(whyOut).map((n) => `; left out ${n?.id || '?'}: ${whyOut(n)}`).join('')); }
export const findNurse = (slug) => nurseList.find((n) => n.slug === slug);
export const nursePaths = nurseList.map((n) => ['nurses', n.slug]);
export const nurseUrl = (n) => `/nurses/${n.slug}/`;

const YEAR = new Date().getFullYear();
const ageOf = (n) => (n.birthYear ? YEAR - n.birthYear : null);
const fmtPkr = (v) => 'PKR ' + Number(v).toLocaleString('en-US');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtMonth = (m) => (m ? `${MONTHS[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}` : '');
const fmtDate = (d) => (d ? `${+d.slice(8, 10)} ${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : '');
const span = (from, to) => {
  if (!from) return '';
  const end = to ? new Date(to + '-01') : new Date();
  const m = Math.max(1, (end.getFullYear() - +from.slice(0, 4)) * 12 + end.getMonth() + 1 - +from.slice(5, 7) + (to ? 1 : 0));
  const y = Math.floor(m / 12), r = m % 12;
  return [y && `${y} yr${y > 1 ? 's' : ''}`, r && `${r} mo`].filter(Boolean).join(' ');
};
const avg = (list, k) => { const v = list.map((r) => r[k]).filter((x) => x); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null; };
export const ratingOf = (n) => { const r = n.reviews || []; return r.length ? { value: avg(r, 'overall'), count: r.length } : null; };
const checksDone = (n) => CHECKS.filter(([k]) => n.checks?.[k]).length;
const pnmcState = (n) => { if (!n.hasPnmc) return ''; if (!n.pnmcExpiry) return 'listed'; return new Date(n.pnmcExpiry) < new Date() ? 'expired' : 'valid'; };
const stars = (v) => `<span class="np-stars" aria-label="${v} out of 5"><span style="width:${(v / 5) * 100}%"></span></span>`;
const specLabel = (k) => labelOf(SPECIALIZATIONS, k);
const firstName = (n) => n.name.split(' ')[0];
const clipWords = (t, max) => (t.length <= max ? t : t.slice(0, t.lastIndexOf(' ', max - 1)).replace(/[,.:;]$/, '') + '.');
const video = (n) => (n.video && /^[\w-]{11}$/.test(n.video) ? n.video : '');

// QR code as inline SVG, made at build time (no outside service)
function qrSvg(text) {
  const q = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const s = q.modules.size, d = q.modules.data; let p = '';
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (d[y * s + x]) p += `M${x + 2} ${y + 2}h1v1h-1z`;
  return `<svg class="np-qr" viewBox="0 0 ${s + 4} ${s + 4}" role="img" aria-label="QR code for this profile" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${p}" fill="#06293f"/></svg>`;
}

const hidden = (n) => `<input class="hp" type="text" name="hn_trap" tabindex="-1" autocomplete="off" aria-hidden="true"><input type="hidden" name="nurse" value="${esc(n ? `${n.id} ${n.name}` : '')}">`;
const formAttrs = (kind) => `class="form np-form" data-form="${kind}"${site.whatsapp ? ` data-whatsapp="${site.whatsapp}"` : ''}`;
const who = () => `<div class="np-2"><label>Your name<input name="name" required autocomplete="name"></label><label>Phone or WhatsApp<input name="phone" type="tel" required autocomplete="tel" pattern="[+0-9 ()-]{7,20}" placeholder="03XX XXXXXXX"></label></div>`;
const cityPick = (city) => `<label>City<select name="city" required>${[...NURSE_CITIES, 'Other'].map((c) => `<option${c === city ? ' selected' : ''}>${c}</option>`).join('')}</select></label>`;
const opts = (l) => l.map((x) => `<option>${esc(x)}</option>`).join('');
const send = (label, I) => `<button class="btn primary" type="submit">${label} ${I('arrow')}</button><p class="form-result" role="status"></p>`;

export function nurseForms(n, I) {
  const forms = [
    ['book', 'Book', `<form ${formAttrs('hire')}>${hidden(n)}${who()}<div class="np-2">${cityPick(n?.city)}<label>Area<input name="area" placeholder="e.g. DHA, Gulberg"></label></div><div class="np-2"><label>Shift<select name="schedule">${opts(['8-hour day shift', '8-hour night shift', '12-hour day shift', '12-hour night shift', '24-hour live-in care', 'Not sure yet'])}</select></label><label>Start date<input name="start" type="date"></label></div><div class="np-2"><label>For how long<select name="duration">${opts(['A few days', '1 to 2 weeks', '1 month', '3 months or more', 'Not sure yet'])}</select></label><label>Type of care<select name="service">${opts((n ? n.specs.map(specLabel) : SPECIALIZATIONS.map((s) => s[1])).concat('Other'))}</select></label></div><label>Patient needs (general, no medical records)<textarea name="notes" rows="2"></textarea></label>${send('Request this booking', I)}</form>`],
    ['interview', 'Interview', `<form ${formAttrs('interview')}>${hidden(n)}${who()}<div class="np-2"><label>Preferred date<input name="date" type="date" required></label><label>Preferred time<select name="time">${opts(['Morning (10am to 12pm)', 'Afternoon (12pm to 4pm)', 'Evening (4pm to 8pm)'])}</select></label></div><label>How<select name="mode">${opts(['Video call', 'Phone call', 'In person at the patient home'])}</select></label><label>Questions you want to ask (optional)<textarea name="notes" rows="2"></textarea></label>${send('Request an interview', I)}<p class="np-small">Our coordinator confirms the time with you and the nurse. Interviews are arranged through HireNurse.pk, so no personal numbers are exchanged before booking.</p></form>`],
    ['urgent', 'Urgent', `<form ${formAttrs('urgent')}>${hidden(n)}<p class="np-alert">${I('shield')} This is for urgent home nursing, not a medical emergency. For an emergency call <a href="tel:1122">1122</a> or go to the nearest hospital.</p>${who()}<div class="np-2">${cityPick(n?.city)}<label>Needed<select name="urgency">${opts(['Today', 'Within 24 hours', 'Within 2 days'])}</select></label></div><label>Care needed and area<textarea name="notes" rows="2" required></textarea></label>${send('Send urgent request', I)}</form>`],
    ['replace', 'Replacement', `<form ${formAttrs('replacement')}>${hidden(n)}${who()}<label>Current booking or nurse ID<input name="booking" placeholder="e.g. ${esc(n?.id || 'HN-N-0001')}"></label><div class="np-2"><label>Reason<select name="reason">${opts(['Schedule change', 'Care needs changed', 'Communication', 'Punctuality', 'Other'])}</select></label><label>How soon<select name="urgency">${opts(['Within 24 hours', 'Within 3 days', 'This week'])}</select></label></div><label>Details (optional)<textarea name="notes" rows="2"></textarea></label>${send('Request a replacement', I)}</form>`],
  ];
  return `<div class="np-forms glass" data-np-forms><div class="np-ftabs" role="tablist">${forms.map(([k, t], i) => `<button type="button" role="tab" data-np-ftab="${k}" aria-selected="${i === 0}">${t}</button>`).join('')}</div>${forms.map(([k, , f], i) => `<div class="np-fpanel" data-np-fpanel="${k}"${i ? ' hidden' : ''}>${f}</div>`).join('')}</div>`;
}

const feedbackForm = (n, I) => `<details class="np-feedback glass"><summary>${I('plus')} Leave feedback for ${esc(firstName(n))}</summary><form ${formAttrs('feedback')}>${hidden(n)}<p class="np-small">For families who booked ${esc(firstName(n))} through HireNurse.pk. We confirm the booking before a review goes live. Your phone number is never published.</p>${who()}${cityPick(n.city)}<div class="np-rates">${[['overall', 'Overall'], ...RATING_KEYS].map(([k, l]) => `<label>${l}<select name="${k}" required><option value="">Rate</option>${[5, 4, 3, 2, 1].map((v) => `<option value="${v}">${v} star${v > 1 ? 's' : ''}</option>`).join('')}</select></label>`).join('')}</div><label>Your feedback<textarea name="review" rows="3" required></textarea></label><label class="np-check"><input type="checkbox" name="consent" value="Yes, publish with first name and city" required> You may publish this feedback with my first name and city.</label>${send('Send feedback', I)}</form></details>`;

function calendar(n) {
  return `<div class="np-cal" data-np-cal data-blocked="${esc((n.avail?.blocked || []).join(','))}" data-from="${esc(n.avail?.from || '')}"><noscript><p>Ask us for open dates.</p></noscript></div><p class="np-legend"><span class="np-dot ok"></span> Open <span class="np-dot no"></span> Booked or unavailable</p>`;
}

const row = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '');

export function nurseProfile(n, { I, crumbNav, path }) {
  const photos = n.photos.filter(okPhoto);
  const r = ratingOf(n), age = ageOf(n), pst = pnmcState(n), cd = checksDone(n), url = abs(nurseUrl(n));
  const ls = [['firstAid', 'First Aid'], ['bls', 'BLS (Basic Life Support)'], ['acls', 'ACLS (Advanced Cardiac Life Support)']].filter(([k]) => n.lifeSupport?.[k]?.has);
  const a = n.avail || {};
  const rates = [['Hourly', a.hourly], ['Daily (per shift)', a.daily], ['Monthly', a.monthly]].filter(([, v]) => v);
  const head = `<section class="inner-hero dark np-hero"><div class="wrap">${crumbNav(path)}<div class="np-head">
  <div class="np-gallery" data-np-gallery><div class="np-main-photo"><img src="${photos[0]}" alt="${esc(n.name)}, ${esc(n.title)}" width="520" height="520" fetchpriority="high" data-np-main></div><div class="np-thumbs">${photos.map((p, i) => `<button type="button" data-np-thumb="${p}" aria-label="Show photo ${i + 1}"${i ? '' : ' aria-current="true"'}><img src="${p}" alt="" width="84" height="84" loading="lazy"></button>`).join('')}</div></div>
  <div class="np-id"><p class="eyebrow">NURSE PROFILE · ${n.id}</p><h1>${esc(n.name)}</h1><p class="np-role">${esc(n.title)}${n.experience ? ` · ${n.experience} year${n.experience > 1 ? 's' : ''} of experience` : ''}</p>
  <ul class="np-facts"><li>${I('pin')} ${esc(n.city)}</li><li>${I('user')} ${esc(n.gender)}${age ? `, ${age} years` : ''}</li>${n.languages?.length ? `<li>${I('headset')} ${n.languages.map(esc).join(', ')}</li>` : ''}</ul>
  <div class="np-badges">${cd ? `<a href="#verification" class="np-badge ok">${I('shield')} ${cd} of ${CHECKS.length} checks done</a>` : ''}${pst === 'valid' ? `<span class="np-badge ok" data-np-exp="${esc(n.pnmcExpiry)}">${I('award')} PNMC registered</span>` : pst === 'expired' ? '<span class="np-badge warn">PNMC renewal pending</span>' : ''}${a.immediate ? `<span class="np-badge live">${I('clock')} Available now</span>` : a.from ? `<span class="np-badge">${I('calendar')} Available from ${fmtDate(a.from)}</span>` : ''}${r ? `<a href="#reviews" class="np-badge">${stars(r.value)} ${r.value} (${r.count})</a>` : ''}</div>
  <div class="np-actions"><a class="btn primary" href="#book">${I('calendar')} Book ${esc(firstName(n))}</a><button class="btn outline" type="button" data-np-open="interview">${I('headset')} Schedule interview</button></div>
  <div class="np-tools"><button type="button" data-np-short="${n.id}" aria-pressed="false">${I('heart')} <span>Shortlist</span></button><button type="button" data-np-compare="${n.id}" aria-pressed="false">${I('chart')} <span>Compare</span></button><button type="button" data-np-print>${I('clip')} Download CV (PDF)</button><button type="button" data-np-share="${url}">${I('arrow')} Share</button></div></div>
  </div></div></section>`;

  const tabs = [['about', 'About'], ['qualifications', 'Qualifications'], ['specializations', 'Specializations'], ['skills', 'Skills'], ['experience', 'Experience'], ['verification', 'Verification'], ['availability', 'Availability'], ['reviews', 'Reviews']];
  const nav = `<nav class="np-tabs" aria-label="Profile sections"><div class="wrap">${tabs.map(([k, t]) => `<a href="#${k}">${t}</a>`).join('')}<a href="#book" class="np-tab-book">Book</a></div></nav>`;

  const about = `<section class="np-card glass" id="about"><h2>About ${esc(firstName(n))}</h2>${n.intro.split(/\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('')}
  ${video(n) ? `<div class="np-video"><button type="button" data-np-video="${video(n)}" aria-label="Play video introduction"><img src="https://i.ytimg.com/vi/${video(n)}/hqdefault.jpg" alt="Video introduction by ${esc(n.name)}" loading="lazy" width="480" height="360"><span>${I('arrow')} Watch video introduction</span></button></div>` : ''}
  <dl class="np-dl">${row('Nurse ID', n.id)}${row('Gender', esc(n.gender))}${row('Age', age ? `${age} years` : '')}${row('City', esc(n.city))}${row('Service areas', (n.areas || []).map(esc).join(', '))}${row('Languages', (n.languages || []).map(esc).join(', '))}${row('Experience', n.experience ? `${n.experience} year${n.experience > 1 ? 's' : ''}` : '')}</dl></section>`;

  const qual = `<section class="np-card glass" id="qualifications"><h2>Professional qualifications</h2>
  ${n.degrees?.length ? `<h3>Education</h3><ul class="np-list">${n.degrees.map((d) => `<li><strong>${esc(d.degree)}</strong>${d.institute ? `, ${esc(d.institute)}` : ''}${d.year ? ` <span>(${d.year})</span>` : ''}</li>`).join('')}</ul>` : ''}
  ${n.hasPnmc ? `<h3>PNMC registration</h3><dl class="np-dl">${row('Registration number', /\d/.test(n.pnmcNo || '') ? esc(n.pnmcNo) : n.checks?.pnmc ? 'Checked by our team, shared on request' : 'To be confirmed')}${row('Valid until', n.pnmcExpiry ? `<span data-np-exp="${esc(n.pnmcExpiry)}">${fmtDate(n.pnmcExpiry)}</span>` : '')}${row('Status', n.checks?.pnmc ? `Verified by HireNurse.pk on ${fmtDate(n.checks.pnmc)}` : 'Verification in progress')}</dl>` : ''}
  ${ls.length ? `<h3>First Aid, BLS and ACLS</h3><ul class="np-chips">${ls.map(([k, l]) => `<li>${I('check')} ${l}${n.lifeSupport[k].valid ? `, valid until ${fmtMonth(n.lifeSupport[k].valid)}` : ''}</li>`).join('')}</ul>` : ''}
  ${n.certs?.length ? `<h3>Professional certifications</h3><ul class="np-list">${n.certs.map((c) => `<li><strong>${esc(c.name)}</strong>${c.issuer ? `, ${esc(c.issuer)}` : ''}${c.year ? ` <span>(${c.year})</span>` : ''}</li>`).join('')}</ul>` : ''}
  ${n.training?.length ? `<h3>Specialized training</h3><ul class="np-list">${n.training.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</section>`;

  const specs = `<section class="np-card glass" id="specializations"><h2>Nursing specializations</h2><ul class="np-spec">${n.specs.map((k) => { const s = SPECIALIZATIONS.find((x) => x[0] === k); return s ? `<li>${s[2] ? `<a href="${s[2]}">${I('heart')} ${s[1]}</a>` : `<span>${I('heart')} ${s[1]}</span>`}</li>` : ''; }).join('')}</ul></section>`;

  const skillList = [...(n.skills || []).map((k) => labelOf(SKILLS, k)), ...(n.otherSkills || [])];
  const skills = skillList.length ? `<section class="np-card glass" id="skills"><h2>Clinical skills</h2><ul class="np-skills">${skillList.map((s) => `<li>${I('check')} ${esc(s)}</li>`).join('')}</ul><p class="np-small">Skills are listed by the nurse and checked during the interview. Tasks such as IV cannulation or ventilator care are carried out only on a doctor&#39;s written instructions.</p></section>` : '';

  const jobs = `<section class="np-card glass" id="experience"><h2>Employment history</h2>${n.jobs?.length ? `<ol class="np-timeline">${n.jobs.map((j) => `<li><h3>${esc(j.designation || 'Nurse')}</h3><p class="np-org">${esc(j.org)}${j.type ? ` <span class="np-tag">${esc(j.type)}</span>` : ''}</p><p class="np-meta">${[j.department && `${esc(j.department)} department`, j.city && esc(j.city), j.from && `${fmtMonth(j.from)} to ${j.to ? fmtMonth(j.to) : 'present'} (${span(j.from, j.to)})`].filter(Boolean).join(' · ')}</p></li>`).join('')}</ol>` : '<p>Employment history is shared on request.</p>'}
  <p class="np-refs">${I('users')} ${n.refsVerified ? `${n.refsVerified} professional reference${n.refsVerified > 1 ? 's' : ''} verified by our team` : 'References are checked before placement'}. Reference contact details stay private.</p><p class="np-small">Past employers are listed from the nurse&#39;s own record and experience letters. HireNurse.pk is not affiliated with these hospitals or companies.</p></section>`;

  const ver = `<section class="np-card glass" id="verification"><h2>Verification and background checks</h2><div class="np-ver"><ul class="np-checks">${CHECKS.map(([k, l]) => `<li class="${n.checks?.[k] ? 'done' : 'todo'}">${n.checks?.[k] ? I('check') : I('clock')}<span><strong>${l.replace(/ (verified|completed)$/, '')}</strong><small>${n.checks?.[k] ? `${/completed$/.test(l) ? 'Completed' : 'Verified'} ${fmtDate(n.checks[k])}` : 'Not yet completed'}</small></span></li>`).join('')}</ul>
  <div class="np-qrbox">${qrSvg(url + '#verification')}<p><strong>${n.id}</strong><br>Scan to open this profile on hirenurse.pk and check that the record matches the nurse who arrives.</p></div></div>
  <p class="np-small">Checks are done by the HireNurse.pk team from original documents. Copies of the CNIC, degrees and other documents are kept private and are never published. Profile last updated ${fmtDate(new Date(n.updated || Date.now()).toISOString().slice(0, 10))}.</p></section>`;

  const avail = `<section class="np-card glass" id="availability"><h2>Availability and charges</h2><dl class="np-dl">${row('Joining', a.immediate ? 'Available for immediate joining' : a.from ? `From ${fmtDate(a.from)}` : 'Ask for dates')}${row('Work type', (a.employment || []).join(', '))}${row('Shifts', (a.shifts || []).join(', '))}${row('Day or night', (a.timings || []).join(', '))}${row('Preferred locations', (a.locations || []).map(esc).join(', '))}</dl>
  ${(a.shifts || []).includes('24-hour live-in care') ? '<p class="np-note">24-hour live-in care includes rest breaks, a sleeping space and relief arrangements agreed with the family before the booking starts.</p>' : ''}
  ${rates.length ? `<div class="np-rates-box">${rates.map(([k, v]) => `<div><small>${k}</small><strong>from ${fmtPkr(v)}</strong></div>`).join('')}</div><p class="np-small">Indicative charges. The final quote depends on the shift, the patient&#39;s needs and the area, and is confirmed in writing before care starts.</p>` : ''}${a.note ? `<p>${esc(a.note)}</p>` : ''}
  <h3 class="np-cal-h">Availability calendar</h3>${calendar(n)}</section>`;

  const rv = n.reviews || [];
  const reviews = `<section class="np-card glass" id="reviews"><h2>Reviews and performance</h2>${rv.length ? `<div class="np-score"><div class="np-big"><strong>${r.value}</strong>${stars(r.value)}<small>${r.count} verified review${r.count > 1 ? 's' : ''}</small></div><ul class="np-bars">${RATING_KEYS.map(([k, l]) => { const v = avg(rv, k); return v ? `<li><span>${l}</span><i><b style="width:${(v / 5) * 100}%"></b></i><em>${v}</em></li>` : ''; }).join('')}</ul></div>` : `<p>No reviews published yet. Reviews appear here only after a family that booked ${esc(firstName(n))} sends feedback and our team confirms the booking.</p>`}
  ${n.stats?.assignments || n.stats?.repeat ? `<div class="np-rates-box">${n.stats.assignments ? `<div><small>Completed assignments</small><strong>${n.stats.assignments}</strong></div>` : ''}${n.stats.repeat ? `<div><small>Repeat bookings</small><strong>${n.stats.repeat}</strong></div>` : ''}</div>` : ''}
  ${rv.length ? `<div class="np-reviews">${rv.map((x) => `<article class="np-review"><div>${stars(x.overall)} <strong>${esc(x.name)}</strong>${x.city ? `, ${esc(x.city)}` : ''}${x.date ? ` <time datetime="${x.date}">${fmtDate(x.date)}</time>` : ''}</div>${x.text ? `<p>${esc(x.text)}</p>` : ''}</article>`).join('')}</div>` : ''}
  ${feedbackForm(n, I)}</section>`;

  const book = `<section class="np-card np-book" id="book"><h2>Book ${esc(firstName(n))} or ask a question</h2><p>Send a booking, interview, urgent or replacement request. A coordinator calls you back, confirms ${esc(firstName(n))}&#39;s availability and shares a written quote. Nurse phone numbers and personal details are not shared publicly; everything is arranged through HireNurse.pk.</p>${nurseForms(n, I)}</section>`;

  const side = `<aside class="np-side"><div class="glass np-sidecard"><p class="eyebrow">QUICK FACTS</p><ul>${[a.immediate ? 'Available now' : a.from ? `Available from ${fmtDate(a.from)}` : '', (a.shifts || []).join(', '), rates[0] ? `${rates[0][0]} from ${fmtPkr(rates[0][1])}` : '', `${cd} of ${CHECKS.length} checks done`].filter(Boolean).map((x) => `<li>${I('check')} ${x}</li>`).join('')}</ul><a class="btn primary" href="#book">Book ${esc(firstName(n))}</a><button class="btn outline" type="button" data-np-open="urgent">Need a nurse today?</button><p class="np-small">${I('shield')} Not an emergency service. In an emergency call <a href="tel:1122">1122</a>.</p></div></aside>`;

  return `${head}${nav}<section class="section inner-content np-page"><div class="wrap np-body"><div class="np-mainc">${about}${qual}${specs}${skills}${jobs}${ver}${avail}${reviews}${book}<p class="np-back"><a href="/nurses/#profiles">${I('arrow')} See all nurse profiles</a></p></div>${side}</div></section>${compareTray(I)}`;
}

const compareTray = (I) => `<div class="np-tray" data-np-tray hidden><a href="/nurses/?list=short#profiles" data-np-tray-short>${I('heart')} Shortlist <b>0</b></a><a href="/nurses/#compare" data-np-tray-compare>${I('chart')} Compare <b>0</b></a></div>`;

// Compact data the directory script uses for filters, matching and compare
const cardData = (n) => ({ id: n.id, slug: n.slug, name: n.name, title: n.title, gender: n.gender, city: n.city, areas: n.areas || [], photo: n.photos.find(okPhoto), exp: n.experience || 0, age: ageOf(n), langs: n.languages || [], specs: n.specs || [], skills: (n.skills || []).map((k) => labelOf(SKILLS, k)), shifts: n.avail?.shifts || [], timings: n.avail?.timings || [], now: !!n.avail?.immediate, from: n.avail?.from || '', hourly: n.avail?.hourly || 0, daily: n.avail?.daily || 0, monthly: n.avail?.monthly || 0, checks: checksDone(n), pnmc: pnmcState(n), edu: (n.degrees || []).map((d) => d.degree), rating: ratingOf(n), assignments: n.stats?.assignments || 0 });

const nurseCard = (n, I) => {
  const r = ratingOf(n), a = n.avail || {};
  return `<article class="np-cardx glass" data-np-card="${n.id}"><a class="np-cimg" href="${nurseUrl(n)}"><img src="${n.photos.find(okPhoto)}" alt="${esc(n.name)}" width="300" height="300" loading="lazy">${a.immediate ? '<span class="np-live">Available now</span>' : ''}</a><div class="np-cbody"><p class="np-cid">${n.id}</p><h3><a href="${nurseUrl(n)}">${esc(n.name)}</a></h3><p class="np-crole">${esc(n.title)}${n.experience ? ` · ${n.experience} yrs` : ''}</p><p class="np-cmeta">${I('pin')} ${esc(n.city)} · ${esc(n.gender)}${r ? ` · ${stars(r.value)} ${r.value}` : ''}</p><ul class="np-ctags">${n.specs.slice(0, 3).map((k) => `<li>${specLabel(k)}</li>`).join('')}</ul><p class="np-cver">${I('shield')} ${checksDone(n) ? `${checksDone(n)} of ${CHECKS.length} checks done` : 'Checks in progress'}</p><p class="np-match" data-np-why hidden></p><div class="np-cact"><a class="btn primary sm" href="${nurseUrl(n)}">View profile</a><button type="button" class="np-ic" data-np-short="${n.id}" aria-pressed="false" aria-label="Shortlist ${esc(n.name)}">${I('heart')}</button><label class="np-cmp"><input type="checkbox" data-np-compare-box="${n.id}"> Compare</label></div></div></article>`;
};

export function nurseDirectory(I) {
  if (!nurseList.length) return '';
  const specsUsed = SPECIALIZATIONS.filter(([k]) => nurseList.some((n) => n.specs.includes(k)));
  const citiesUsed = NURSE_CITIES.filter((c) => nurseList.some((n) => n.city === c));
  const sel = (name, label, list) => `<label>${label}<select name="${name}"><option value="">Any</option>${list.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
  return `<section class="np-dir" id="profiles" data-np-dir><div class="np-dir-head"><div><p class="eyebrow">NURSE PROFILES</p><h2>Browse verified nurse profiles</h2><p>${nurseList.length} nurse profile${nurseList.length > 1 ? 's' : ''} with qualifications, checks and availability. Contact details stay private: every booking and interview is arranged through HireNurse.pk.</p></div></div>
  <form class="np-match-form glass" data-np-matcher><p class="eyebrow">SMART MATCH</p><h3>Find the best match in 20 seconds</h3><div class="np-mgrid">${sel('spec', 'Care needed', specsUsed.map(([k, l]) => [k, l]))}${sel('city', 'City', citiesUsed.map((c) => [c, c]))}${sel('gender', 'Nurse preference', [['Female', 'Female nurse'], ['Male', 'Male nurse']])}${sel('shift', 'Shift', [['8-hour shift', '8 hours'], ['12-hour shift', '12 hours'], ['24-hour live-in care', '24-hour live-in']])}${sel('timing', 'Day or night', [['Day shift', 'Day'], ['Night shift', 'Night']])}<label>Start<select name="when"><option value="">Any time</option><option value="now">Immediately</option></select></label></div><button class="btn primary" type="submit">${I('search')} Show best matches</button><p class="np-small">Matching scores each profile on care type, city, your preference, shift and availability. A coordinator confirms the final choice with you by phone.</p></form>
  <div class="np-filters" data-np-filters><input type="search" name="q" placeholder="Search by name, ID, skill or area" aria-label="Search nurse profiles">${sel('city', 'City', citiesUsed.map((c) => [c, c]))}${sel('gender', 'Gender', [['Female', 'Female'], ['Male', 'Male']])}${sel('spec', 'Specialization', specsUsed.map(([k, l]) => [k, l]))}${sel('shift', 'Shift', [['8-hour shift', '8 hours'], ['12-hour shift', '12 hours'], ['24-hour live-in care', '24-hour live-in'], ['Night shift', 'Night shift']])}<label class="np-check"><input type="checkbox" name="now"> Available now</label><label class="np-check"><input type="checkbox" name="short"> My shortlist</label></div>
  <p class="np-count" data-np-count role="status"></p><div class="np-grid">${nurseList.map((n) => nurseCard(n, I)).join('')}</div>
  <section class="np-compare glass" id="compare" data-np-comparebox hidden><div class="np-dir-head"><h2>Compare nurses</h2><button type="button" class="btn outline sm" data-np-clear>Clear</button></div><div class="np-ctable" data-np-ctable></div></section>
  <div class="np-urgent glass"><div><h3>Need a nurse today?</h3><p>Send an urgent request and a coordinator calls you back. Not for medical emergencies: call <a href="tel:1122">1122</a>.</p></div><button class="btn primary" type="button" data-np-open="urgent">Urgent nurse request</button></div>
  <script type="application/json" id="np-data">${JSON.stringify(nurseList.map(cardData)).replaceAll('<', '\\u003c')}</script><script type="application/json" id="np-specs">${JSON.stringify(Object.fromEntries(SPECIALIZATIONS.map(([k, l]) => [k, l])))}</script></section>${compareTray(I)}`;
}

// Small cards of listed nurses for the home page and city pages (only nurses the team approved)
const miniCard = (n, I) => `<article class="np-cardx np-mini glass"><a class="np-cimg" href="${nurseUrl(n)}"><img src="${n.photos.find(okPhoto)}" alt="${esc(n.name)}" width="300" height="300" loading="lazy">${n.avail?.immediate ? '<span class="np-live">Available now</span>' : ''}</a><div class="np-cbody"><p class="np-cid">${n.id}</p><h3><a href="${nurseUrl(n)}">${esc(n.name)}</a></h3><p class="np-crole">${esc(n.title)}${n.experience ? ` · ${n.experience} yrs` : ''}</p><p class="np-cmeta">${I('pin')} ${esc(n.city)}</p><ul class="np-ctags">${n.specs.slice(0, 2).map((k) => `<li>${specLabel(k)}</li>`).join('')}</ul><p class="np-cver">${I('shield')} ${checksDone(n) ? `${checksDone(n)} of ${CHECKS.length} checks done` : 'Checks in progress'}</p><a class="btn primary sm" href="${nurseUrl(n)}">View profile</a></div></article>`;
const order = (a, b) => (b.avail?.immediate ? 1 : 0) - (a.avail?.immediate ? 1 : 0) || checksDone(b) - checksDone(a) || (b.updated || 0) - (a.updated || 0);
export function nurseStrip(I, { city = '', max = 8 } = {}) {
  const list = nurseList.filter((n) => !city || n.city === city).sort(order);
  if (!list.length) return '';
  const where = city ? ` in ${esc(city)}` : '';
  return `<section class="section np-strip-sec" id="nurses-listed"><div class="wrap"><div class="np-strip-head"><div><p class="eyebrow">NURSE MARKETPLACE</p><h2>Nurses${where} you can book</h2><p>${list.length} listed nurse${list.length > 1 ? 's' : ''}${where}. See qualifications, checks and availability, then book an interview. Phone numbers stay private; every booking goes through HireNurse.pk.</p></div><a class="btn outline" href="/nurses/#profiles">${city ? 'See all nurses' : 'Browse all nurses'} ${I('arrow')}</a></div>
  <div class="np-strip">${list.slice(0, max).map((n) => miniCard(n, I)).join('')}</div></div></section>`;
}

// /nurses/ page when no nurse is listed yet: say so plainly and offer the two next steps
export const marketEmpty = (I) => `<section class="np-empty glass" id="profiles"><p class="eyebrow">NURSE MARKETPLACE</p><h2>Nurse profiles are being checked</h2><p>We list a nurse only after our team has spoken to her and checked her CNIC and qualifications, so new profiles appear here as checks finish. You do not need to wait: tell us who you need and we share matched profiles with you on WhatsApp.</p><div class="cta-actions"><button class="btn primary" type="button" data-action="hire">${I('search')} Tell us who you need</button><a class="btn outline" href="/for-nurses/#register">I am a nurse: get listed</a></div></section>`;

// Dialog used by "Schedule interview" and "Need a nurse today?" buttons
export const nurseDialog = (n, I) => `<dialog class="np-dialog" data-np-dialog aria-label="Request"><div class="dialog-head"><h2 data-np-dtitle>Request</h2><button type="button" data-np-dclose aria-label="Close dialog">${I('close')}</button></div>${nurseForms(n, I)}</dialog>`;

// SEO for profile pages
export function nurseMeta(n) {
  const yrs = n.experience ? `${n.experience} years of experience. ` : '';
  const specs = n.specs.slice(0, 3).map(specLabel).join(', ');
  return {
    title: `${n.name}, ${n.title} in ${n.city}`,
    description: clipWords(`${n.title} in ${n.city}, ${yrs}${specs}. Nurse ID ${n.id}: see checks, availability and charges, then book.`, 158),
    keywords: [`${n.title.toLowerCase()} ${n.city}`, `nurse in ${n.city}`, ...n.specs.slice(0, 4).map((k) => `${specLabel(k).toLowerCase()} nurse ${n.city}`), 'verified nurse profile', 'hire a nurse Pakistan'],
    image: abs(n.photos.find(okPhoto)),
  };
}

export function nurseJsonLd(n) {
  const url = abs(nurseUrl(n));
  return {
    '@type': 'ProfilePage', '@id': url + '#page', url, name: `${n.name}, ${n.title}`, dateModified: new Date(n.updated || Date.now()).toISOString(), isPartOf: { '@id': abs('/') + '#website' },
    mainEntity: {
      '@type': 'Person', '@id': url + '#person', name: n.name, jobTitle: n.title, gender: n.gender, image: n.photos.filter(okPhoto).map((p) => abs(p)), description: n.intro.slice(0, 300), identifier: n.id,
      knowsLanguage: n.languages, knowsAbout: n.specs.map(specLabel).concat((n.skills || []).map((k) => labelOf(SKILLS, k))),
      hasOccupation: { '@type': 'Occupation', name: n.title, occupationLocation: { '@type': 'City', name: n.city }, ...(n.experience ? { experienceRequirements: `${n.experience} years` } : {}) },
      alumniOf: (n.degrees || []).filter((d) => d.institute).map((d) => ({ '@type': 'EducationalOrganization', name: d.institute })),
      hasCredential: [...(n.degrees || []).map((d) => ({ '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: d.degree })), ...(n.hasPnmc && n.checks?.pnmc ? [{ '@type': 'EducationalOccupationalCredential', credentialCategory: 'license', name: 'PNMC nursing registration', recognizedBy: { '@type': 'Organization', name: 'Pakistan Nursing and Midwifery Council' }, ...(n.pnmcExpiry ? { validUntil: n.pnmcExpiry } : {}) }] : [])],
      ...(video(n) ? { subjectOf: { '@type': 'VideoObject', name: `Video introduction by ${n.name}`, embedUrl: `https://www.youtube-nocookie.com/embed/${video(n)}`, thumbnailUrl: `https://i.ytimg.com/vi/${video(n)}/hqdefault.jpg`, uploadDate: new Date(n.updated || Date.now()).toISOString().slice(0, 10), description: `Video introduction by ${n.name}` } } : {}),
    },
  };
}
