// Turns one page of the site into a short video script. Every line comes from the page's own content.
import { getPage } from '../../lib/catalog.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clean = (s) => String(s).replace(/\*\*/g, '').replace(/&amp;/g, '&').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\\x27/g, "'").replace(/\s+/g, ' ').trim();
// how the voice should read things the screen shows differently
const voice = (s) => clean(s).replace(/HireNurse\.pk/gi, 'Hire Nurse dot P K').replace(/hirenurse\.pk/g, 'Hire Nurse dot P K').replace(/&/g, 'and')
  .replace(/\b1122\b/g, '1 1 2 2').replace(/24\/7/g, 'twenty four seven').replace(/\bNG\b/g, 'N G').replace(/\bIV\b/g, 'I V').replace(/\bICU\b/g, 'I C U')
  .replace(/\bBSN\b/g, 'B S N').replace(/\bPNMC\b/g, 'P N M C').replace(/\bPEG\b/g, 'peg').replace(/\bCOPD\b/g, 'C O P D').replace(/\bDHA\b/g, 'D H A')
  .replace(/\b([A-Z])-(\d+)\b/g, '$1 $2').replace(/(\d+)-hour/g, '$1 hour').replace(/\s*[:;]\s*/g, ', ');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const sentences = (s) => clean(s).split(/(?<=[.?!])\s+(?=[A-Z])/);
const line = (html, text) => ({ html, vo: voice(text), say: clean(text) });

// a short, complete bullet from a list item, or null when it cannot be shortened cleanly
function bullet(item) {
  const raw = item.replace(/^- /, '').trim();
  const bold = raw.match(/^\*\*(.+?)\*\*/);
  let t = clean(bold ? bold[1] : raw).replace(/[.:]$/, '');
  if (t.length > 58) { const cut = t.indexOf(','); if (cut < 12 || cut > 58) return null; t = t.slice(0, cut); }
  if (/\b(and|or|the|a|of|to|with|for)$/i.test(t)) return null;
  return cap(t);
}
function lists(X) {
  const out = [];
  for (const [title, body] of X.sections) {
    const items = (String(body).match(/^- .+$/gm) || []).map(bullet).filter(Boolean);
    if (items.length >= 3) out.push({ title: clean(title), items: items.slice(0, 4) });
  }
  return out;
}

const STEPS = {
  hire: ['How to book', ['Tell us what you need', 'Get a suggestion and a written quote', 'Meet the carer before the first shift', 'Care begins']],
  visit: ['How to book', ['Tell us what the patient needs', 'Get a written quote first', 'The visit happens at your home']],
};
const li = (n, t) => `<div class="li"><b>${n}</b><span>${esc(t)}</span></div>`;

export function buildScript(path) {
  const X = getPage(path);
  if (!X || !X.answer) throw new Error('no page content for /' + path.join('/'));
  const kind = X.cta?.kind || 'hire';
  const steps = STEPS[kind];
  if (!steps) throw new Error(`no booking steps written for page type "${kind}"`);
  const h1 = clean(X.h1), sub = clean(X.sub);
  const scenes = [];
  scenes.push({ kind: 'title', lines: [line(`<h1>${esc(h1)}</h1>`, h1 + '.'), line(`<p>${esc(sub)}</p>`, sub)] });

  const [q, a] = X.answer; const ans = [sentences(a)[0]];
  scenes.push({ kind: 'answer', lines: [line(`<h2>${esc(clean(q))}</h2>`, q), ...ans.map((s) => line(`<p>${esc(s)}</p>`, s))] });

  for (const l of lists(X).slice(0, 1)) scenes.push({ kind: 'list', lines: [line(`<h2>${esc(l.title)}</h2>`, l.title + '.'), ...l.items.map((t) => line(li('✓', t), t + '.'))] });

  scenes.push({ kind: 'steps', lines: [line(`<h2>${esc(steps[0])}</h2>`, steps[0] + '.'), ...steps[1].map((t, i) => line(li(i + 1, t), t + '.'))] });

  const label = clean(X.cta?.label || 'Get a free quote');
  scenes.push({ kind: 'cta', lines: [
    line(`<div class="cta">${esc(label)}</div>`, label + '.'),
    line(`<div class="pill">hirenurse.pk</div>`, 'Visit hirenurse.pk.'),
    line(`<div class="note">Not an emergency service. In an emergency call 1122.</div>`, 'In an emergency, call 1122.'),
  ] });
  return { slug: path.join('-'), title: h1, image: X.image || 'home', scenes };
}
