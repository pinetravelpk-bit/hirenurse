import { services, cities, posts } from './content.mjs';
import { serviceDetails, cityDetails, articleDetails } from './seo-content.mjs';
import { site, abs } from './site.mjs';
import { allFaq, cityFaq } from './seo.mjs';
import { allServices, extraPages, areas } from './catalog.mjs';
import { v2pages } from './v2/index.mjs';
import homeV2 from './v2/home.mjs';
const v2urls = new Set(v2pages.map((v) => v.url));

const contact = () => [site.phone && `- Phone: ${site.phone}`, site.whatsapp && `- WhatsApp: https://wa.me/${site.whatsapp}`, site.email && `- Email: ${site.email}`, `- Contact page: ${abs('/contact/')}`].filter(Boolean).join('\n');

export function llms() {
  return `# ${site.name}

> ${site.description}

${site.name} is a home healthcare and nurse staffing platform in Pakistan (not a hospital or emergency service; in an emergency call 1122). Clinical services are arranged through qualified professionals and licensed healthcare partners. Families book nurses, attendants, therapists, doctor visits, home visits and medical equipment; overseas Pakistanis book care plans for parents; hospitals, schools and companies request staff; professionals register for jobs. Prices on the site are indicative estimates; a written quote is confirmed before booking.

## Services
${allServices.map((s) => `- [${s.name}](${abs(s.href)}): ${s.short}`).join('\n')}

## Leadership
- [Syed Mudassir Hussain Shah (S M Shah), Founder & CEO](${abs('/about/ceo/')}): Islamabad-based entrepreneur with 14+ years in digital marketing; also CEO of Pine Travel SMC Pvt and Inventive Clicks LLC, founder of SEO Syed. LinkedIn: https://www.linkedin.com/in/seosmmexpert/

## Key sections
- [Medical equipment, rent or buy](${abs('/medical-equipment/')})
- [Home visits: injection, drip, dressing, catheter care](${abs('/home-visits/')})
- [Overseas Pakistanis parents care](${abs('/overseas-pakistanis-parents-care/')})
- [Care packages, prices and cost calculator](${abs('/care-packages/')})
${cities.map((c) => `- [Home care charges in ${c}](${abs(`/care-packages/${c.toLowerCase()}/`)})`).join('\n')}
- [Healthcare staffing for organisations](${abs('/healthcare-staffing/')})
- [Healthcare jobs](${abs('/healthcare-jobs/')})

## Islamabad and Rawalpindi areas
${areas.map((a) => `- [${a.name}, ${a.city}](${abs(`/cities/${a.city.toLowerCase()}/${a.slug}/`)})`).join('\n')}

## Cities served
${cities.map((c) => `- [Hire a nurse in ${c}](${abs(`/cities/${c.toLowerCase()}/`)}) (${cityDetails[c].province}): ${cityDetails[c].areas.slice(0, 6).join(', ')} and more`).join('\n')}

## Key pages
- [Hire a nurse](${abs('/hire/')}): request form for families and facilities
- [For nurses](${abs('/for-nurses/')}): nursing jobs / registration
- [FAQs](${abs('/faq/')})
- [About](${abs('/about/')})

## Guides
${posts.map((p) => `- [${p[1]}](${abs(`/resources/${p[0]}/`)}): ${articleDetails[p[0]].description}`).join('\n')}

## Contact
${contact()}

## Optional
- [Full content for LLMs](${abs('/llms-full.txt')})
- [Sitemap](${abs('/sitemap.xml')})
`;
}

export function llmsFull() {
  const svc = services.filter((s) => !v2urls.has(`/services/${s[0]}/`)).map((s) => { const d = serviceDetails[s[0]]; return `## ${s[1]}\nURL: ${abs(`/services/${s[0]}/`)}\n\n${d.answer}\n\n${d.intro}\n\nIncludes:\n${d.includes.map((x) => `- ${x}`).join('\n')}\n\nFor:\n${d.who.map((x) => `- ${x}`).join('\n')}\n\nAvailable in: ${cities.map((c) => `${c} (${abs(`/services/${s[0]}/${c.toLowerCase()}/`)})`).join(', ')}\n\n${d.faqs.map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}`; }).join('\n\n');
  const cty = cities.filter((c) => !v2urls.has(`/cities/${c.toLowerCase()}/`)).map((c) => `## Nursing care in ${c}, ${cityDetails[c].province}\nURL: ${abs(`/cities/${c.toLowerCase()}/`)}\n\n${cityDetails[c].note}\nAreas: ${cityDetails[c].areas.join(', ')}\n\n${cityFaq(c).map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}`).join('\n\n');
  const art = posts.map((p) => { const d = articleDetails[p[0]]; return `## ${p[1]}\nURL: ${abs(`/resources/${p[0]}/`)}\nPublished: ${d.date}\n\n${d.description}\n\nKey takeaways:\n${d.takeaways.map((x) => `- ${x}`).join('\n')}\n\n${d.sections.map(([h, t]) => `### ${h}\n${t}`).join('\n\n')}\n\n(General information only, not medical advice.)`; }).join('\n\n');
  const ext = [...extraPages.values()].map((p) => `## ${p.h1.replace(/&amp;/g, '&')}\nURL: ${abs(p.key)}\n\n${p.answer[1]}\n\n${p.intro}\n\n${p.faqs.slice(0, 4).map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}`).join('\n\n');
  return `${llms()}\n\n# Frequently asked questions\n\n${[...homeV2.faqs, ...allFaq()].map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}\n\n# Services in detail\n\n${svc}\n\n# More services, equipment, staffing and areas\n\n${ext}\n\n# Cities\n\n${cty}\n\n# Guides\n\n${art}\n`;
}
