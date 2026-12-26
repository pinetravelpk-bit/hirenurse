// Nurse login page (/nurse-login/). Static markup; public/nurse-portal.js signs the nurse in and fills the form from /api/nurse/me.
import { SPECIALIZATIONS, SKILLS, DEGREES, TITLES, EMPLOYMENT, SHIFTS, TIMINGS, ORG_TYPES, LANGS, NURSE_CITIES } from './nurse-fields.mjs';
import { esc, f, s, t, checks, lock, TEL } from './nurse-register.mjs';

const sec = (id, title, body, I, icon, open = '') => `<details class="pf-sec glass" id="pf-${id}" data-sec="${id}"${open}><summary>${I(icon)}<span>${title}</span><em data-sec-state="${id}"></em></summary><div class="pf-body">${body}</div></details>`;

export function portalPage(I) {
  const login = `<div class="pf-card glass" data-view="login" hidden><h2>Log in</h2><p class="nr-help">Use the mobile number you registered with and your password.</p>
   <form data-pf-login novalidate><div class="nr-grid pf-one">${f('phone', 'Mobile number', `required ${TEL} autocomplete="username" placeholder="03XX XXXXXXX"`)}${f('password', 'Password', 'required type="password" autocomplete="current-password" minlength="8"')}</div>
   <p class="nr-error" role="alert" data-pf-msg></p><button class="btn primary pf-wide" type="submit">Log in ${I('arrow')}</button></form>
   <p class="pf-links"><button type="button" class="pf-link" data-go-view="forgot">Forgot password?</button><span>New here? <a href="/for-nurses/#register">Register as a nurse</a></span></p></div>`;
  const forgot = `<div class="pf-card glass" data-view="forgot" hidden><h2>Forgot password</h2><p class="nr-help">Enter your mobile number. Our team sends you a new login link on WhatsApp. If you gave us an email, the link also goes there.</p>
   <form data-pf-forgot novalidate><div class="nr-grid pf-one">${f('phone', 'Mobile number', `required ${TEL} autocomplete="username" placeholder="03XX XXXXXXX"`)}</div><p class="nr-error" role="alert" data-pf-msg></p><button class="btn primary pf-wide" type="submit">Send me a login link</button></form>
   <p class="pf-links"><button type="button" class="pf-link" data-go-view="login">Back to log in</button></p></div>`;
  const setpw = `<div class="pf-card glass" data-view="set" hidden><h2>Set your password</h2><p class="nr-help">Choose a password of at least 8 characters. Next time, log in with your mobile number and this password.</p>
   <form data-pf-set novalidate><div class="nr-grid pf-one">${f('password', 'New password', 'required type="password" autocomplete="new-password" minlength="8"')}${f('password2', 'Type it again', 'required type="password" autocomplete="new-password" minlength="8"')}</div><p class="nr-error" role="alert" data-pf-msg></p><button class="btn primary pf-wide" type="submit">Save password and log in</button></form></div>`;

  const basic = `<div class="nr-grid">${f('p.name', 'Full name', 'required maxlength="80"', '')}${s('p.gender', 'Gender', ['Female', 'Male'], 'required')}${s('p.city', 'City', NURSE_CITIES, 'required')}${s('p.title', 'You work as', TITLES, 'required')}${f('p.areas', 'Areas you can work in', 'placeholder="e.g. DHA, Gulberg, Johar Town"', 'Separate with commas')}</div>
   <p class="nr-sub">Languages you speak</p>${checks('p.languages', LANGS)}
   ${t('p.intro', 'About you', 'maxlength="2500" rows="5" placeholder="Write 3 to 5 lines: your experience, the patients you care for and how you work. Do not write phone numbers."', 'Shown on your profile. At least 80 characters.')}
   ${f('p.video', 'Video introduction (optional)', 'type="url" placeholder="YouTube link, can be unlisted"', 'A 30 to 60 second video helps families choose you')}`;
  const quals = `<div class="nr-grid">${f('p.experience', 'Years of experience', 'type="number" inputmode="numeric" min="0" max="60"')}</div>
   ${[0, 1].map((i) => `<div class="nr-grid nr-row">${s(`deg${i}.degree`, i ? 'Second qualification (optional)' : 'Highest qualification', DEGREES)}${f(`deg${i}.institute`, 'Institute')}${f(`deg${i}.year`, 'Year completed', 'type="number" inputmode="numeric" min="1970" max="2035"')}</div>`).join('')}
   <p class="nr-sub">PNMC registration</p><div class="nr-grid">${f('p.pnmcNo', 'PNMC number', 'maxlength="40"')}${f('p.pnmcExpiry', 'Valid until', 'type="date"')}</div>
   <p class="nr-sub">First Aid, BLS and ACLS</p><div class="nr-grid nr-ls">${[['firstAid', 'First Aid'], ['bls', 'BLS'], ['acls', 'ACLS']].map(([k, l]) => `<div><label class="nr-check"><input type="checkbox" name="ls.${k}"> ${l} certified</label>${f(`ls.${k}.valid`, 'Valid until', 'type="month"')}</div>`).join('')}</div>
   ${t('p.certs', 'Other certificates', 'maxlength="1200"', 'One per line: name, issued by, year. e.g. Infection control, Services Hospital, 2023')}${t('p.training', 'Special training', 'maxlength="1200"', 'One per line, e.g. Tracheostomy care')}`;
  const skills = `<p class="nr-sub">Care you can give</p>${checks('p.specs', SPECIALIZATIONS.map((x) => [x[0], x[1]]))}<p class="nr-sub">Clinical skills</p>${checks('p.skills', SKILLS)}${f('p.otherSkills', 'Other skills', 'placeholder="e.g. Bed sore prevention, Suction"', 'Separate with commas')}`;
  const exp = `${[0, 1, 2].map((i) => `<fieldset class="nr-job"><legend>Job ${i + 1}${i ? ' (optional)' : ': current or last'}</legend><div class="nr-grid">${f(`job${i}.org`, 'Hospital, clinic or company')}${s(`job${i}.type`, 'Type', ORG_TYPES)}${f(`job${i}.designation`, 'Your post', 'placeholder="e.g. Staff Nurse"')}${f(`job${i}.department`, 'Department', 'placeholder="e.g. Medical ICU"')}${f(`job${i}.city`, 'City')}${f(`job${i}.from`, 'From', 'type="month"')}${f(`job${i}.to`, 'To', 'type="month"', 'Leave empty if you still work there')}</div></fieldset>`).join('')}
   <p class="nr-sub">References we can call ${lock(I)}</p>${[0, 1].map((i) => `<div class="nr-grid nr-row">${f(`ref${i}.name`, `Reference ${i + 1} name`)}${f(`ref${i}.designation`, 'Post')}${f(`ref${i}.org`, 'Hospital or company')}${f(`ref${i}.phone`, 'Phone', TEL)}</div>`).join('')}`;
  const avail = `<label class="nr-check nr-pad"><input type="checkbox" name="a.immediate"> I can start work now</label><div class="nr-grid">${f('a.from', 'Or I can start from', 'type="date"')}${f('a.locations', 'Areas you prefer', 'placeholder="e.g. Gulberg, Model Town"')}</div>
   <p class="nr-sub">Work type</p>${checks('a.employment', EMPLOYMENT)}<p class="nr-sub">Shifts you accept</p>${checks('a.shifts', SHIFTS)}<p class="nr-sub">Day or night</p>${checks('a.timings', TIMINGS)}<p class="nr-sub">Where you want to work</p>${checks('a.settings', ['Home care', 'Hospital or clinic duty'])}`;
  const priv = `<p class="nr-help">Only our team sees these details. They are never shown on the website.</p>
   <div class="nr-grid">${f('v.phone', 'Mobile number (your login)', 'readonly', 'To change it, contact our team')}${f('v.whatsapp', 'WhatsApp number', TEL)}${f('v.email', 'Email', 'type="email" autocomplete="email"')}${f('v.cnic', 'CNIC number', 'inputmode="numeric" pattern="[0-9*]{5}-?[0-9*]{7}-?[0-9]"')}${f('v.dob', 'Date of birth', 'type="date"', 'Only your age is shown')}${f('v.city', 'Home town')}${f('v.salary', 'Expected monthly salary (PKR)', 'type="number" inputmode="numeric" min="0"')}</div>
   ${t('v.address', 'Home address', 'maxlength="400"')}
   <p class="nr-sub">Emergency contact</p><div class="nr-grid">${f('v.emergency.name', 'Name')}${f('v.emergency.relation', 'Relation', 'placeholder="e.g. Father, Husband"')}${f('v.emergency.phone', 'Phone', TEL)}</div>
   <p class="nr-sub">Bank details for salary (optional)</p><div class="nr-grid">${f('v.bank.bank', 'Bank or wallet', 'placeholder="e.g. Meezan Bank, JazzCash"')}${f('v.bank.title', 'Account title')}${f('v.bank.account', 'Account or IBAN number')}</div>
   <p class="nr-sub">Social media</p><div class="nr-grid">${['facebook', 'instagram', 'linkedin', 'tiktok'].map((k) => f(`v.social.${k}`, k[0].toUpperCase() + k.slice(1) + ' link', 'type="url"')).join('')}</div>`;

  const app = `<div data-view="app" hidden>
   <div class="pf-top glass"><div class="pf-hello"><p class="eyebrow">NURSE ACCOUNT</p><h2 data-pf-name>Your profile</h2><p data-pf-stage></p></div>
    <div class="pf-meter"><div class="pf-ring" data-pf-ring><b data-pf-pct>0%</b><span>complete</span></div></div>
    <div class="pf-todo" data-pf-todo></div>
    <div class="pf-acts"><a class="btn outline" data-pf-public hidden target="_blank" rel="noopener">${I('users')} See my public profile</a><button type="button" class="btn outline" data-pf-logout>Log out</button></div></div>
   <p class="pf-note" data-pf-pending hidden></p>
   ${sec('photos', 'Photos', `<p class="nr-help" data-pf-photo-help></p><div class="nr-drop"><input type="file" accept="image/jpeg,image/png,image/webp" multiple id="pf-photo-input"><label for="pf-photo-input" class="btn outline">${I('plus')} Add photos</label><span data-pf-photo-count></span><div class="pf-photos" data-pf-photos></div></div>`, I, 'user', ' open')}
   <form data-pf-form novalidate>
   ${sec('basic', 'Basic details', basic, I, 'user')}${sec('quals', 'Qualifications and PNMC', quals, I, 'award')}${sec('skills', 'Care and skills', skills, I, 'heart')}${sec('exp', 'Work history and references', exp, I, 'brief')}${sec('avail', 'Availability', avail, I, 'calendar')}${sec('private', 'Private details', priv, I, 'shield')}
   <div class="pf-save"><p class="nr-error" role="alert" data-pf-msg></p><span data-pf-saved></span><button class="btn primary" type="submit">Save changes</button></div>
   </form>
   ${sec('docs', 'Documents', `<p class="nr-help">PDF or a clear photo, up to 6 MB. Kept private for checks and never shown on the website.</p><ul class="pf-docs" data-pf-docs></ul><div class="nr-grid"><label><span class="nr-l">Document type</span><select data-pf-doctype></select></label><label><span class="nr-l">File</span><input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" data-pf-docfile></label></div><p class="nr-error" role="alert" data-pf-docmsg></p>`, I, 'clip')}
   ${sec('password', 'Change password', `<form data-pf-pw novalidate><div class="nr-grid">${f('old', 'Current password', 'required type="password" autocomplete="current-password"')}${f('password', 'New password', 'required type="password" autocomplete="new-password" minlength="8"')}</div><p class="nr-error" role="alert" data-pf-msg></p><button class="btn outline" type="submit">Change password</button></form>`, I, 'shield')}
  </div>`;

  return `<section class="inner-hero dark"><div class="wrap"><h1>Nurse login</h1><p>See your profile, add what is missing and upload your documents. Families never see your phone number or CNIC.</p></div></section>
  <section class="section inner-content"><div class="wrap pf" data-portal><p class="pf-loading" data-view="loading">Loading...</p>${login}${forgot}${setpw}${app}
  <p class="pf-foot">Need help? <a href="/contact/">Contact our team</a>. HireNurse.pk never asks nurses for any fee.</p></div></section>`;
}
