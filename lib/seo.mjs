// Page metadata + schema.org JSON-LD for every route.
import { services, cities, posts, faq } from './content.mjs';
import { findNurse, nurseList, nurseUrl, nurseMeta, nurseJsonLd } from './nurses.mjs';
import { serviceDetails, cityDetails, articleDetails, generalFaq } from './seo-content.mjs';
import forNursesV2 from './v2/for-nurses.mjs';
import hireV2 from './v2/hire.mjs';
import nursesV2 from './v2/nurses.mjs';
import aboutV2 from './v2/about.mjs';
import contactV2 from './v2/contact.mjs';
import faqV2 from './v2/faq.mjs';
const CORE = { hire: hireV2, nurses: nursesV2, about: aboutV2, contact: contactV2, faq: faqV2 };
import homeV2 from './v2/home.mjs';
import { site, abs, hasAddress } from './site.mjs';
import { serviceLong } from './long-services.mjs';
import { cityLong } from './long-cities.mjs';
import { articleLong, articleFaq } from './long-articles.mjs';
import { pageLong, moreFaq } from './long-pages.mjs';
import { applyMeta, openJobs } from './overrides.mjs';
import { getPage, allServices, ceo } from './catalog.mjs';

export const slugCity = (c) => c.toLowerCase();
export const findService = (slug) => services.find((s) => s[0] === slug);
export const findCity = (slug) => cities.find((c) => slugCity(c) === slug);
export const findPost = (slug) => posts.find((p) => p[0] === slug);
export const urlOf = (path = []) => '/' + path.join('/') + (path.length ? '/' : '');
export const allFaq = () => [...generalFaq, ...faq];
export const pageKeywords = (path = []) => {
  const X = getPage(path); if (X) return X.keywords;
  const [a, b, c] = path;
  if (a === 'services' && b && c) { const s = findService(b), city = findCity(c); return [`${s[1]} in ${city}`, `${serviceDetails[b].keyword} in ${city}`, `nurse in ${city}`, `hire a nurse in ${city}`, `home nurse in ${city}`, `24 hour nurse in ${city}`, `female nurse in ${city}`]; }
  if (a === 'nurses' && b) return findNurse(b) ? nurseMeta(findNurse(b)).keywords : [];
  if (a === 'privacy') return ['privacy policy', 'HireNurse.pk'];
  if (a === 'terms') return ['terms & conditions', 'HireNurse.pk'];
  if (a === 'services' && b) return serviceLong[b].keywords;
  if (a === 'cities' && b) return cityLong[findCity(b)].keywords;
  if (a === 'resources' && b) return articleLong[b].keywords;
  if (!a) return homeV2.keywords;
  if (a === 'for-nurses' && !b) return forNursesV2.keywords;
  if (CORE[a] && !b) return CORE[a].keywords;
  const key = !a ? 'home' : a;
  return pageLong[key] ? pageLong[key].keywords : null;
};

const ORG_ID = abs('/#organization');
const CEO_ID = abs('/about/ceo/#person');
const personNode = () => clean({ '@type': 'Person', '@id': CEO_ID, name: ceo.name, alternateName: ceo.alternateNames, jobTitle: 'Founder & CEO', description: ceo.answer, url: abs('/about/ceo/'), image: ceo.photo ? abs(`/images/${ceo.photo}.webp`) : undefined, worksFor: { '@id': ORG_ID }, homeLocation: { '@type': 'City', name: 'Islamabad', containedInPlace: { '@type': 'Country', name: 'Pakistan' } }, knowsAbout: ceo.knowsAbout, knowsLanguage: ['ur', 'en'], sameAs: [ceo.linkedin, ceo.instagram] });
const SITE_ID = abs('/#website');
const clip = (s, n = 158) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)) + '…');

