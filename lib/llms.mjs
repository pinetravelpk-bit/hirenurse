import { services, cities, posts } from './content.mjs';
import { serviceDetails, cityDetails, articleDetails } from './seo-content.mjs';
import { site, abs } from './site.mjs';
import { allFaq, cityFaq } from './seo.mjs';

const contact = () => [site.phone && `- Phone: ${site.phone}`, site.whatsapp && `- WhatsApp: https://wa.me/${site.whatsapp}`, site.email && `- Email: ${site.email}`, `- Contact page: ${abs('/contact/')}`].filter(Boolean).join('\n');

export function llms() {
  return `# ${site.name}

> ${site.description}

${site.name} is a nurse staffing and matching platform in Pakistan (not a hospital or emergency service). Families request home nurses; hospitals and clinics request staff nurses; nurses register for work. Shifts: day, night, 12-hour, 24-hour (live-in). Quotes and availability are confirmed before booking.

## Services
${services.map((s) => `- [${s[1]}](${abs(`/services/${s[0]}/`)}): ${serviceDetails[s[0]].answer}`).join('\n')}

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
  const svc = services.map((s) => { const d = serviceDetails[s[0]]; return `## ${s[1]}\nURL: ${abs(`/services/${s[0]}/`)}\n\n${d.answer}\n\n${d.intro}\n\nIncludes:\n${d.includes.map((x) => `- ${x}`).join('\n')}\n\nFor:\n${d.who.map((x) => `- ${x}`).join('\n')}\n\nAvailable in: ${cities.map((c) => `${c} (${abs(`/services/${s[0]}/${c.toLowerCase()}/`)})`).join(', ')}\n\n${d.faqs.map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}`; }).join('\n\n');
  const cty = cities.map((c) => `## Nursing care in ${c}, ${cityDetails[c].province}\nURL: ${abs(`/cities/${c.toLowerCase()}/`)}\n\n${cityDetails[c].note}\nAreas: ${cityDetails[c].areas.join(', ')}\n\n${cityFaq(c).map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}`).join('\n\n');
  const art = posts.map((p) => { const d = articleDetails[p[0]]; return `## ${p[1]}\nURL: ${abs(`/resources/${p[0]}/`)}\nPublished: ${d.date}\n\n${d.description}\n\nKey takeaways:\n${d.takeaways.map((x) => `- ${x}`).join('\n')}\n\n${d.sections.map(([h, t]) => `### ${h}\n${t}`).join('\n\n')}\n\n(General information only, not medical advice.)`; }).join('\n\n');
  return `${llms()}\n\n# Frequently asked questions\n\n${allFaq().map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}\n\n# Services in detail\n\n${svc}\n\n# Cities\n\n${cty}\n\n# Guides\n\n${art}\n`;
}
