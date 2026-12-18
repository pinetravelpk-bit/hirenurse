// Prints the code defaults (no admin overrides) as JSON for the admin panel.
process.env.HN_NO_OVERRIDES = '1';
const { site } = await import('../lib/site.mjs');
const P = await import('../lib/pricing.mjs');
const { ceo } = await import('../lib/x-people.mjs');
const { paths, renderSite } = await import('../lib/render.mjs');
const { meta } = await import('../lib/seo.mjs');
const { pageKey } = await import('../lib/overrides.mjs');
const strip = (h) => h.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/\s+/g, ' ').trim();
const group = (p) => (!p.length ? 'Home' : { services: 'Services', cities: 'Cities', resources: 'Articles', 'medical-equipment': 'Equipment', 'home-visits': 'Home visits', 'healthcare-staffing': 'Staffing', 'healthcare-jobs': 'Jobs' }[p[0]] || 'Main pages');
const pages = [[], ...paths].map((p) => {
  const m = meta(p);
  const h = renderSite(p);
  const h1 = strip((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, ''])[1]);
  const words = strip((h.match(/<main[^>]*>([\s\S]*?)<\/main>/) || [, ''])[1]).split(' ').length;
  return { key: pageKey(p), title: m.title, description: m.description, keywords: m.keywords || [], h1, group: group(p), words };
});
const pick = (o, ks) => Object.fromEntries(ks.map((k) => [k, o[k]]));
console.log(JSON.stringify({
  site: pick(site, ['name', 'phone', 'whatsapp', 'email', 'address', 'geo', 'openingHours', 'sameAs', 'verification', 'foundingDate']),
  pricing: { care: P.carePrices, visit: P.visitPrices, equipment: P.equipmentPrices, plans: P.overseasPlans, calc: Object.fromEntries(P.calculator.roles.map((r) => [r[0], { label: r[1], base: r[2] }])) },
  ceo: pick(ceo, ['name', 'short', 'role', 'photo', 'location', 'linkedin', 'instagram', 'website', 'answer', 'intro']),
  pages,
}));
