// "Register as a Nurse" form on /for-nurses/. It asks for the same details a nurse profile shows,
// plus the private details only the admin panel sees. Sent to /api/register (admin/nurses.mjs).
import { SPECIALIZATIONS, SKILLS, DEGREES, TITLES, EMPLOYMENT, SHIFTS, TIMINGS, ORG_TYPES, LANGS, NURSE_CITIES, MIN_PHOTOS, REG_DOCS } from './nurse-fields.mjs';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const opt = (l, ph = 'Choose') => `<option value="">${ph}</option>` + l.map((x) => `<option>${esc(x)}</option>`).join('');
const req = '<b class="nr-req" aria-hidden="true">*</b>';
const L = (label, attrs) => `<span class="nr-l">${label}${/required/.test(attrs) ? req : ''}</span>`;
const f = (name, label, attrs = '', help = '') => `<label>${L(label, attrs)}<input name="${name}" ${attrs}>${help ? `<small>${help}</small>` : ''}</label>`;
const s = (name, label, list, attrs = '') => `<label>${L(label, attrs)}<select name="${name}" ${attrs}>${opt(list)}</select></label>`;
const t = (name, label, attrs = '', help = '') => `<label class="nr-wide">${L(label, attrs)}<textarea name="${name}" rows="3" ${attrs}></textarea>${help ? `<small>${help}</small>` : ''}</label>`;
const checks = (name, list, cls = '') => `<div class="nr-chips ${cls}">${list.map((x) => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<label><input type="checkbox" name="${name}" value="${esc(v)}"> <span>${esc(l)}</span></label>`; }).join('')}</div>`;
const lock = (I) => `<span class="nr-lock">${I('shield')} Private: only our team sees this</span>`;

export function registerWizard(I) {
  const steps = [
    ['Personal', `<h3>Personal information</h3><p class="nr-help">Your name, photo, city and languages appear on your public profile. Your phone, CNIC, date of birth and address are kept private.</p>
     <div class="nr-grid">${f('p.name', 'Full name', 'required autocomplete="name" maxlength="80"')}${s('p.gender', 'Gender', ['Female', 'Male'], 'required')}${s('p.city', 'City', NURSE_CITIES, 'required')}${f('p.areas', 'Areas you can work in', 'placeholder="e.g. DHA, Gulberg, Johar Town"', 'Separate with commas')}</div>
     <p class="nr-sub">Languages you speak</p>${checks('p.languages', LANGS)}
     <h3>Contact and identity ${lock(I)}</h3><div class="nr-grid">${f('v.phone', 'Mobile number', 'required type="tel" autocomplete="tel" pattern="\\+?[0-9][0-9 \\-]{6,19}" placeholder="03XX XXXXXXX"')}${f('v.whatsapp', 'WhatsApp number', 'type="tel" pattern="\\+?[0-9][0-9 \\-]{6,19}"')}${f('v.email', 'Email', 'type="email" autocomplete="email"')}${f('v.cnic', 'CNIC number', 'required pattern="[0-9]{5}-?[0-9]{7}-?[0-9]" placeholder="35202-1234567-1"')}${f('v.dob', 'Date of birth', 'type="date"', 'Only your age is shown')}${f('v.city', 'Home town', '')}</div>
     ${t('v.address', 'Complete residential address', 'maxlength="400"')}
     <p class="nr-sub">Emergency contact ${lock(I)}</p><div class="nr-grid">${f('v.emergency.name', 'Name')}${f('v.emergency.relation', 'Relation', 'placeholder="e.g. Father, Husband"')}${f('v.emergency.phone', 'Phone', 'type="tel"')}</div>`],
    ['Qualifications', `<h3>Professional qualifications</h3><div class="nr-grid">${s('p.title', 'Your professional title', TITLES, 'required')}${f('p.experience', 'Total years of experience', 'type="number" min="0" max="60"')}</div>
     <p class="nr-sub">Education</p>${[0, 1].map((i) => `<div class="nr-grid nr-row">${s(`deg${i}.degree`, i ? 'Second qualification (optional)' : 'Highest qualification', DEGREES, i ? '' : 'required')}${f(`deg${i}.institute`, 'Educational institute')}${f(`deg${i}.year`, 'Year completed', 'type="number" min="1970" max="2035"')}</div>`).join('')}
     <p class="nr-sub">PNMC registration</p><div class="nr-grid">${f('p.pnmcNo', 'PNMC registration number', 'maxlength="40"')}${f('p.pnmcExpiry', 'Registration valid until', 'type="date"')}</div>
     <p class="nr-sub">First Aid, BLS and ACLS</p><div class="nr-grid nr-ls">${[['firstAid', 'First Aid'], ['bls', 'BLS'], ['acls', 'ACLS']].map(([k, l]) => `<div><label class="nr-check"><input type="checkbox" name="ls.${k}"> ${l} certified</label>${f(`ls.${k}.valid`, 'Valid until', 'type="month"')}</div>`).join('')}</div>
     ${t('p.certs', 'Other professional certifications', 'maxlength="1200"', 'One per line, e.g. Infection control, Hospital training unit, 2023')}${t('p.training', 'Specialized training', 'maxlength="1200"', 'One per line, e.g. Tracheostomy care, Dementia care course')}`],
    ['Skills', `<h3>Nursing specializations ${req}</h3><p class="nr-help">Tick only the areas you are trained and experienced in. We check these at the interview.</p>${checks('p.specs', SPECIALIZATIONS.map((x) => [x[0], x[1]]))}
     <h3>Clinical skills</h3>${checks('p.skills', SKILLS)}${f('p.otherSkills', 'Other skills', 'placeholder="e.g. Bed sore prevention, Suction"', 'Separate with commas')}`],
    ['Experience', `<h3>Employment history</h3><p class="nr-help">Start with your current or most recent job. Hospitals, clinics and home healthcare companies all count.</p>
     ${[0, 1, 2].map((i) => `<fieldset class="nr-job"><legend>Job ${i + 1}${i ? ' (optional)' : ''}</legend><div class="nr-grid">${f(`job${i}.org`, 'Hospital, clinic or company')}${s(`job${i}.type`, 'Type', ORG_TYPES)}${f(`job${i}.designation`, 'Designation', 'placeholder="e.g. Staff Nurse"')}${f(`job${i}.department`, 'Department', 'placeholder="e.g. Medical ICU"')}${f(`job${i}.city`, 'City')}${f(`job${i}.from`, 'From', 'type="month"')}${f(`job${i}.to`, 'To', 'type="month"', 'Leave empty if you still work there')}</div></fieldset>`).join('')}
     <h3>Professional references ${lock(I)}</h3><p class="nr-help">Two people who supervised your work. We call them before placement; their numbers are never published.</p>
     ${[0, 1].map((i) => `<div class="nr-grid nr-row">${f(`ref${i}.name`, `Reference ${i + 1} name`)}${f(`ref${i}.designation`, 'Designation')}${f(`ref${i}.org`, 'Organisation')}${f(`ref${i}.phone`, 'Phone', 'type="tel"')}</div>`).join('')}`],
    ['Availability', `<h3>Availability</h3><div class="nr-grid"><label class="nr-check nr-pad"><input type="checkbox" name="a.immediate"> Available for immediate joining</label>${f('a.from', 'Or available from', 'type="date"')}</div>
     <p class="nr-sub">Work type</p>${checks('a.employment', EMPLOYMENT)}<p class="nr-sub">Shifts you accept</p>${checks('a.shifts', SHIFTS)}<p class="nr-sub">Day or night</p>${checks('a.timings', TIMINGS)}<p class="nr-sub">Where you want to work</p>${checks('a.settings', ['Home care', 'Hospital or clinic duty'])}
     <div class="nr-grid">${f('a.locations', 'Preferred working locations', 'placeholder="e.g. Gulberg, Model Town"')}${f('v.salary', 'Expected monthly salary (PKR)', 'type="number" min="0" placeholder="e.g. 60000"', 'Private, used for matching')}</div>
     <h3>About you</h3>${t('p.intro', 'Professional introduction', 'minlength="80" maxlength="2500" placeholder="Write 3 to 5 lines about your experience, the patients you care for and how you work. Do not add phone numbers."', 'Shown on your profile. At least 80 characters.')}
     ${f('p.video', 'Video introduction (optional)', 'type="url" placeholder="YouTube link, can be unlisted"', 'A 30 to 60 second video helps families choose you')}
     <p class="nr-sub">Social media ${lock(I)}</p><div class="nr-grid">${['facebook', 'instagram', 'linkedin', 'tiktok'].map((k) => f(`v.social.${k}`, k[0].toUpperCase() + k.slice(1) + ' link', 'type="url"')).join('')}</div>`],
    ['Photos & documents', `<h3>Profile photos ${req}</h3><p class="nr-help">Upload at least ${MIN_PHOTOS} clear, recent photos, ideally in uniform: one face photo and two more at work or in a plain setting. Photos appear on your public profile after verification.</p>
     <div class="nr-drop" data-nr-photos><input type="file" accept="image/jpeg,image/png,image/webp" multiple id="nr-photo-input"><label for="nr-photo-input" class="btn outline">${I('plus')} Add photos</label><span data-nr-photo-count>0 of ${MIN_PHOTOS} photos</span><div class="nr-thumbs" data-nr-thumbs></div></div>
     <h3>Documents ${lock(I)}</h3><p class="nr-help">PDF or a clear photo, up to 6 MB each. These are stored privately for verification and are never shown on the website. If you do not have a document now, bring the original to the interview.</p>
     <div class="nr-docs">${REG_DOCS.map(([d, rec]) => `<label class="nr-doc"><span>${esc(d)}${rec ? ' <small>(recommended)</small>' : ''}</span><input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" data-nr-doc="${esc(d)}"><em data-nr-doc-state></em></label>`).join('')}</div>
     <label class="nr-check nr-consent"><input type="checkbox" name="consent" required> I confirm these details are true. I agree that HireNurse.pk may check them and, after verification, publish my profile without my phone number, CNIC, address or other private details.${req}</label>`],
  ];
  return `<section class="nr" id="register"><div class="nr-head"><p class="eyebrow">REGISTER AS A NURSE</p><h2>Create your nursing profile</h2><p>Six short steps, about 10 minutes. Registration is free. Your profile goes live only after our team checks your CNIC, qualifications, PNMC registration, experience and references, and you are interviewed.</p>
  <ul class="nr-promise"><li>${I('shield')} Phone, WhatsApp, CNIC, address and social media are never published</li><li>${I('award')} Verified profiles get a nurse ID and QR code</li><li>${I('calendar')} Families book through us, so you get work without sharing your number</li></ul></div>
  <form class="nr-form glass" data-np-reg novalidate><input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  <ol class="nr-steps" aria-label="Registration steps">${steps.map(([n], i) => `<li data-nr-dot="${i}"${i ? '' : ' aria-current="step"'}><b>${i + 1}</b><span>${n}</span></li>`).join('')}</ol>
  ${steps.map(([n, h], i) => `<div class="nr-step" data-nr-step="${i}"${i ? ' hidden' : ''} role="group" aria-label="Step ${i + 1} of ${steps.length}: ${n}">${h}</div>`).join('')}
  <p class="nr-error" role="alert" data-nr-error></p>
  <div class="nr-nav"><button type="button" class="btn outline" data-nr-back hidden>Back</button><span class="nr-count" data-nr-count>Step 1 of ${steps.length}</span><button type="button" class="btn primary" data-nr-next>Next ${I('arrow')}</button><button type="submit" class="btn primary" data-nr-submit hidden>Submit registration ${I('arrow')}</button></div>
  <div class="nr-done" data-nr-done hidden><h3>${I('check')} Registration received</h3><p>Your reference is <b data-nr-ref></b>. Our team reviews your details and calls you to book an interview. Keep your original CNIC, degree, PNMC card and experience letters ready.</p></div>
  </form></section>`;
}
