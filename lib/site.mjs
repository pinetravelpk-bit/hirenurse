import { ov } from './overrides.mjs';
// -----------------------------------------------------------------------------
// Business details used across the site, structured data (JSON-LD), llms.txt
// and the lead forms. Fill in the empty values with your REAL, verified details.
// Empty values are simply left out of the page and schema, never invent them.
// -----------------------------------------------------------------------------
export const site = {
  name: 'HireNurse.pk',
  legalName: 'HireNurse.pk',
  url: 'https://hirenurse.pk',
  locale: 'en_PK',
  language: 'en-PK',
  tagline: 'Hire Qualified Nurses in Pakistan',
  description:
    'HireNurse.pk connects families, hospitals and healthcare facilities in Pakistan with qualified nurses for home nursing care, elderly care, mother & baby care, post-surgery care, ICU/specialized care and hospital staffing in Lahore, Karachi, Islamabad, Rawalpindi, Peshawar, Multan and Faisalabad.',
  // Contact (NAP). Phone in international format, e.g. '+92 300 1234567'.
  phone: '',
  // WhatsApp number in digits only, international format, e.g. '923001234567'.
  // When set, the "Hire a Nurse" / "Register" / "Contact" forms send the enquiry via WhatsApp.
  whatsapp: '',
  email: '',
  // Physical office address. Leave blank if you do not have a public office.
  address: { street: '', locality: '', region: '', postalCode: '', country: 'PK' },
  // Office coordinates (only if you have a public office), e.g. { lat: 31.5204, lng: 74.3587 }
  geo: null,
  // Opening hours in schema.org format, e.g. ['Mo-Sa 09:00-18:00']. Leave [] if unknown.
  openingHours: [],
  // Official social profiles (Facebook, Instagram, LinkedIn, YouTube, Google Business Profile URL ...)
  sameAs: [],
  // Search console verification codes (paste only the code value)
  verification: { google: '8Hvd4qHqOO_HyQ9xaIXETtzbHXWeiwIkeTEHRh2LJCg', bing: '', yandex: '' },
  foundingDate: '',
  logo: '/icon-512.png',
  ogImage: '/og-image.jpg',
};

// Values saved in the admin panel (Site settings) replace the defaults above.
const ALLOWED = ['phone', 'whatsapp', 'email', 'address', 'geo', 'openingHours', 'sameAs', 'verification', 'foundingDate'];
for (const k of ALLOWED) if (ov.settings[k] !== undefined && ov.settings[k] !== null) site[k] = k === 'address' ? { ...site.address, ...ov.settings.address } : k === 'verification' ? { ...site.verification, ...Object.fromEntries(Object.entries(ov.settings.verification || {}).filter(([, v]) => v)) } : ov.settings[k];
site.whatsapp = String(site.whatsapp || '').replace(/\D/g, '');

export const abs = (p = '/') => site.url + (p.startsWith('/') ? p : '/' + p);
export const hasAddress = () => Boolean(site.address.street && site.address.locality);