export const meta = (path = []) => applyMeta(metaBase(path), path);
function metaBase(path = []) {
  const X = getPage(path);
  if (X) return { title: X.title, description: clip(X.description), keywords: X.keywords, type: X.kind === 'person' ? 'profile' : 'website', image: `/images/${X.image || 'home'}.webp`, noindex: false, geo: X.geo || null, canonical: abs(urlOf(path)) };
  const [a, b, c] = path;
  let title = homeV2.title;
  let description = homeV2.description;
  let keywords = homeV2.keywords;
  let type = 'website';
  let image = site.ogImage;
  let noindex = false;
  let geo = null;

  if (a === 'services' && b && c) {
    const s = findService(b), city = findCity(c), d = serviceDetails[b];
    title = `${s[1]} in ${city} | Hire a Nurse`;
    description = clip(`${s[1]} in ${city}: hire qualified nurses for day, night, 12 & 24-hour shifts in ${cityDetails[city].areas.slice(0, 4).join(', ')} and across ${city}. Free quote.`);
    keywords = [`${d.keyword} ${city}`, `${s[1]} ${city}`, `nurse in ${city}`, `home nurse ${city}`, `hire nurse ${city}`];
    image = `/images/${s[3]}.webp`;
    geo = city;
  } else if (a === 'services' && b) {
    const s = findService(b), d = serviceDetails[b];
    title = `${s[1]} in Pakistan | Hire a Nurse`;
    description = clip(d.answer);
    keywords = [d.keyword, `${d.keyword} Pakistan`, `${s[1]} nurse`, ...cities.map((x) => `${d.keyword} ${x}`)];
    image = `/images/${s[3]}.webp`;
  } else if (a === 'services') {
    title = 'Home Healthcare Services in Pakistan | Nursing, Care & Therapy';
    description = 'Home nursing, patient attendants, physiotherapy, doctor visits, elderly, stroke, dementia and palliative care, baby nurses and hospital staffing across Pakistan.';
  } else if (a === 'cities' && b) {
    const city = findCity(b), d = cityDetails[city];
    title = `Hire a Nurse in ${city} | Home Nursing Care`;
    description = clip(`Hire home nurses in ${city} for elderly, post-surgery, mother & baby and ICU care. Serving ${d.areas.slice(0, 4).join(', ')} and all of ${city}.`);
    keywords = [`nurse in ${city}`, `home nursing ${city}`, `hire nurse ${city}`, `elderly care ${city}`, `ICU nurse at home ${city}`, ...d.areas.slice(0, 6).map((x) => `nurse ${x} ${city}`)];
    geo = city;
  } else if (a === 'cities') {
    title = 'Nursing Care Across Pakistan | Cities We Serve';
    description = `Home nursing and hospital staffing in ${cities.join(', ')}. Choose your city to request a qualified nurse.`;
  } else if (a === 'resources' && b) {
    const p = findPost(b), d = articleDetails[b];
    title = p[1];
    description = clip(d.description);
    keywords = [p[2], p[1]];
    type = 'article';
    image = `/images/${p[3]}.webp`;
  } else if (a === 'resources') {
    title = 'Health & Care Resources | Nursing Guides for Families';
    description = 'Practical guides on newborn care, chronic illness management, post-surgery recovery at home and nursing careers in Pakistan.';
  } else if (a === 'nurses' && b) {
    const n = findNurse(b), nm = n ? nurseMeta(n) : null;
    title = nm ? nm.title : 'Nurse profile';
    description = nm ? nm.description : '';
    type = 'profile';
    if (n) image = n.photos[0]; else noindex = true;
  } else if (a === 'nurses') {
    title = CORE.nurses.title;
    description = CORE.nurses.description;
    keywords = CORE.nurses.keywords;
  } else if (a === 'hire') {
    title = CORE.hire.title;
    description = CORE.hire.description;
    keywords = CORE.hire.keywords;
  } else if (a === 'for-nurses') {
    title = forNursesV2.title;
    description = forNursesV2.description;
    keywords = forNursesV2.keywords;
  } else if (a === 'about') {
    title = CORE.about.title;
    description = CORE.about.description;
    keywords = CORE.about.keywords;
  } else if (a === 'faq') {
    title = CORE.faq.title;
    description = CORE.faq.description;
    keywords = CORE.faq.keywords;
  } else if (a === 'contact') {
    title = CORE.contact.title;
    description = CORE.contact.description;
    keywords = CORE.contact.keywords;
  } else if (a === 'nurse-login') {
    title = 'Nurse Login';
    description = 'Log in to your HireNurse.pk nurse account to complete your profile, add photos and upload documents.';
    noindex = true;
  } else if (a === 'privacy') {
    title = 'Privacy Policy';
    description = 'How HireNurse.pk handles information submitted through this website.';
  } else if (a === 'terms') {
    title = 'Terms & Conditions';
    description = 'Terms and conditions for using the HireNurse.pk website.';
  }
  keywords = pageKeywords(path) || keywords;
  return { title, description, keywords, type, image, noindex, geo, canonical: abs(urlOf(path)) };
}

