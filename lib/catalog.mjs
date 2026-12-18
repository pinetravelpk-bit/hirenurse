// Registry of all expanded pages (new services, equipment, visits, staffing, jobs,
// overseas care, packages and area pages). Each entry is a plain page object that
// render.mjs (landing) and seo.mjs (meta + JSON-LD) both read.
import { services, cities } from './content.mjs';
import { serviceDetails, cityDetails } from './seo-content.mjs';
import { cityLong } from './long-cities.mjs';
import { modules } from './long-modules.mjs';
import { servicesA } from './x-services-a.mjs';
import { servicesB } from './x-services-b.mjs';
import { equipHub, equipRent, equipBuy, equipItems } from './x-equipment.mjs';
import { visitsHub, visitItems } from './x-visits.mjs';
import { staffHub, staffRoles, jobsHub, jobCats } from './x-staffing.mjs';
import { overseas, packages, areas } from './x-overseas.mjs';
import { ceo } from './x-people.mjs';
import { v2pages } from './v2/index.mjs';
import { carePrices, visitPrices, equipmentPrices, overseasPlans, range, PRICE_NOTE } from './pricing.mjs';

const slugCity = (c) => c.toLowerCase();
export const newServices = [...servicesA, ...servicesB];
export const catNames = { home: 'Home Healthcare', specialized: 'Specialized Care', mother: 'Mother & Baby', therapy: 'Therapy & Rehab' };
const allPrice = { ...carePrices, ...visitPrices };
const priceLabel = { attendant12: 'Patient attendant, 12 hours', attendant24: 'Patient attendant, 24-hour live-in', caregiver12: 'Caregiver, 12 hours', nurse12: 'Diploma nurse, 12 hours', nurse24: 'Nurse, 24-hour care', bsn12: 'BSN nurse, 12 hours', icu12: 'ICU-experienced nurse, 12 hours', babynurse12: 'Newborn baby nurse, 12 hours', hospitalAttendant12: 'Hospital attendant', nursingVisit: 'Nursing visit', woundDressing: 'Wound dressing visit', injection: 'Injection at home', ivTherapy: 'IV drip at home', catheterCare: 'Catheter care visit', postSurgeryVisit: 'Post-surgery follow-up', physioSession: 'Physiotherapy session', doctorVisit: 'Doctor home visit', labCollection: 'Home sample collection', speechSession: 'Speech therapy session', otSession: 'Occupational therapy session', dietConsult: 'Dietitian consultation', ambulanceCity: 'Ambulance, within the city', escortDay: 'Medical escort', medicineDelivery: 'Medicine delivery' };
const rows = (keys) => keys.map((k) => [priceLabel[k], range(allPrice[k]), allPrice[k].unit]);

// Combined service list used by menus, forms and hubs: [slug, name, short, img, icon, cat, href]
const oldCat = { 'home-nursing-care': 'home', 'hospital-staffing': 'staffing', 'elderly-care': 'home', 'mother-baby-care': 'mother', 'post-surgery-care': 'specialized', 'specialized-care': 'specialized' };
export const allServices = [
  ...services.map((s) => ({ slug: s[0], name: s[1], short: s[2], img: s[3], icon: s[4], cat: oldCat[s[0]], href: `/services/${s[0]}/` })),
  ...newServices.map((s) => ({ slug: s.slug, name: s.name, short: s.short, img: s.img, icon: s.icon, cat: s.cat, href: `/services/${s.slug}/` })),
  { slug: 'medical-equipment', name: 'Medical Equipment Rental', short: 'Hospital beds, oxygen, wheelchairs and more, to rent or buy.', img: 'hospital', icon: 'settings', cat: 'home', href: '/medical-equipment/' },
];
const svcByName = (slug) => allServices.find((s) => s.slug === slug);
const link = (slug) => { const s = svcByName(slug); return `[${s.name.toLowerCase()}](${s.href})`; };

// -- Shared sections ------------------------------------------------------------
const twinAreas = areas.map((a) => `[${a.name}](/cities/${slugCity(a.city)}/${a.slug}/)`).join(', ');
const S = {
  standards: (name) => [`Clinical standards and licensed partners`, `${name} is arranged through qualified professionals and appropriately licensed healthcare partners. Nurses hold recognised nursing qualifications and current PNMC registration; doctors are PMDC-registered; physiotherapists and allied professionals hold recognised degrees or diplomas. We check documents, identity and references before anyone is placed.

Clinical procedures follow the treating doctor's instructions and any prescription requirements. HireNurse.pk coordinates care and supervises placements; it does not diagnose or prescribe, and it is not an emergency service. If the patient's condition changes, we advise the family to contact the treating doctor, and in an emergency to call 1122.`],
  howToBook: (name, kind = 'request') => [`How to book ${name.toLowerCase()}`, `1. [Send a ${kind}](/hire/) with the patient's age, condition, city and area, and the help you need.
2. Share the doctor's notes or prescription if clinical tasks are involved.
3. We confirm suitable professionals, the schedule and a written quote, usually the same day.
4. You can speak to the suggested professional by phone or video before confirming, or book an [online interview](/hire/#interview).
5. Care begins on the agreed date, and a coordinator checks in during the first week.

If anything is not right, tell us early. We discuss changes and can arrange a [replacement](/contact/#replacement).`],
  cities: (name, href) => [`${name} in your city`, `${name} is arranged in ${cities.map((c) => `[${c}](/cities/${slugCity(c)}/)`).join(', ')}. In Islamabad and Rawalpindi we have dedicated coverage in ${twinAreas}.

We try to match professionals who live within reach of the patient, which helps punctuality for shift-based care and makes short-notice changes easier. Requests from other cities are reviewed case by case; [contact us](/contact/) with your location.`],
  pricing: (name, keys) => [`${name}: estimated charges`, `${keys.map((k) => `- **${priceLabel[k]}:** ${range(allPrice[k])} ${allPrice[k].unit}`).join('\n')}

${PRICE_NOTE} Compare options with our [nursing cost calculator](/care-packages/#calculator) or see all [care packages](/care-packages/).`],
  prepare: (name) => [`Preparing the home before ${name.toLowerCase()} begins`, `A little preparation on the first day makes care safer and calmer for everyone. Before the professional arrives:

- Keep the doctor's latest notes, discharge summary and prescriptions in one folder.
- Write down the medicine times and any allergies, and keep medicines in one place.
- Clear a path to the bed, bathroom and chair, and add a night light if the patient walks at night.
- Arrange a comfortable place to sit or rest for a 12-hour or live-in carer, and agree meal arrangements.
- Share one family contact who makes decisions, plus a second person for when they are not available.

Tell the carer about the patient's routine: when they wake, what they like to eat, how they prefer to be addressed and anything that upsets them. Small details like these help the patient accept a new person faster. If equipment such as a [hospital bed](/medical-equipment/hospital-bed/) or [wheelchair](/medical-equipment/wheelchair/) is needed, we can arrange delivery before care starts.`],
  questions: (name) => [`Questions to ask before you book ${name.toLowerCase()}`, `Families who ask the right questions at the start usually have fewer problems later. Before confirming ${name.toLowerCase()}, ask:

1. What qualification and experience does the suggested professional have for this kind of patient?
2. Has their identity, registration and reference been checked, and can I see the summary?
3. What exactly is included in the daily duties, and what is not included?
4. What are the shift timings, the weekly off day and the plan for leave cover?
5. How is the monthly or per-visit fee calculated, and what is the notice period?
6. Who do I call if there is a problem, and how quickly can a replacement be arranged?

HireNurse.pk answers these in writing with your quote. If something is unclear, ask us before care begins, not after. You can also [compare costs](/care-packages/#calculator) or read our guide on [choosing the right care](/resources/).`],
  related: (title, slugs) => [title, slugs.map((sl) => { const s = svcByName(sl); return `### [${s.name}](${s.href})\n${s.short}`; }).join('\n\n')],
};

