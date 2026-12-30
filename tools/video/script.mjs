// Turns one page of the site into a short video script. Every line comes from the page's own content.
import { getPage } from '../../lib/catalog.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clean = (s) => String(s).replace(/\*\*/g, '').replace(/&amp;/g, '&').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\\x27/g, "'").replace(/\s+/g, ' ').trim();
// how the voice should read things the screen shows differently
const voice = (s) => clean(s).replace(/HireNurse\.pk/gi, 'Hire Nurse dot P K').replace(/hirenurse\.pk/g, 'Hire Nurse dot P K').replace(/&/g, 'and')
  .replace(/\b1122\b/g, '1 1 2 2').replace(/24\/7/g, 'twenty four seven').replace(/\bNG\b/g, 'N G').replace(/\bIV\b/g, 'I V').replace(/\bICU\b/g, 'I C U')
  .replace(/\bBSN\b/g, 'B S N').replace(/\bPNMC\b/g, 'P N M C').replace(/\bPEG\b/g, 'peg').replace(/\bCOPD\b/g, 'C O P D').replace(/\bDHA\b/g, 'D H A')
  .replace(/\bLHV(s?)\b/g, 'L H V$1').replace(/\bPKR\b/g, 'rupees').replace(/\bRs\.?\s?(?=\d)/g, 'rupees ').replace(/\b([A-Z])-(\d+)\b/g, '$1 $2').replace(/(\d+)-hour/g, '$1 hour').replace(/\s*[:;]\s*/g, ', ');
const end = (t) => (/[.?!]$/.test(t) ? t : t + '.');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const sentences = (s) => clean(s).split(/(?<=[.?!])\s+(?=[A-Z])/);
const line = (html, text) => ({ html, vo: voice(text), say: clean(text) });

// a short, complete bullet from a list item, or null when it cannot be shortened cleanly
function bullet(item) {
  const raw = item.replace(/^- /, '').trim();
  const bold = raw.match(/^\*\*(.+?)\*\*/);
  let t = clean(bold ? bold[1] : raw).replace(/\s*\(this page\)/i, '').replace(/[.:?]+$/, '');
  const colon = t.indexOf(': '); if (!bold && colon > 5 && colon < 40) t = t.slice(0, colon);
  if (t.length > 58) { const cut = t.indexOf(','); if (cut < 12 || cut > 58) return null; t = t.slice(0, cut); }
  if (/\b(and|or|the|a|of|to|with|for)$/i.test(t)) return null;
  return cap(t);
}
function lists(X) {
  const out = [];
  for (const [title, body] of X.sections) {
    const items = (String(body).match(/^- .+$/gm) || []).map(bullet).filter(Boolean);
    const four = items.slice(0, 4);
    // skip timetables and one-word lists: they say nothing on their own
    if (four.length >= 3 && !four.some((t) => /^\d/.test(t)) && four.join('').length / four.length >= 9) out.push({ title: clean(title), items: four });
  }
  return out;
}

const STEPS = {
  hire: ['How to book', ['Tell us what you need', 'Get a suggestion and a written quote', 'Meet the carer before the first shift', 'Care begins']],
  visit: ['How to book', ['Tell us what the patient needs', 'Get a written quote first', 'The visit happens at your home']],
  equipment: ['How to order', ['Tell us what the patient needs', 'Get the rent or price in writing', 'Choose to rent or to buy']],
  employer: ['How to request staff', ['Tell us the staff you need', 'We suggest people who match the role', 'Get a written quote first']],
  register: ['How to register', ['Register free on hirenurse.pk', 'We check your details', 'Get matched to suitable roles']],
  overseas: ['How it works', ['A free consultation', 'A home assessment', 'A written plan and quote', 'Care begins']],
};
// the closing note under the web address
const NOTE = {
  register: ['Free registration. No fees, ever.', 'Registration is free. No fees, ever.'],
  employer: ['For hospitals, clinics, schools and companies.', 'For hospitals, clinics, schools and companies.'],
};
const li = (n, t) => `<div class="li"><b>${n}</b><span>${esc(t)}</span></div>`;

