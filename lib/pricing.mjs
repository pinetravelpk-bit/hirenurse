import { ov, merge } from './overrides.mjs';
// Indicative market estimates in PKR. Edit these numbers to match your real rates.
// Every price shown on the site is labelled as an estimate; the final quote follows an assessment.

export const PRICE_NOTE = 'Indicative estimate in PKR. The final quote depends on the patient\x27s needs, shift, area and professional, and is confirmed in writing before care begins.';

const r = (low, high, unit) => ({ low, high, unit });

// Care staff, monthly (30 days)
export const carePrices = {
  attendant12: r(35000, 55000, 'per month, 12-hour shift'),
  attendant24: r(45000, 75000, 'per month, 24-hour live-in'),
  caregiver12: r(38000, 60000, 'per month, 12-hour shift'),
  nurse12: r(60000, 100000, 'per month, 12-hour shift (diploma nurse)'),
  nurse24: r(90000, 150000, 'per month, 24-hour care (diploma nurse)'),
  bsn12: r(90000, 160000, 'per month, 12-hour shift (BSN nurse)'),
  icu12: r(120000, 200000, 'per month, 12-hour shift (ICU-experienced nurse)'),
  babynurse12: r(55000, 95000, 'per month, 12-hour shift'),
  hospitalAttendant12: r(2000, 3500, 'per 12-hour shift in hospital'),
};

// Short visits and sessions
export const visitPrices = {
  nursingVisit: r(2000, 4000, 'per visit'),
  woundDressing: r(1500, 4000, 'per dressing visit'),
  injection: r(1000, 2000, 'per visit, medicine not included'),
  ivTherapy: r(2500, 5000, 'per drip visit, medicine not included'),
  catheterCare: r(2500, 5000, 'per visit, catheter kit not included'),
  postSurgeryVisit: r(2500, 5000, 'per follow-up visit'),
  physioSession: r(2500, 5000, 'per home session'),
  doctorVisit: r(3000, 8000, 'per home visit'),
  labCollection: r(500, 1500, 'home collection fee, tests charged by the lab'),
  speechSession: r(2500, 5000, 'per home session'),
  otSession: r(2500, 5000, 'per home session'),
  dietConsult: r(2000, 5000, 'per consultation with diet plan'),
  ambulanceCity: r(3000, 8000, 'per trip within the city'),
  escortDay: r(4000, 9000, 'per escorted appointment or trip'),
  medicineDelivery: r(0, 300, 'delivery fee, medicines charged by the pharmacy'),
};

// Equipment: rent per month and indicative purchase price
export const equipmentPrices = {
  'hospital-bed': { rent: r(6000, 12000, 'per month'), buy: r(45000, 120000, 'to buy') },
  'electric-patient-bed': { rent: r(15000, 30000, 'per month'), buy: r(150000, 450000, 'to buy') },
  wheelchair: { rent: r(3000, 6000, 'per month'), buy: r(15000, 60000, 'to buy') },
  'oxygen-concentrator': { rent: r(12000, 25000, 'per month'), buy: r(120000, 300000, 'to buy') },
  'patient-monitor': { rent: r(10000, 20000, 'per month'), buy: r(60000, 200000, 'to buy') },
  'air-mattress': { rent: r(3000, 6000, 'per month'), buy: r(8000, 20000, 'to buy') },
  'patient-walker': { rent: r(1500, 3000, 'per month'), buy: r(4000, 12000, 'to buy') },
  'commode-chair': { rent: r(2000, 4000, 'per month'), buy: r(6000, 20000, 'to buy') },
  'patient-lift': { rent: r(12000, 25000, 'per month'), buy: r(120000, 350000, 'to buy') },
  nebulizer: { rent: r(1500, 3000, 'per month'), buy: r(4000, 12000, 'to buy') },
  'medical-consumables': { buy: r(500, 15000, 'per order, depending on items') },
  'adult-diapers': { buy: r(1200, 3500, 'per pack of 10 to 30, depending on size and brand') },
};

// Overseas parents care subscriptions, monthly
export const overseasPlans = [
  { name: 'Basic Care', price: r(25000, 45000, 'per month'), features: ['Scheduled home visits (weekly)', 'Welfare checks on your parents', 'Family updates after each visit', 'Monthly care report', 'Phone support for the family'] },
  { name: 'Premium Care', price: r(55000, 95000, 'per month'), features: ['Daily assistance (attendant or caregiver, up to 12 hours)', 'Caregiver supervision and support', 'Doctor and lab appointment coordination', 'Weekly written reports', 'Video updates with your parent\x27s consent'] },
  { name: 'Complete Care', price: r(120000, 250000, 'per month'), features: ['24/7 rotational staff (nurse or attendants)', 'Dedicated care manager', 'Doctor visit coordination at home', 'Daily reports', 'Shared care log for the whole family'] },
];

export const fmt = (n) => 'PKR ' + n.toLocaleString('en-US');
export const range = (p) => (p.low === 0 ? `Up to ${fmt(p.high)}` : `${fmt(p.low)} to ${fmt(p.high)}`);

// Cost calculator data (used by the client-side calculator)
export const calculator = {
  roles: [
    ['attendant', 'Patient attendant', 35000],
    ['caregiver', 'Male or female caregiver', 38000],
    ['nurse', 'Diploma nurse', 60000],
    ['bsn', 'BSN nurse', 90000],
    ['icu', 'ICU-experienced nurse', 120000],
    ['baby', 'Newborn baby nurse', 55000],
  ],
  shifts: [
    ['day8', '8-hour day shift', 0.75],
    ['day12', '12-hour day shift', 1],
    ['night12', '12-hour night shift', 1.1],
    ['live24', '24-hour live-in (one person)', 1.35],
    ['rot24', '24-hour with two staff on rotation', 2],
  ],
  cityFactor: { Lahore: 1, Karachi: 1.05, Islamabad: 1.1, Rawalpindi: 1, Peshawar: 0.95, Multan: 0.9, Faisalabad: 0.9, Other: 1 },
  spread: 0.35, // high end = low * (1 + spread)
};

// Prices saved in the admin panel replace the defaults above.
{
  const P = ov.pricing || {};
  merge(carePrices, P.care); merge(visitPrices, P.visit); merge(equipmentPrices, P.equipment);
  if (Array.isArray(P.plans)) P.plans.forEach((x, i) => { if (overseasPlans[i] && x) { if (x.price) merge(overseasPlans[i].price, x.price); if (Array.isArray(x.features) && x.features.length) overseasPlans[i].features = x.features; } });
  if (P.calc) for (const r of calculator.roles) if (+P.calc[r[0]] > 0) r[2] = +P.calc[r[0]];
}