// -- Page builders ----------------------------------------------------------------
const pages = new Map();
const add = (p) => { p.key = '/' + p.path.join('/') + '/'; pages.set(p.key, p); };
const crumbsFor = (...pairs) => [{ name: 'Home', url: '/' }, ...pairs.map(([name, url]) => ({ name, url }))];
const relatedByCat = (s, n = 4) => allServices.filter((x) => x.cat === s.cat && x.slug !== s.slug).slice(0, n).map((x) => x.slug);

// New service pages
for (const s of newServices) {
  const rel = relatedByCat(s, 5);
  add({
    kind: 'service', path: ['services', s.slug], svcName: s.name, h1: `${s.name} in Pakistan`, sub: s.short,
    title: `${s.name} in Pakistan | HireNurse.pk`, description: s.answer, keywords: s.keywords, image: s.img, icon: s.icon,
    answer: [`What is ${s.name.toLowerCase().replace(/&amp;/g, '&')}?`, s.answer], intro: s.intro,
    lists: [[`What ${s.name.toLowerCase()} includes`, s.includes], ['Who it is for', s.who]],
    priceRows: rows(s.price),
    sections: [...s.sections, S.pricing(s.name, s.price), S.howToBook(s.name), S.standards(s.name), S.cities(s.name), S.related(`Services that work well with ${s.name.toLowerCase()}`, rel), S.prepare(s.name), S.questions(s.name), modules.verification(), modules.firstDay(), modules.emergency(), modules.overseas()],
    faqs: s.faqs, cta: { label: `Request ${s.name}`, service: s.name },
    related: [...cities.map((c) => [s.combo ? `${s.name} in ${c}` : `Nurse in ${c}`, s.combo ? `/services/${s.slug}/${slugCity(c)}/` : `/cities/${slugCity(c)}/`, 'pin'])],
    relatedTitle: s.combo ? `${s.name} by city` : 'Cities we serve',
    crumbs: crumbsFor(['Services', '/services/'], [s.name, `/services/${s.slug}/`]),
    schema: { type: 'Service', serviceType: s.name, includes: s.includes, who: s.who },
  });
  // City combos for high-demand services
  if (s.combo) cities.forEach((c, ci) => {
    const cd = cityDetails[c], cl = cityLong[c];
    const rot = s.sections.slice(0, -1).map((_, i, a) => a[(ci + i) % a.length]).slice(0, 4);
    const localAreas = areas.filter((a) => a.city === c);
    add({
      kind: 'combo', path: ['services', s.slug, slugCity(c)], svcName: s.name, city: c, h1: `${s.name} in ${c}`, sub: `${s.short.replace(/\.$/, '')} across ${c}.`,
      title: `${s.name} in ${c} | HireNurse.pk`, description: `${s.name} in ${c}: ${s.short.replace(/\.$/, '').toLowerCase()} in ${cd.areas.slice(0, 4).join(', ')} and across ${c}. Day, night and 24-hour options. Free written quote.`,
      keywords: [`${s.name} in ${c}`, `${s.keyword} in ${c}`, `${s.keyword} ${c}`, `home care in ${c}`, `24 hour ${s.keyword} in ${c}`, `female ${s.keyword} in ${c}`, `${s.keyword} charges in ${c}`],
      image: s.img, icon: s.icon, geo: c,
      answer: [`How do I book ${s.name.toLowerCase()} in ${c}?`, `To book ${s.name.toLowerCase()} in ${c}, send a request with your area, the patient's needs, the shift and start date. HireNurse.pk shares suitable, checked professionals and a written quote before care begins. Coverage includes ${cd.areas.slice(0, 6).join(', ')} and other areas of ${c}.`],
      intro: s.intro, lists: [[`What ${s.name.toLowerCase()} in ${c} includes`, s.includes], ['Who it is for', s.who]], priceRows: rows(s.price),
      sections: [
        [`${s.name} in ${c}: local overview`, `Families across ${c} contact HireNurse.pk when they need ${s.name.toLowerCase()} they can rely on. ${c}, in ${cd.province}, is ${cd.note.replace(/^The /, 'the ').replace(/\.$/, '')}. Our professionals work in ${cd.areas.slice(0, 8).join(', ')} and nearby areas of ${c}.

Many patients come home after treatment at hospitals such as ${cl.hospitals.slice(0, 4).join(', ')}. HireNurse.pk is not affiliated with these hospitals; we help families continue the doctor's plan at home.

To book ${s.name.toLowerCase()} in ${c}, [send a request](/hire/). You can also see [all care services in ${c}](/cities/${slugCity(c)}/) or read about [${s.name.toLowerCase()} across Pakistan](/services/${s.slug}/).`],
        [`Key facts: ${s.keyword} in ${c}`, `- **Service:** ${s.name} in ${c}, often searched as ${s.keyword} in ${c} or ${s.keyword} ${c}.
- **Shifts:** day, night, 12-hour and 24 hour ${s.keyword} in ${c} options, subject to availability.
- **Gender preference:** a female ${s.keyword} in ${c} or a male professional can be requested.
- **Coverage:** ${cd.areas.slice(0, 10).join(', ')} and other areas of ${c}.
- **Charges:** ${s.keyword} charges in ${c} start from ${range(allPrice[s.price[0]])} ${allPrice[s.price[0]].unit}, as an indicative estimate.
- **Booking:** submit the [request form](/hire/), receive options and a written quote, then confirm.

Most families also arrange home care in ${c} for related needs such as [home nursing](/services/home-nursing-care/${slugCity(c)}/), [elderly care](/services/elderly-care/${slugCity(c)}/) and [post-surgery care](/services/post-surgery-care/${slugCity(c)}/).`],
        ...rot,
        localAreas.length ? [`Areas we cover in and around ${c}`, `${localAreas.map((a) => `- **[${a.name}](/cities/${slugCity(c)}/${a.slug}/):** ${a.note}`).join('\n')}`] : null,
        S.pricing(s.name, s.price), modules.choosing(c), modules.cost(c), modules.verification(), modules.firstDay(), modules.emergency(),
      ].filter(Boolean),
      faqs: [[`How quickly can I get ${s.name.toLowerCase()} in ${c}?`, `Many requests in ${c} are confirmed the same or next day, depending on the area, shift and the patient's needs.`], [`Which areas of ${c} do you cover?`, `${cd.areas.join(', ')} and nearby areas of ${c}.`], ...s.faqs.slice(0, 3)],
      cta: { label: `Request ${s.name} in ${c}`, service: s.name, city: c },
      related: cities.filter((x) => x !== c).map((x) => [`${s.name} in ${x}`, `/services/${s.slug}/${slugCity(x)}/`, 'pin']), relatedTitle: `${s.name} in other cities`,
      crumbs: crumbsFor(['Services', '/services/'], [s.name, `/services/${s.slug}/`], [c, `/services/${s.slug}/${slugCity(c)}/`]),
      schema: { type: 'Service', serviceType: s.name, includes: s.includes, who: s.who, city: c },
    });
  });
}