// pages that are written by hand in lib/v2 and are not in the catalog
const CORE = {
  '': ['home', 'hire', 'Get a free quote', 'hero'], about: ['about', 'hire', 'Get a free quote', 'home'], contact: ['contact', 'hire', 'Get a free quote', 'home'],
  faq: ['faq', 'hire', 'Get a free quote', 'elderly'], 'for-nurses': ['for-nurses', 'register', 'Register as a nurse', 'recruit'],
  hire: ['hire', 'hire', 'Get a free quote', 'home'], nurses: ['nurses', 'hire', 'Find a nurse', 'nurse1'],
};
const text = (h) => clean(String(h).replace(/<[^>]+>/g, ' ').replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, ' '));
async function corePage(key) {
  const [file, kind, label, image] = CORE[key];
  const P = (await import(`../../lib/v2/${file}.mjs`)).default;
  const { renderSite } = await import('../../lib/render.mjs');
  const html = renderSite(key ? [key] : []);
  const h1 = text((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || P.title.split('|')[0]);
  if (P.groups) return { h1, sub: P.description, answer: P.groups[0][1][0], sections: [['What the questions cover', P.groups.map((g) => '- ' + g[0]).join('\n')]], cta: { kind, label }, image };
  return { h1, sub: P.description, answer: P.faqs[0], sections: P.sections, cta: { kind, label }, image };
}
export const coreKeys = Object.keys(CORE);

export async function buildScript(path) {
  const key = path.join('/');
  const X = key in CORE ? await corePage(key) : getPage(path);
  if (!X || !X.answer) throw new Error('no page content for /' + path.join('/'));
  const kind = X.cta?.kind || '';
  const steps = STEPS[kind];
  if (kind && !steps) throw new Error(`no steps written for page type "${kind}"`);
  const h1 = clean(X.h1), sub = clean(X.sub);
  const scenes = [];
  scenes.push({ kind: 'title', lines: [line(`<h1>${esc(h1)}</h1>`, end(h1)), line(`<p>${esc(sub)}</p>`, sub)] });

  const [q, a] = X.answer; const all = sentences(a); const ans = [all[0]];
  for (let i = 1; i < all.length && ans.join(' ').length < 90 && (ans.join(' ') + all[i]).length < 280; i++) ans.push(all[i]);
  scenes.push({ kind: 'answer', lines: [line(`<h2>${esc(clean(q))}</h2>`, q), ...ans.map((s) => line(`<p>${esc(s)}</p>`, s))] });

  for (const l of lists(X).slice(0, 1)) scenes.push({ kind: 'list', lines: [line(`<h2>${esc(l.title)}</h2>`, end(l.title)), ...l.items.map((t) => line(li('✓', t), end(t)))] });

  if (steps) scenes.push({ kind: 'steps', lines: [line(`<h2>${esc(steps[0])}</h2>`, end(steps[0])), ...steps[1].map((t, i) => line(li(i + 1, t), end(t)))] });

  const label = clean(X.cta?.label || 'Learn more about us');
  const note = NOTE[kind] || (!kind && ['Home healthcare and nursing in Pakistan.', 'Home healthcare and nursing in Pakistan.']) || ['Not an emergency service. In an emergency call 1122.', 'In an emergency, call 1122.'];
  const web = kind === 'register' ? 'hirenurse.pk/for-nurses' : 'hirenurse.pk';
  scenes.push({ kind: 'cta', lines: [
    line(`<div class="cta">${esc(label)}</div>`, end(label)),
    line(`<div class="pill">${web}</div>`, kind === 'register' ? 'Register at hirenurse.pk.' : 'Visit hirenurse.pk.'),
    line(`<div class="note">${esc(note[0])}</div>`, note[1]),
  ] });
  return { slug: path.join('-') || 'home', title: h1, description: sub, image: X.image || 'home', scenes };
}