// -- JSON-LD -------------------------------------------------------------------
const postal = () => hasAddress() ? { '@type': 'PostalAddress', streetAddress: site.address.street, addressLocality: site.address.locality, addressRegion: site.address.region || undefined, postalCode: site.address.postalCode || undefined, addressCountry: site.address.country } : undefined;
const cityPlace = (c) => ({ '@type': 'City', name: c, containedInPlace: { '@type': 'AdministrativeArea', name: cityDetails[c].province, containedInPlace: { '@type': 'Country', name: 'Pakistan' } }, geo: { '@type': 'GeoCoordinates', latitude: cityDetails[c].lat, longitude: cityDetails[c].lng } });
const clean = (o) => JSON.parse(JSON.stringify(o)); // drops undefined

export function organization() {
  const contact = site.phone || site.email ? [{ '@type': 'ContactPoint', contactType: 'customer service', telephone: site.phone || undefined, email: site.email || undefined, areaServed: 'PK', availableLanguage: ['English', 'Urdu'] }] : undefined;
  return clean({
    '@type': hasAddress() ? ['EmploymentAgency', 'Organization'] : 'Organization',
    '@id': ORG_ID,
    name: site.name,
    legalName: site.legalName,
    url: abs('/'),
    logo: { '@type': 'ImageObject', url: abs(site.logo), width: 512, height: 512 },
    image: abs(site.ogImage),
    description: site.description,
    slogan: site.tagline,
    telephone: site.phone || undefined,
    email: site.email || undefined,
    address: postal(),
    geo: site.geo ? { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng } : undefined,
    openingHours: site.openingHours.length ? site.openingHours : undefined,
    foundingDate: site.foundingDate || undefined,
    sameAs: site.sameAs.length ? site.sameAs : undefined,
    contactPoint: contact,
    areaServed: cities.map((c) => ({ '@type': 'City', name: c })),
    founder: { '@id': CEO_ID },
    employee: { '@id': CEO_ID },
    knowsAbout: ['Patient care attendants', 'Physiotherapy at home', 'Medical equipment rental', 'Healthcare staffing', 'Elderly parents care for overseas Pakistanis', 'Home nursing care', 'Hospital nurse staffing', 'Elderly care', 'Postnatal and newborn care', 'Post-operative care', 'ICU and critical care nursing', 'Palliative care'],
    knowsLanguage: ['en', 'ur'],
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Home healthcare services', itemListElement: allServices.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name, url: abs(s.href) } })) },
  });
}

const website = () => ({ '@type': 'WebSite', '@id': SITE_ID, url: abs('/'), name: site.name, description: site.description, inLanguage: site.language, publisher: { '@id': ORG_ID } });

function breadcrumbs(path) {
  const X = getPage(path); if (X) return X.crumbs;
  const items = [{ name: 'Home', url: '/' }];
  const [a, b, c] = path;
  const label = { services: 'Services', cities: 'Cities', resources: 'Resources', nurses: 'Find Professionals', hire: 'Hire a Nurse', 'for-nurses': 'For Nurses', about: 'About Us', faq: 'FAQs', contact: 'Contact', privacy: 'Privacy Policy', terms: 'Terms & Conditions' };
  if (a) items.push({ name: label[a] || a, url: urlOf([a]) });
  if (b) items.push({ name: a === 'services' ? findService(b)[1] : a === 'cities' ? findCity(b) : a === 'resources' ? findPost(b)[1] : a === 'nurses' ? (findNurse(b)?.name || 'Nurse profile') : b, url: urlOf([a, b]) });
  if (c) items.push({ name: findCity(c), url: urlOf(path) });
  return items;
}
export const crumbs = breadcrumbs;