// Equipment
const eqSupplies = (n) => [`Ordering ${n.toLowerCase()} the easy way`, `Most families order supplies again and again, so it helps to set up a simple routine. Tell us the patient's size, weight and the type of product the doctor or nurse recommends, and we suggest suitable brands and pack sizes from partner suppliers. Regular orders can be scheduled weekly or monthly so you never run out on a weekend or holiday.

- Check the size chart before a bulk order; a wrong size causes leaks and skin problems.
- Store supplies in a dry, clean cupboard away from sunlight.
- Keep at least a few days of stock, especially in winter or during strikes.
- Ask the home nurse to tell you when stock is running low.

Prices depend on brand and pack size and are confirmed before delivery. Payment can be made on delivery or by bank transfer, and overseas family members can order for parents in Pakistan.`];
const eq = { rentVsBuy: (n) => [`Rent or buy a ${n.toLowerCase()}?`, `If you expect to need a ${n.toLowerCase()} for less than four to six months, renting is usually cheaper: no large upfront cost, maintenance by the supplier, and collection when you are done. If the need is long-term or permanent, buying often costs less over a year. For uncertain recovery, start with rental; some suppliers allow you to switch to buying later. See all items to [rent equipment](/medical-equipment/rent/) or [buy equipment](/medical-equipment/buy/).`],
  delivery: (n) => [`Delivery, setup and pickup`, `Partner suppliers deliver the ${n.toLowerCase()} to your home, set it up and show the family or carer how to use it safely. Delivery is often possible the same day or next day in Lahore, Karachi, Islamabad, Rawalpindi, Peshawar, Multan and Faisalabad, depending on stock. In the twin cities we deliver to areas including ${twinAreas}. When a rental ends, the supplier collects the item at a time that suits you. Delivery and pickup charges depend on the area and floor, and are confirmed before booking.`],
  hygiene: (n) => [`Cleaning, safety and quality`, `Every rental ${n.toLowerCase()} is checked for safe function, cleaned and disinfected before delivery. Single-use items are never reused. Equipment comes from verified partner suppliers, not unknown sellers. If anything stops working, report it immediately; the supplier repairs or replaces it. Never attempt electrical repairs yourself, and follow the supplier's safety instructions.`],
  care: (n) => [`Care at home alongside your ${n.toLowerCase()}`, `Equipment works best with the right care. Many families combine equipment with a ${link('patient-care-attendants')}, a ${link('home-nursing-care')} nurse, ${link('physiotherapist-at-home')} or short [home nursing visits](/home-visits/). We can arrange equipment and staff together so everything is ready on the patient's first day home, including ${link('ambulance-booking')} for a safe transfer.`],
  terms: () => [`Rental terms in plain words`, `Rent is usually paid monthly in advance, with a refundable security deposit for most items. You can extend at any time; give a few days' notice to end the rental. Normal wear is expected; damage beyond normal use may be deducted from the deposit. All prices and terms are confirmed in writing by the supplier before delivery. ${PRICE_NOTE}`] };
const eqRows = (slug) => { const p = equipmentPrices[slug]; return [p.rent && ['Monthly rent', range(p.rent), p.rent.unit], p.buy && ['Purchase price', range(p.buy), p.buy.unit]].filter(Boolean); };
add({ kind: 'equipHub', path: ['medical-equipment'], h1: 'Medical Equipment Rental & Sale', sub: 'Hospital beds, oxygen concentrators, wheelchairs and home care equipment, to rent or buy.', title: 'Medical Equipment on Rent & Sale in Pakistan', description: equipHub.answer, keywords: equipHub.keywords, image: 'hospital', icon: 'settings',
  answer: ['Where can I rent or buy medical equipment in Pakistan?', equipHub.answer], intro: 'Choose Rent Equipment for short-term needs, or Buy Equipment for long-term and personal items. Every item page shows indicative rent and purchase prices.',
  priceRows: equipItems.filter((i) => equipmentPrices[i.slug].rent).map((i) => [i.name, range(equipmentPrices[i.slug].rent), 'rent per month']),
  equipGrid: true, sections: [...equipHub.sections, eq.terms(), S.howToBook('medical equipment', 'equipment request'), modules.firstDay(), modules.emergency()], faqs: equipHub.faqs, cta: { label: 'Request equipment', kind: 'equipment' },
  crumbs: crumbsFor(['Medical Equipment', '/medical-equipment/']), schema: { type: 'Service', serviceType: 'Medical equipment rental and sale', includes: equipItems.map((i) => i.name), who: ['Patients recovering at home', 'Bedridden patients', 'Clinics and care homes'] } });
