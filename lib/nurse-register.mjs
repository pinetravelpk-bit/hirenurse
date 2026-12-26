// "Register as a Nurse" form on /for-nurses/. Three short steps: about you, your work, photos.
// Extra details are optional and folded away; the team fills the rest on the screening call.
// Sent to /api/register (admin/nurses.mjs). Private fields (v.*) only reach the admin panel.
import { SPECIALIZATIONS, SKILLS, DEGREES, TITLES, SHIFTS, LANGS, NURSE_CITIES, MIN_PHOTOS, REG_DOCS } from './nurse-fields.mjs';

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const opt = (l, ph = 'Choose') => `<option value="">${ph}</option>` + l.map((x) => `<option>${esc(x)}</option>`).join('');
const req = '<b class="nr-req" aria-hidden="true">*</b>';
const L = (label, attrs) => `<span class="nr-l">${label}${/required/.test(attrs) ? req : ''}</span>`;
export const f = (name, label, attrs = '', help = '') => `<label>${L(label, attrs)}<input name="${name}" ${attrs}>${help ? `<small>${help}</small>` : ''}</label>`;
export const s = (name, label, list, attrs = '') => `<label>${L(label, attrs)}<select name="${name}" ${attrs}>${opt(list)}</select></label>`;
export const t = (name, label, attrs = '', help = '') => `<label class="nr-wide">${L(label, attrs)}<textarea name="${name}" rows="3" ${attrs}></textarea>${help ? `<small>${help}</small>` : ''}</label>`;
export const checks = (name, list, cls = '') => `<div class="nr-chips ${cls}">${list.map((x) => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<label><input type="checkbox" name="${name}" value="${esc(v)}"> <span>${esc(l)}</span></label>`; }).join('')}</div>`;
export const lock = (I) => `<span class="nr-lock">${I('shield')} Private</span>`;
export const TEL = 'type="tel" inputmode="tel" pattern="\\+?[0-9][0-9 \\-]{6,19}"';

export function registerWizard(I) {
  const steps = [
    ['About you', `<h3>About you</h3><p class="nr-help">Your name, city and photos go on your profile. Your phone and CNIC stay with our team.</p>
     <div class="nr-grid">${f('p.name', 'Full name', 'required autocomplete="name" maxlength="80"')}${s('p.gender', 'Gender', ['Female', 'Male'], 'required')}${s('p.city', 'City', NURSE_CITIES, 'required')}${s('p.title', 'You work as', TITLES, 'required')}</div>
     <h3>Contact details ${lock(I)}</h3><div class="nr-grid">${f('v.phone', 'Mobile number', `required ${TEL} autocomplete="tel" placeholder="03XX XXXXXXX"`)}${f('v.whatsapp', 'WhatsApp number', TEL, 'Leave empty if it is the same')}${f('v.cnic', 'CNIC number', 'required inputmode="numeric" pattern="[0-9]{5}-?[0-9]{7}-?[0-9]" placeholder="35202-1234567-1"')}${f('v.email', 'Email (optional)', 'type="email" autocomplete="email"')}</div>
     <h3>Your login</h3><p class="nr-help">With your mobile number and this password you can log in later to add details and upload documents.</p><div class="nr-grid">${f('pw', 'Create a password', 'required type="password" autocomplete="new-password" minlength="8"', 'At least 8 characters')}${f('pw2', 'Type the password again', 'required type="password" autocomplete="new-password" minlength="8"')}</div>`],
    ['Your work', `<h3>Your work</h3><div class="nr-grid">${s('deg0.degree', 'Highest qualification', DEGREES, 'required')}${f('p.experience', 'Years of experience', 'type="number" inputmode="numeric" min="0" max="60" placeholder="e.g. 3"')}${f('p.pnmcNo', 'PNMC number', 'maxlength="40"', 'If you have one')}</div>
     <p class="nr-sub">What care can you give? ${req}</p>${checks('p.specs', SPECIALIZATIONS.map((x) => [x[0], x[1]]))}
     <p class="nr-sub">Shifts you accept</p>${checks('a.shifts', SHIFTS)}
     <p class="nr-sub">Where you want to work</p>${checks('a.settings', ['Home care', 'Hospital or clinic duty'])}
     <label class="nr-check nr-pad"><input type="checkbox" name="a.immediate"> I can start work now</label>
     ${t('p.intro', 'A few lines about you (optional)', 'maxlength="2500" placeholder="e.g. 4 years in a medical ICU, now doing home care for elderly patients. Calm, punctual and good with families."', 'Shown on your profile. Please do not write phone numbers.')}
     <details class="nr-more"><summary>Add more details (optional)</summary><p class="nr-help">These help us match you faster. You can skip them; we ask on the call.</p>
      <p class="nr-sub">Languages you speak</p>${checks('p.languages', LANGS)}
      <p class="nr-sub">Clinical skills</p>${checks('p.skills', SKILLS)}
      <div class="nr-grid">${f('p.areas', 'Areas you can work in', 'placeholder="e.g. DHA, Gulberg"')}${f('deg0.institute', 'Where you studied')}${f('job0.org', 'Current or last job', 'placeholder="Hospital, clinic or company"')}${f('job0.designation', 'Your post there', 'placeholder="e.g. Staff Nurse, ICU"')}${f('v.salary', 'Expected monthly salary (PKR)', 'type="number" inputmode="numeric" min="0"', 'Private')}${f('v.dob', 'Date of birth', 'type="date"', 'Only your age is shown')}</div>
      <div class="nr-chips">${[['firstAid', 'First Aid'], ['bls', 'BLS'], ['acls', 'ACLS']].map(([k, l]) => `<label><input type="checkbox" name="ls.${k}"> <span>${l} certified</span></label>`).join('')}</div>
      <p class="nr-sub">A reference we can call ${lock(I)}</p><div class="nr-grid">${f('ref0.name', 'Name')}${f('ref0.designation', 'Post', 'placeholder="e.g. Head Nurse"')}${f('ref0.phone', 'Phone', TEL)}</div>
     </details>`],
    ['Photos', `<h3>Your photos ${req}</h3><p class="nr-help">Add at least ${MIN_PHOTOS} clear, recent photos: one of your face and two more, ideally in uniform. You can pick them from your phone gallery.</p>
     <div class="nr-drop" data-nr-photos><input type="file" accept="image/jpeg,image/png,image/webp" multiple id="nr-photo-input"><label for="nr-photo-input" class="btn outline">${I('plus')} Add photos</label><span data-nr-photo-count>0 of ${MIN_PHOTOS} photos</span><div class="nr-thumbs" data-nr-thumbs></div></div>
     <details class="nr-more"><summary>Upload documents now (optional)</summary><p class="nr-help">PDF or a clear photo, up to 6 MB each. Kept private for checks and never shown on the website. You can also bring them to the interview.</p>
      <div class="nr-docs">${REG_DOCS.map(([d]) => `<label class="nr-doc"><span>${esc(d)}</span><input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" data-nr-doc="${esc(d)}"><em data-nr-doc-state></em></label>`).join('')}</div>
     </details>
     <label class="nr-check nr-consent"><input type="checkbox" name="consent" required> My details are true. HireNurse.pk may check them and, after checks, show my profile without my phone, CNIC or other private details.${req}</label>`],
  ];
  return `<section class="nr" id="register"><div class="nr-head"><p class="eyebrow">REGISTER AS A NURSE</p><h2>Register in 3 easy steps</h2><p class="nr-login">Already registered? <a href="/nurse-login/">Log in to your nurse account</a></p><p>Free, and takes about 5 minutes on your phone. Our team calls you, checks your documents and books a short interview. Your profile goes live only after that.</p>
  <ul class="nr-promise"><li>${I('shield')} Your phone, CNIC and address are never shown on the website</li><li>${I('award')} Checked profiles get a nurse ID and QR code</li><li>${I('calendar')} Families book you through us</li></ul></div>
  <form class="nr-form glass" data-np-reg novalidate><input class="hp" type="text" name="hn_trap" tabindex="-1" autocomplete="off" aria-hidden="true">
  <ol class="nr-steps" aria-label="Registration steps">${steps.map(([n], i) => `<li data-nr-dot="${i}"${i ? '' : ' aria-current="step"'}><b>${i + 1}</b><span>${n}</span></li>`).join('')}</ol>
  ${steps.map(([n, h], i) => `<div class="nr-step" data-nr-step="${i}"${i ? ' hidden' : ''} role="group" aria-label="Step ${i + 1} of ${steps.length}: ${n}">${h}</div>`).join('')}
  <p class="nr-error" role="alert" data-nr-error></p>
  <div class="nr-nav"><button type="button" class="btn outline" data-nr-back hidden>Back</button><span class="nr-count" data-nr-count>Step 1 of ${steps.length}</span><button type="button" class="btn primary" data-nr-next>Next ${I('arrow')}</button><button type="submit" class="btn primary" data-nr-submit hidden>Send registration ${I('arrow')}</button></div>
  <div class="nr-done" data-nr-done hidden><h3>${I('check')} Registration received</h3><p>Your reference is <b data-nr-ref></b>. Our team will call you soon to book a short interview. Keep your CNIC, degree, PNMC card and experience letters ready.</p><p>You can now log in with your mobile number and password to complete your profile.</p><a class="btn primary" href="/nurse-login/">Go to nurse login ${I('arrow')}</a></div>
  </form></section>`;
}