const faqPage = (list, url) => ({ '@type': 'FAQPage', '@id': abs(url) + '#faq', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '') } })) });

const serviceNode = (s, city) => {
  const d = serviceDetails[s[0]];
  const url = city ? `/services/${s[0]}/${slugCity(city)}/` : `/services/${s[0]}/`;
  return {
    '@type': 'Service',
    '@id': abs(url) + '#service',
    name: city ? `${s[1]} in ${city}` : s[1],
    serviceType: s[1],
    description: d.answer,
    url: abs(url),
    image: abs(`/images/${s[3]}.webp`),
    provider: { '@id': ORG_ID },
    areaServed: city ? cityPlace(city) : cities.map(cityPlace),
    audience: { '@type': 'Audience', audienceType: d.who.join(', ') },
    hasOfferCatalog: { '@type': 'OfferCatalog', name: `${s[1]}: what\x27s included`, itemListElement: d.includes.map((x) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: x } })) },
    availableChannel: { '@type': 'ServiceChannel', serviceUrl: abs('/hire/'), availableLanguage: ['English', 'Urdu'] },
  };
};

export function jsonld(path = []) {
  const ld = jsonldBase(path);
  const jobs = openJobs();
  if (jobs.length && ['healthcare-jobs', 'for-nurses'].includes(path[0]) && path.length === 1) {
    const today = new Date().toISOString().slice(0, 10);
    for (const [i, j] of jobs.entries()) ld['@graph'].push({ '@type': 'JobPosting', '@id': abs(urlOf(path)) + '#job-' + (i + 1), title: j.title, description: j.description || j.title, datePosted: j.posted || today, ...(j.validThrough ? { validThrough: j.validThrough } : {}), employmentType: { 'Full time': 'FULL_TIME', 'Part time': 'PART_TIME', Contract: 'CONTRACTOR', Temporary: 'TEMPORARY' }[j.type] || 'OTHER', hiringOrganization: { '@type': 'Organization', name: site.name, sameAs: site.url, logo: abs(site.logo) }, jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: j.city || 'Islamabad', addressCountry: 'PK' } } });
  }
  return ld;
}
function jsonldBase(path = []) {
  const [a, b, c] = path;
  const m = meta(path);
  const url = urlOf(path);
  const X = getPage(path);
  if (X) return extraJsonld(X, m, url);
  const page = { '@type': a === 'faq' ? ['WebPage', 'FAQPage'] : a === 'about' ? 'AboutPage' : a === 'contact' ? 'ContactPage' : (a && !b && ['services', 'cities', 'resources', 'nurses'].includes(a)) ? 'CollectionPage' : 'WebPage', '@id': abs(url) + '#webpage', url: abs(url), name: m.title, description: m.description, inLanguage: site.language, isPartOf: { '@id': SITE_ID }, about: { '@id': ORG_ID }, primaryImageOfPage: { '@type': 'ImageObject', url: abs(m.image) }, breadcrumb: { '@id': abs(url) + '#breadcrumb' }, speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.answer-box'] } };
  const graph = [organization(), website(), page];
  const bc = breadcrumbs(path);
  if (path.length) graph.push({ '@type': 'BreadcrumbList', '@id': abs(url) + '#breadcrumb', itemListElement: bc.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: abs(x.url) })) });
  if (a === 'nurses' && b && findNurse(b)) { graph[2] = { ...nurseJsonLd(findNurse(b)), breadcrumb: { '@id': abs(url) + '#breadcrumb' }, inLanguage: site.language }; return { '@context': 'https://schema.org', '@graph': graph }; }
  if (a === 'nurses' && !b && nurseList.length) graph.push({ '@type': 'ItemList', '@id': abs(url) + '#profiles', name: 'Nurse profiles', numberOfItems: nurseList.length, itemListElement: nurseList.map((n, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(nurseUrl(n)), name: n.name })) });

  if (!a) {
    graph.push(faqPage(homeV2.faqs, '/'));
    graph.push({ '@type': 'ItemList', name: 'Nursing services', itemListElement: services.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/services/${s[0]}/`), name: s[1] })) });
  } else if (a === 'services' && b) {
    const s = findService(b);
    graph.push(serviceNode(s, c && findCity(c)));
    const city = c && findCity(c);
    graph.push(faqPage(city ? cityServiceFaq(s, city) : serviceDetails[b].faqs, url));
  } else if (a === 'services') {
    graph.push({ '@type': 'ItemList', itemListElement: allServices.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(s.href), name: s.name })) });
  } else if (a === 'cities' && b) {
    const city = findCity(b);
    graph.push({ '@type': 'Service', '@id': abs(url) + '#service', name: `Nursing care in ${city}`, serviceType: 'Nurse staffing and home nursing care', provider: { '@id': ORG_ID }, areaServed: { ...cityPlace(city), containsPlace: cityDetails[city].areas.map((x) => ({ '@type': 'Place', name: `${x}, ${city}` })) }, url: abs(url) });
    graph.push(faqPage(cityFaq(city), url));
  } else if (a === 'cities') {
    graph.push({ '@type': 'ItemList', itemListElement: cities.map((c2, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/cities/${slugCity(c2)}/`), name: `Nursing care in ${c2}` })) });
  } else if (a === 'resources' && b) {
    const p = findPost(b), d = articleDetails[b];
    graph.push(faqPage(articleFaq[b], url));
    graph.push({ '@type': 'Article', '@id': abs(url) + '#article', headline: p[1], description: d.description, image: abs(`/images/${p[3]}.webp`), datePublished: d.date, dateModified: d.date, author: { '@type': 'Organization', name: `${site.name} Editorial Team`, url: abs('/about/') }, publisher: { '@id': ORG_ID }, mainEntityOfPage: { '@id': abs(url) + '#webpage' }, articleSection: p[2], inLanguage: site.language, wordCount: [d.description, ...d.sections.flat(), ...d.takeaways].join(' ').split(/\s+/).length });
  } else if (a === 'resources') {
    graph.push({ '@type': 'ItemList', itemListElement: posts.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/resources/${p[0]}/`), name: p[1] })) });
  } else if (a === 'faq') {
    Object.assign(page, { mainEntity: faqPage(faqV2.groups.flatMap((g) => g[1]), url).mainEntity });
  } else if (a === 'for-nurses') {
    graph.push(faqPage(forNursesV2.faqs, url));
  } else if (['about', 'contact', 'nurses'].includes(a) && !b) {
    graph.push(faqPage(CORE[a].faqs, url));
  } else if (a === 'hire') {
    graph.push({ '@type': 'HowTo', name: 'How to hire a nurse in Pakistan', step: [['Post your requirement', 'Tell us your care needs, city and preferred timing.'], ['Get suitable matches', 'Receive suitable qualified nurse options for your requirement.'], ['Hire & start care', 'Confirm the nurse, schedule and quote, then start care at home or in hospital.']].map(([n, t], i) => ({ '@type': 'HowToStep', position: i + 1, name: n, text: t })) });
    graph.push(faqPage(hireV2.faqs, url));
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

function extraJsonld(X, m, url) {
  const sc = X.schema || {};
  const page = { '@type': sc.type === 'CollectionPage' ? 'CollectionPage' : 'WebPage', '@id': abs(url) + '#webpage', url: abs(url), name: m.title, description: m.description, inLanguage: site.language, isPartOf: { '@id': SITE_ID }, about: { '@id': ORG_ID }, primaryImageOfPage: { '@type': 'ImageObject', url: abs(m.image) }, breadcrumb: { '@id': abs(url) + '#breadcrumb' }, speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.answer-box'] } };
  if (sc.type === 'Person') { page['@type'] = 'ProfilePage'; page.mainEntity = { '@id': CEO_ID }; page.dateModified = '2026-12-16'; }
  const graph = [organization(), website(), page, { '@type': 'BreadcrumbList', '@id': abs(url) + '#breadcrumb', itemListElement: X.crumbs.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: abs(x.url) })) }];
  const city = sc.city || X.geo;
  const area = city ? (sc.place ? { '@type': 'Place', name: `${sc.place}, ${city}`, containedInPlace: cityPlace(city) } : cityPlace(city)) : cities.map(cityPlace);
  if (sc.type === 'Service') graph.push(clean({ '@type': 'Service', '@id': abs(url) + '#service', name: X.h1.replace(/&amp;/g, '&'), serviceType: sc.serviceType, description: X.answer[1], url: abs(url), image: abs(m.image), provider: { '@id': ORG_ID }, areaServed: area, audience: sc.who ? { '@type': 'Audience', audienceType: sc.who.join(', ') } : undefined, hasOfferCatalog: sc.includes ? { '@type': 'OfferCatalog', name: `${sc.serviceType}: what is included`, itemListElement: sc.includes.map((x) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: x } })) } : undefined, availableChannel: { '@type': 'ServiceChannel', serviceUrl: abs('/hire/'), availableLanguage: ['English', 'Urdu'] } }));
  if (sc.type === 'Person') graph.push(personNode());
  if (sc.type === 'Article') graph.push({ '@type': 'Article', '@id': abs(url) + '#article', headline: X.h1.replace(/&amp;/g, '&'), description: m.description, image: abs(m.image), datePublished: sc.date || '2026-12-18', dateModified: sc.date || '2026-12-18', author: { '@type': 'Organization', name: `${site.name} Editorial Team`, url: abs('/about/') }, publisher: { '@id': ORG_ID }, mainEntityOfPage: { '@id': abs(url) + '#webpage' }, articleSection: sc.section || 'Guides', inLanguage: site.language });
  if (sc.type === 'Product') graph.push({ '@type': 'Service', '@id': abs(url) + '#service', name: `${sc.name} on rent or for sale`, serviceType: 'Medical equipment rental and sale', description: X.answer[1], url: abs(url), image: abs(m.image), provider: { '@id': ORG_ID }, areaServed: cities.map(cityPlace) });
  if (X.related) graph.push({ '@type': 'ItemList', name: X.relatedTitle || 'Related', itemListElement: X.related.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, url: abs(u) })) });
  if (X.faqs && X.faqs.length) graph.push(faqPage(X.faqs, url));
  return { '@context': 'https://schema.org', '@graph': graph };
}

export function cityFaq(city) {
  const d = cityDetails[city];
  return [
    [`How can I hire a nurse at home in ${city}?`, `Submit a request on HireNurse.pk with the type of care, your area in ${city}, the shift you need and the start date. The team confirms suitable nurse options and a quote before care begins.`],
    [`Which areas of ${city} are covered?`, `Requests are accepted across ${city}, including ${d.areas.join(', ')}, and nearby localities.`],
    [`Can I get a 24-hour nurse in ${city}?`, `Yes. Day, night, 12-hour and 24-hour live-in nursing can be requested in ${city}, subject to availability.`],
    [`What nursing services are available in ${city}?`, `Home nursing care, elderly care, mother & baby care, post-surgery care, specialized/ICU care at home, and hospital staffing for facilities in ${city}.`],
  ];
}

export function cityServiceFaq(s, city) {
  const d = serviceDetails[s[0]];
  return [
    [`How do I book ${s[1].toLowerCase()} in ${city}?`, `Request ${s[1].toLowerCase()} on HireNurse.pk by selecting ${city}, your area, the shift and start date. You receive suitable nurse options and a quote before any booking is confirmed.`],
    [`Which areas of ${city} are served for ${s[1].toLowerCase()}?`, `${s[1]} can be requested across ${city}, including ${cityDetails[city].areas.slice(0, 8).join(', ')} and nearby areas.`],
    ...d.faqs.slice(0, 2),
  ];
}

// Every indexable route for the sitemap and llms.txt
export function indexablePaths(paths) {
  return [[], ...paths].filter((p) => !meta(p).noindex);
}