for (const [slug, data, h1, isRent] of [['rent', equipRent, 'Rent Medical Equipment', true], ['buy', equipBuy, 'Buy Medical Equipment & Supplies', false]]) {
  add({ kind: 'equipList', path: ['medical-equipment', slug], h1, sub: isRent ? 'Monthly rental with delivery, setup and pickup.' : 'Equipment and supplies from verified partner suppliers.', title: `${h1} in Pakistan | HireNurse.pk`, description: data.answer, keywords: data.keywords, image: 'hospital', icon: isRent ? 'calendar' : 'coins',
    answer: [isRent ? 'How does medical equipment rental work?' : 'How do I buy medical equipment through HireNurse.pk?', data.answer], intro: isRent ? 'Rent only for the time the patient needs it. A refundable deposit and delivery charge are confirmed in writing before delivery.' : 'We help you choose the right model, confirm warranty and after-sales support, and arrange delivery to your door.',
    priceRows: equipItems.filter((i) => isRent ? equipmentPrices[i.slug].rent : equipmentPrices[i.slug].buy).map((i) => [i.name, range(isRent ? equipmentPrices[i.slug].rent : equipmentPrices[i.slug].buy), isRent ? 'rent per month' : equipmentPrices[i.slug].buy.unit]),
    equipGrid: isRent ? 'rent' : 'buy', sections: [...data.sections, isRent ? eq.terms() : eq.hygiene('equipment'), eq.rentVsBuy('medical equipment'), eq.delivery('equipment'), eq.care('equipment'), isRent ? null : eqSupplies('medical supplies'), S.cities(isRent ? 'Medical equipment rental' : 'Medical equipment delivery'), S.howToBook(isRent ? 'equipment rental' : 'equipment purchase', 'equipment request')], faqs: data.faqs,
    cta: { label: isRent ? 'Rent equipment' : 'Buy equipment', kind: 'equipment', mode: isRent ? 'Rent' : 'Buy' },
    crumbs: crumbsFor(['Medical Equipment', '/medical-equipment/'], [h1, `/medical-equipment/${slug}/`]), schema: { type: 'CollectionPage' } });
}
for (const it of equipItems) {
  const p = equipmentPrices[it.slug];
  add({ kind: 'equipItem', path: ['medical-equipment', it.slug], h1: `${it.name}${it.noRent ? '' : ' on Rent & Sale'}`, sub: it.answer.split('. ')[0] + '.', title: `${it.name}${it.noRent ? ' Delivery' : ' for Rent & Sale'} in Pakistan`, description: it.answer, keywords: it.keywords, image: null, icon: it.icon,
    answer: [`What is a ${it.name.toLowerCase()} used for?`, it.answer], intro: `${it.noRent ? 'Order' : 'Rent or buy'} a ${it.name.toLowerCase()} through HireNurse.pk with delivery from verified partner suppliers in major cities of Pakistan.`,
    lists: [['Who it helps', it.uses], ['What to check before you choose', it.check]], priceRows: eqRows(it.slug),
    sections: [...it.sections, it.noRent ? eqSupplies(it.name) : eq.rentVsBuy(it.name), eq.delivery(it.name), eq.hygiene(it.name), eq.care(it.name), it.noRent ? null : eq.terms(), S.howToBook(it.name, 'equipment request')].filter(Boolean),
    faqs: [...it.faqs, [`How much does a ${it.name.toLowerCase()} cost?`, `${p.rent ? `As an indicative estimate, rent is about ${range(p.rent)} ${p.rent.unit}` : ''}${p.rent && p.buy ? ', and ' : ''}${p.buy ? `${p.rent ? 'buying costs' : 'As an indicative estimate, it costs'} about ${range(p.buy)} ${p.buy.unit}` : ''}. The supplier confirms the exact price before delivery.`], ['Do you deliver in my city?', 'Delivery is arranged in Lahore, Karachi, Islamabad, Rawalpindi, Peshawar, Multan and Faisalabad, depending on stock.']],
    cta: { label: it.noRent ? `Order ${it.name.toLowerCase()}` : `Rent or buy a ${it.name.toLowerCase()}`, kind: 'equipment', item: it.name },
    related: equipItems.filter((x) => x.slug !== it.slug).map((x) => [x.name, `/medical-equipment/${x.slug}/`, x.icon]), relatedTitle: 'Other medical equipment',
    crumbs: crumbsFor(['Medical Equipment', '/medical-equipment/'], [it.name, `/medical-equipment/${it.slug}/`]), schema: { type: 'Product', name: it.name } });
}

// Home visits
const vs = { prescription: () => [`Prescriptions and safety checks`, `Clinical procedures at home follow medical orders. Injections, drips and IV medicines are given only against a valid prescription from a registered doctor that states the medicine, dose, route and frequency. The nurse checks the prescription, the medicine and its expiry, and the patient's condition before starting, and may pause the procedure and advise you to contact the doctor if the patient seems unwell. These services are arranged through qualified providers and licensed healthcare partners.`],
  ready: () => [`What to keep ready for the visit`, `- The doctor's prescription or discharge notes
- The prescribed medicine, fluids or kit, unless we arranged them through [medicine delivery](/services/medicine-delivery/) or [medical consumables](/medical-equipment/medical-consumables/)
- A clean, well-lit space near the patient and a place to wash hands
- A list of the patient's current medicines and allergies

The nurse brings gloves, swabs and a sharps container, and records what was done.`],
  repeat: (n) => [`Repeat and scheduled visits`, `Many patients need a ${n.toLowerCase()} more than once: daily for a course of treatment, every other day for dressings, or weekly for checks. Scheduled visits can be booked for a set number of days at a fixed time, and a regular nurse is assigned where possible so the patient sees a familiar face. If visits become daily and long, a 12-hour [home nurse](/services/home-nursing-care/) or a [patient attendant](/services/patient-care-attendants/) with nursing visits may be better value; we will tell you honestly.`] };
add({ kind: 'visitsHub', path: ['home-visits'], h1: 'On-Demand Home Healthcare Visits', sub: 'Book a nurse, physiotherapist or doctor for a single visit at home.', title: 'Home Nursing Visits | Injection, Drip & Dressing at Home', description: visitsHub.answer, keywords: visitsHub.keywords, image: 'home', icon: 'calendar',
  answer: ['What home healthcare visits can I book?', visitsHub.answer], intro: 'Short visits are ideal when the patient needs one task done well: an injection, a dressing, a drip, a catheter change, a blood test or a therapy session.',
  priceRows: rows(['nursingVisit', 'woundDressing', 'injection', 'ivTherapy', 'catheterCare', 'postSurgeryVisit', 'labCollection', 'physioSession', 'doctorVisit']), visitGrid: true, formKind: 'visit',
  sections: [...visitsHub.sections, S.standards('Home healthcare'), S.cities('Home healthcare visits'), modules.verification(), modules.emergency()], faqs: visitsHub.faqs, cta: { label: 'Book a home visit', kind: 'visit' },
  crumbs: crumbsFor(['Home Visits', '/home-visits/']), schema: { type: 'Service', serviceType: 'Home healthcare visits', includes: visitItems.map((v) => v.name), who: ['Patients at home', 'Elderly patients', 'Patients after discharge'] } });
for (const v of visitItems) add({ kind: 'visitItem', path: ['home-visits', v.slug], h1: `${v.name}`, sub: v.answer.split('. ')[0] + '.', title: `${v.name} | Book a Nurse Visit at Home`, description: v.answer, keywords: v.keywords, image: null, icon: v.icon,
  answer: [`What is a ${v.name.toLowerCase()}?`, v.answer], intro: `Book a ${v.name.toLowerCase()} in Lahore, Karachi, Islamabad, Rawalpindi, Peshawar, Multan or Faisalabad. A qualified nurse visits at a time that suits you.`,
  lists: [['What the visit includes', v.tasks]], priceRows: rows([v.price]),
  sections: [...v.sections, vs.prescription(), vs.ready(), vs.repeat(v.name), S.pricing(v.name, [v.price]), S.cities(v.name), modules.verification(), modules.emergency()],
  faqs: [['Is a prescription needed?', 'For injections, drips and IV medicines, yes. A registered doctor\x27s prescription is required.'], ['Can I book the same day?', 'Often yes, depending on the area and time. Booking ahead is best for repeat visits.'], [`How much does a ${v.name.toLowerCase()} cost?`, `As an indicative estimate, ${range(allPrice[v.price])} ${allPrice[v.price].unit}.`]],
  cta: { label: `Book a ${v.name.toLowerCase()}`, kind: 'visit', item: v.name }, formKind: 'visit',
  related: visitItems.filter((x) => x.slug !== v.slug).map((x) => [x.name, `/home-visits/${x.slug}/`, x.icon]), relatedTitle: 'Other home visits',
  crumbs: crumbsFor(['Home Visits', '/home-visits/'], [v.name, `/home-visits/${v.slug}/`]), schema: { type: 'Service', serviceType: v.name, includes: v.tasks, who: ['Patients at home'] } });

// Staffing
const stx = {
  contract: (n) => [`Contracts, fees and replacement terms`, `Every placement of ${n.toLowerCase()} starts with a short written agreement. It sets out the role, the number of staff, shift pattern, start date, the monthly or per-shift rate, and who pays salaries and statutory costs. For contract staffing we remain responsible for sourcing replacements when someone resigns or is absent for a long period; for permanent recruitment the agreement includes a free replacement period if the hire leaves early.

Fees are agreed before work starts. Temporary and contract staffing is usually billed monthly. Permanent recruitment is a one-time fee on successful placement. Bulk hiring for a new ward, school or facility can be priced as a project, and organisations with regular needs can take an employer subscription with priority matching. Payment by bank transfer with proper invoices is standard.`],
  onboarding: (n) => [`Onboarding and supervision`, `Good staff still need a clear start. Before the first shift of ${n.toLowerCase()}, we share each person's documents summary, emergency contact and agreed duties with your administrator. On day one we recommend a short induction: site tour, reporting lines, emergency procedures, record-keeping formats and the stock or equipment they will handle.

During the first month a coordinator checks in with your supervisor every week. Attendance, punctuality and feedback are reviewed, and any concerns are dealt with quickly, either through coaching or a replacement. For larger teams we can provide a nursing supervisor who manages rosters, quality checks and reporting, so your management team deals with one point of contact instead of many individuals.`],
};
const stIndustries = () => [`Organisations we support`, `Healthcare staffing is not only for hospitals. We place trained staff wherever people need first-line medical care:

- **Private hospitals and day-care centres:** staff nurses, ICU and OT staff, ward attendants and supervisors. See [hospital staffing](/services/hospital-staffing/).
- **Clinics and diagnostic labs:** [clinic staff](/healthcare-staffing/clinic-staff/), [lab technicians](/healthcare-staffing/lab-technicians/), [dental assistants](/healthcare-staffing/dental-assistants/) and [medical receptionists](/healthcare-staffing/medical-receptionists/).
- **Schools, colleges and universities:** [school nurses](/healthcare-staffing/school-nurses/) for first aid, health records and awareness sessions.
- **Factories and industrial sites:** [industrial nurses](/healthcare-staffing/industrial-nurses/) for first aid rooms, pre-employment checks and safety support.
- **Offices and corporate campuses:** [corporate nurses](/healthcare-staffing/corporate-nurses/) for health rooms and wellness days.
- **Hotels, resorts and events:** [hotel medical staff](/healthcare-staffing/hotel-medical-staff/) and [event medical staff](/healthcare-staffing/event-medical-staff/) for guests, concerts, sports and conferences.

Each sector has different rules, shift patterns and reporting needs. We brief candidates on your setting before they start, and we keep a pool of standby staff so a sick day or resignation does not leave you uncovered. Tell us your sector and headcount and we suggest the right mix of roles and a realistic start date.`];
const st = { model: (n, t) => [`How ${n.toLowerCase()} staffing works`, `We place ${n.toLowerCase()} with ${t} on three models. **Temporary cover** fills shifts during leave, peaks or events. **Contract staffing** places staff for a fixed term, often with an annual contract, while we handle sourcing, screening and replacements. **Permanent recruitment** means we shortlist and you employ directly, with a one-time fee on successful placement. Bulk hiring for new facilities is handled as a project with agreed timelines. Terms and fees are agreed in writing before work starts.`],
  screening: (n) => [`How candidates are screened`, `Every ${n.toLowerCase().replace(/s$/, '')} candidate is checked before shortlisting: identity (CNIC), qualifications and, for nurses, current PNMC registration; relevant certifications for technical roles; previous employment and references; and an interview covering skills and attitude. Police character certificates and medical fitness are requested where the employer requires them. You receive short profiles and can [book an online interview](/hire/#interview).`],
  hire: (n) => [`How to request ${n.toLowerCase()}`, `Share the role, number of positions, location, shift pattern, start date and any must-have experience through the employer form on this page. We confirm the model (temporary, contract or permanent), the timeline and fees in writing, then share shortlisted candidates. For urgent cover, tell us the date and we will confirm availability quickly. Employers in Lahore, Karachi, Islamabad, Rawalpindi, Peshawar, Multan and Faisalabad are served.`],
  why: () => [`Why employers choose HireNurse.pk`, `- One coordinator for all healthcare roles
- Consistent screening for every candidate
- Replacement support if a placement does not work out, as agreed
- Access to candidates through our [healthcare jobs portal](/healthcare-jobs/) and wider recruitment network
- Equipment and home care services available through the same team, such as [medical equipment](/medical-equipment/) for medical rooms`] };
add({ kind: 'staffHub', path: ['healthcare-staffing'], h1: 'Corporate & Hospital Staffing', sub: 'Nurses, technicians and clinic staff for hospitals, schools, factories, offices, hotels and events.', title: 'Healthcare Staffing in Pakistan | Hospital & Corporate Nurses', description: staffHub.answer, keywords: staffHub.keywords, image: 'hospital', icon: 'brief',
  answer: ['What healthcare staffing does HireNurse.pk provide?', staffHub.answer], intro: 'From a school nurse for one campus to a full nursing team for a new hospital wing, we source, screen and place healthcare staff on temporary, contract or permanent terms.', staffTable: true, formKind: 'employer',
  sections: [...staffHub.sections, st.model('Healthcare staff', 'hospitals, clinics, schools, factories, offices, hotels and event organisers'), st.screening('healthcare staff'), stx.contract('healthcare staff'), stx.onboarding('healthcare staff'), stIndustries(), modules.verification(), st.why(), st.hire('healthcare staff')], faqs: staffHub.faqs, cta: { label: 'Request staff', kind: 'employer' },
  crumbs: crumbsFor(['Healthcare Staffing', '/healthcare-staffing/']), schema: { type: 'Service', serviceType: 'Healthcare staffing and recruitment', includes: staffRoles.map((r) => r.name), who: ['Hospitals', 'Clinics', 'Schools', 'Factories', 'Offices', 'Hotels', 'Event organisers'] } });
for (const r of staffRoles) add({ kind: 'role', path: ['healthcare-staffing', r.slug], h1: `${r.name}${r.slug === 'permanent-recruitment' ? ' for Healthcare' : ' for ' + r.target.replace(/^./, (m) => m.toUpperCase())}`, sub: r.answer.split('. ')[0] + '.', title: `${r.name} | Healthcare Staffing Pakistan`, description: r.answer, keywords: r.keywords, image: null, icon: 'brief',
  answer: [`What do ${r.name.toLowerCase()} do?`, r.answer], intro: `HireNurse.pk places ${r.name.toLowerCase()} with ${r.target} across Pakistan on temporary, contract and permanent terms.`,
  lists: [['Typical duties', r.duties]], formKind: 'employer',
  sections: [[`${r.name}: overview`, r.text], st.model(r.name, r.target), st.screening(r.name), stx.contract(r.name), stx.onboarding(r.name), st.hire(r.name), st.why(), [`Related staffing roles`, staffRoles.filter((x) => x.slug !== r.slug).slice(0, 6).map((x) => `- [${x.name}](/healthcare-staffing/${x.slug}/): for ${x.target}`).join('\n')]],
  faqs: [[`Can you place ${r.name.toLowerCase()} on contract?`, 'Yes. Temporary, contract and permanent placements are available.'], ['How quickly can you shortlist candidates?', 'Often within a few days for single roles; bulk hiring follows an agreed timeline.'], ['Are candidates verified?', 'Yes. Identity, qualifications, registration where required, references and employment history are checked.'], ['What does it cost?', 'Fees depend on the role, number of positions and model, and are agreed in writing before work starts.']],
  cta: { label: `Request ${r.name.toLowerCase()}`, kind: 'employer', item: r.name },
  related: staffRoles.filter((x) => x.slug !== r.slug).map((x) => [x.name, `/healthcare-staffing/${x.slug}/`, 'brief']), relatedTitle: 'Other staffing roles',
  crumbs: crumbsFor(['Healthcare Staffing', '/healthcare-staffing/'], [r.name, `/healthcare-staffing/${r.slug}/`]), schema: { type: 'Service', serviceType: r.name, includes: r.duties, who: [r.target] } });

// Jobs
const jbx = {
  interview: (n) => [`Preparing for interviews for ${n.toLowerCase()}`, `Employers and families want to know three things: that you are qualified, that you are reliable, and that you will treat patients with respect. Prepare for each.

- Bring original documents and copies, and know your registration number and renewal date.
- Be ready to describe two or three real patients you cared for, what you did and what you learned.
- Practise answers on infection control, medicine safety, patient dignity and what you do in an emergency.
- Be honest about the shifts you can work, your travel distance and any leave you need.
- Ask about duties, salary, overtime, weekly off, meals and transport before you accept.

For home care roles, families also look for calm communication and patience. A short, polite introduction in Urdu or English and a clear explanation of how you will help the patient makes a strong first impression.`],
  career: (n) => [`Growing your career in ${n.toLowerCase().replace(' jobs', '')}`, `Healthcare careers grow fastest when you combine experience with recognised training. Short courses in BLS, infection control, wound care, critical care or dementia care add value to your CV and often to your salary. Keep your registration current, collect experience letters from every employer, and keep a simple log of the cases and procedures you handle.

Professionals who register with HireNurse.pk can be considered for home care, hospital, corporate and overseas roles as they open. Good feedback from families and employers helps us suggest you for better roles. Read our guide on [building a nursing career](/resources/) and see current [healthcare staffing](/healthcare-staffing/) needs.`],
};
const jbPost = () => [`Posting a job: options for employers`, `Hospitals, clinics, agencies and families can advertise healthcare vacancies with us in a few ways:

- **Standard job post:** your vacancy is matched with registered candidates in your city and category.
- **Featured job post:** priority placement and faster matching for urgent or hard-to-fill roles.
- **Employer subscription:** a monthly plan for organisations that hire regularly, with priority shortlists and a dedicated coordinator.
- **Recruitment service:** we screen, interview and shortlist, and you pay a one-time fee only when a candidate joins.
- **Bulk hiring contract:** for new wards, facilities or large projects, priced as a project with agreed timelines.
- **CV access:** browse screened profiles, always shared with the candidate's consent.

Fees for each option are shared on request and agreed in writing. Use the employer form on this page or [request staff](/healthcare-staffing/) and a coordinator will call you. We never charge candidates for job offers, and we only share a CV after the candidate agrees.`];
const jb = { apply: (n) => [`How to apply for ${n.toLowerCase()}`, `1. Submit your CV through the form on this page with your qualification, registration, experience, city and preferred shifts.
2. Our team verifies documents and may call you for a short interview.
3. When a matching role opens, we share the details and ask your consent before sending your profile to the employer.
4. You interview with the employer or family and agree terms directly.

Registration is free. Nobody from HireNurse.pk will ask you to pay for a job offer.`],
  docs: () => [`Documents to keep ready`, `- CNIC and a recent photo
- Degree or diploma and transcripts
- Registration certificate and renewal (PNMC, PMDC, Pharmacy Council or other council, as relevant)
- Experience letters and two references
- For overseas roles: passport, language test results and good standing certificate`],
  safety: () => [`Stay safe from job scams`, `Fake healthcare job offers are common, especially for overseas roles. Be careful if anyone asks for money to guarantee a job, offers a visa without an interview, or asks for documents through unofficial channels. Verify overseas offers with the Bureau of Emigration and Overseas Employment and the employer directly. HireNurse.pk never charges candidates for job offers.`],
  employers: (n) => [`For employers hiring ${n.toLowerCase().replace(' jobs', 's').replace(/ss$/, 's')}`, `Employers can post vacancies, request shortlists, choose a featured job for priority matching, or take an employer subscription for regular hiring. Bulk recruitment contracts and access to screened CVs, always with candidate consent, are also available. See [healthcare staffing](/healthcare-staffing/) and [permanent recruitment](/healthcare-staffing/permanent-recruitment/).`],
  cities: (n) => [`${n} by city`, `Roles are listed across ${cities.map((c) => c).join(', ')}. Home care roles are matched by distance from the candidate's home where possible, which helps with punctuality and travel costs. In Islamabad and Rawalpindi, demand is high in ${areas.slice(0, 8).map((a) => a.name).join(', ')} and nearby areas.`] };
add({ kind: 'jobsHub', path: ['healthcare-jobs'], h1: 'Healthcare Jobs in Pakistan', sub: 'Nursing, caregiver, doctor, therapy, technician and hospital jobs. Free registration for candidates.', title: 'Healthcare Jobs in Pakistan | Nursing, Doctor & Caregiver Jobs', description: jobsHub.answer, keywords: jobsHub.keywords, image: 'recruit', icon: 'brief',
  answer: ['How do I find healthcare jobs in Pakistan?', jobsHub.answer], intro: 'Submit your CV once and our team matches you to suitable roles with your consent. Employers can post jobs and request screened shortlists.', jobGrid: true, formKind: 'cv', employerForm: true,
  sections: [...jobsHub.sections, jb.apply('healthcare jobs'), jb.docs(), jbx.interview('healthcare jobs'), jbx.career('healthcare jobs'), jb.employers('healthcare jobs'), jbPost(), jb.safety(), jb.cities('Healthcare jobs')], faqs: jobsHub.faqs, cta: { label: 'Submit your CV', kind: 'cv' },
  crumbs: crumbsFor(['Healthcare Jobs', '/healthcare-jobs/']), schema: { type: 'CollectionPage' } });
for (const j of jobCats) add({ kind: 'jobCat', path: ['healthcare-jobs', j.slug], h1: `${j.name} in Pakistan`, sub: `For ${j.who}.`, title: `${j.name} in Pakistan | Apply Free | HireNurse.pk`, description: `${j.name} in Pakistan for ${j.who}. Submit your CV free, get matched with employers and families with your consent.`, keywords: j.keywords, image: null, icon: 'brief',
  answer: [`How can I find ${j.name.toLowerCase()} in Pakistan?`, `Register free on HireNurse.pk with your CV, qualification, registration and preferred city and shifts. After verification, our team matches you to suitable ${j.name.toLowerCase()} and shares your profile with employers only with your consent.`], intro: `This category is for ${j.who}.`, formKind: 'cv',
  sections: [[`${j.name}: what is available`, j.text], jb.apply(j.name), jb.docs(), jbx.interview(j.name), jbx.career(j.name), jb.employers(j.name), jb.cities(j.name), jb.safety(), [`Other job categories`, jobCats.filter((x) => x.slug !== j.slug).map((x) => `- [${x.name}](/healthcare-jobs/${x.slug}/)`).join('\n')]],
  faqs: [['Is registration free?', 'Yes. Candidates never pay to register or to receive a job offer.'], ['Will my CV be shared?', 'Only with your consent, when a suitable role is available.'], [`Which cities have ${j.name.toLowerCase()}?`, `Roles are listed across ${cities.join(', ')}.`]],
  cta: { label: 'Submit your CV', kind: 'cv', item: j.name },
  related: jobCats.filter((x) => x.slug !== j.slug).map((x) => [x.name, `/healthcare-jobs/${x.slug}/`, 'brief']), relatedTitle: 'Other job categories',
  crumbs: crumbsFor(['Healthcare Jobs', '/healthcare-jobs/'], [j.name, `/healthcare-jobs/${j.slug}/`]), schema: { type: 'CollectionPage' } });

// Overseas parents care
add({ kind: 'overseas', path: ['overseas-pakistanis-parents-care'], h1: overseas.tagline, sub: 'Monthly care plans for parents in Pakistan, for families in the USA, UK, Canada, UAE, Saudi Arabia, Australia and beyond.', title: 'Overseas Pakistanis Parents Care | Care for Parents in Pakistan', description: overseas.answer, keywords: overseas.keywords, image: 'elderly', icon: 'heart',
  answer: ['What is overseas Pakistanis parents care?', overseas.answer], intro: 'Choose Basic, Premium or Complete Care, or a custom plan. Every plan starts with a free consultation and a home assessment.', plans: overseasPlans, formKind: 'overseas',
  sections: [...overseas.sections, S.standards('Overseas parents care'), S.questions('a care plan for your parents'), modules.verification(), modules.emergency()], faqs: overseas.faqs, cta: { label: 'Book a free consultation', kind: 'overseas' },
  crumbs: crumbsFor(['Overseas Parents Care', '/overseas-pakistanis-parents-care/']), schema: { type: 'Service', serviceType: 'Elderly parents care for overseas Pakistanis', includes: overseasPlans.flatMap((p) => p.features).slice(0, 10), who: ['Overseas Pakistanis', 'Elderly parents in Pakistan'] } });

// Packages and pricing
add({ kind: 'packages', path: ['care-packages'], h1: 'Care Packages & Estimated Charges', sub: 'Indicative prices for nurses, attendants, visits and equipment, plus an instant cost calculator.', title: 'Home Nurse Charges in Pakistan | Care Packages & Calculator', description: packages.answer, keywords: packages.keywords, image: 'home', icon: 'coins',
  answer: ['How much does a home nurse cost in Pakistan?', packages.answer], intro: 'All prices are indicative estimates so you can plan. Your written quote confirms the final amount before care begins.', calculator: true, formKind: 'hire',
  priceRows: rows(['attendant12', 'attendant24', 'caregiver12', 'nurse12', 'nurse24', 'bsn12', 'icu12', 'babynurse12', 'hospitalAttendant12']), visitRows: rows(['nursingVisit', 'woundDressing', 'injection', 'ivTherapy', 'catheterCare', 'physioSession', 'doctorVisit', 'labCollection', 'ambulanceCity', 'escortDay']), plans: overseasPlans,
  sections: [...packages.sections, modules.choosing(), modules.verification()], faqs: packages.faqs, cta: { label: 'Get a written quote', kind: 'hire' },
  crumbs: crumbsFor(['Care Packages', '/care-packages/']), schema: { type: 'WebPage' } });

// Area pages
const coreForArea = ['home-nursing-care', 'patient-care-attendants', 'elderly-care', 'physiotherapist-at-home', 'post-surgery-care', 'mother-baby-care', 'specialized-care', 'doctor-at-home', 'home-lab-sample-collection', 'dementia-alzheimers-care', 'bedridden-patient-care'];
const comboSet = new Set([...services.map((s) => s[0]), ...newServices.filter((s) => s.combo).map((s) => s.slug)]);
for (const a of areas) {
  const c = a.city, cs = slugCity(c), where = `${a.name}, ${c}`;
  const hosp = a.hospitals[0].startsWith('hospitals in') ? `Families in ${a.name} usually use ${a.hospitals[0]}` : `Nearby hospitals include ${a.hospitals.join(', ')}`;
  add({ kind: 'area', path: ['cities', cs, a.slug], h1: `Home Nursing & Patient Care in ${where}`, sub: `Nurses, attendants, caregivers and physiotherapists in ${a.name} and nearby areas.`, title: `Home Nurse in ${a.name} ${c} | Patient Care at Home`, description: `Hire a home nurse, patient attendant or caregiver in ${where}. Day, night and 24-hour care, physiotherapy, doctor visits and medical equipment delivery in ${a.name}.`,
    keywords: [`home nurse in ${a.name}`, `patient attendant in ${a.name}`, (a.name.includes(c) ? `nurse in ${a.name}` : `nurse in ${a.name} ${c}`), `elderly care in ${a.name}`, `physiotherapist in ${a.name}`, `home care ${a.name}`], image: 'home', icon: 'pin', geo: c, area: a,
    answer: [`How do I hire a home nurse in ${a.name}?`, `To hire a home nurse in ${a.name}, ${c}, send a request with the patient's needs, the shift and start date. HireNurse.pk has staff available in ${a.name} and nearby areas such as ${a.near.slice(0, 3).join(', ')}, and shares suitable options with a written quote before care begins.`],
    intro: a.note, lists: [['Popular services in ' + a.name, ['Home nursing care', 'Patient care attendants (male and female)', 'Elderly and dementia care', 'Physiotherapy at home', 'Doctor home visits and lab sample collection', 'Medical equipment delivery']]],
    sections: [
      [`Care at home in ${a.name}`, `Looking for a nurse in ${a.name.includes(c) ? a.name : a.name + ' ' + c}? ${a.note} Families here often need support for elderly parents, recovery after a hospital stay, a new baby, or long-term conditions. We arrange a home nurse in ${a.name}, a patient attendant in ${a.name} and caregivers who live within reach of the area wherever possible, which helps with punctuality and short-notice changes.

${hosp}. HireNurse.pk is not affiliated with any hospital; we help families continue the treating doctor's plan at home. Nearby areas we also serve include ${a.near.join(', ')}. See all [care in ${c}](/cities/${cs}/).`],
      [`Services available in ${where}`, coreForArea.map((sl) => { const s = svcByName(sl); const href = comboSet.has(sl) ? `/services/${sl}/${cs}/` : s.href; return `- **[${s.name}](${href}):** ${s.short}`; }).join('\n')],
      [`Elderly care in ${a.name}`, `Elderly care in ${a.name} is one of our most requested services. Many parents here live in family homes while children work long hours or live abroad. A trained [caregiver](/services/male-female-caregivers/) or [patient attendant](/services/patient-care-attendants/${cs}/) can help with daily routines, while a nurse visits for medicines, injections and checks. For families abroad, our [overseas parents care](/overseas-pakistanis-parents-care/) plans include welfare visits and reports.`],
      [`Physiotherapist in ${a.name} and home visits`, `A physiotherapist in ${a.name} can visit for stroke rehabilitation, knee and hip replacement recovery, back pain and elderly mobility; see [physiotherapist at home in ${c}](/services/physiotherapist-at-home/${cs}/). For single tasks, book a [nursing visit](/home-visits/nursing-visit/), [wound dressing](/home-visits/wound-dressing/), [injection at home](/home-visits/injection-at-home/) or [IV drip at home](/home-visits/iv-therapy-at-home/). Blood tests can be collected through [home sample collection](/services/home-lab-sample-collection/).`],
      [`Medical equipment delivery in ${a.name}`, `Home care ${a.name} families arrange often needs equipment too. We arrange a [hospital bed](/medical-equipment/hospital-bed/), [oxygen concentrator](/medical-equipment/oxygen-concentrator/), [wheelchair](/medical-equipment/wheelchair/), [air mattress](/medical-equipment/air-mattress/) and other items on rent or for sale, with delivery and setup in ${a.name}, often the same or next day. See [medical equipment rental](/medical-equipment/).`],
      modules.choosing(a.name), modules.cost(a.name), modules.verification(), modules.firstDay(), modules.emergency(),
    ],
    faqs: [[`Do you have nurses available in ${a.name}?`, `Yes. We have nurses, attendants and caregivers available in ${a.name} and nearby areas, subject to the shift and start date.`], [`Can I get a 24-hour attendant in ${a.name}?`, `Yes. Live-in and 24-hour rotation options are available in ${a.name}.`], [`How much does a home nurse cost in ${a.name}?`, `As an indicative estimate, a 12-hour diploma nurse costs about ${range(carePrices.nurse12)} per month and a 12-hour attendant about ${range(carePrices.attendant12)}. See [care packages](/care-packages/) for details.`], [`Do you deliver medical equipment in ${a.name}?`, `Yes. Hospital beds, oxygen concentrators, wheelchairs and other items can be delivered in ${a.name}.`]],
    cta: { label: `Request care in ${a.name}`, city: c },
    related: areas.filter((x) => x.slug !== a.slug).map((x) => [`${x.name}, ${x.city}`, `/cities/${slugCity(x.city)}/${x.slug}/`, 'pin']), relatedTitle: 'Other areas we serve',
    crumbs: crumbsFor(['Cities', '/cities/'], [c, `/cities/${cs}/`], [a.name, `/cities/${cs}/${a.slug}/`]), schema: { type: 'Service', serviceType: 'Home nursing and patient care', includes: ['Home nursing', 'Patient attendants', 'Elderly care', 'Physiotherapy'], who: ['Families in ' + where], city: c, place: a.name } });
}

add({ kind: 'person', path: ['about', 'ceo'], person: ceo, h1: ceo.name, sub: ceo.role, title: `${ceo.name} (S M Shah), Founder & CEO`, description: ceo.answer, keywords: ceo.keywords, image: ceo.photo || 'home', icon: 'user', answer: ['Who is the CEO of HireNurse.pk?', ceo.answer], intro: ceo.intro, sections: ceo.sections, faqs: ceo.faqs, crumbs: crumbsFor(['About Us', '/about/'], ['Founder & CEO', '/about/ceo/']), schema: { type: 'Person' } });
// v2 rewritten pages replace older entries at the same URL (or add new URLs)
for (const v of v2pages) {
  const path = v.url.split('/').filter(Boolean);
  add({ kind: 'v2', ...v, path, v2: true, schema: v.schema || { type: 'Service', serviceType: v.h1 }, crumbs: crumbsFor(...(v.crumbs || [])), geo: v.geo || null, faqs: v.faqs || [] });
}
export const extraPages = pages;
export { ceo };
export const extraPaths = [...pages.values()].map((p) => p.path);
export const getPage = (path = []) => pages.get('/' + path.join('/') + (path.length ? '/' : ''));
export { areas, equipItems, visitItems, staffRoles, jobCats, overseasPlans };
