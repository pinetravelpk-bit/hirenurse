// Shared option lists for nurse profiles. Used by the admin panel (admin/server.mjs) and the site build (lib/nurses.mjs).
// Keys are stored in the data files; labels can change freely.
export const NURSE_CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Peshawar', 'Multan', 'Faisalabad'];

// [key, label, related service page or '']
export const SPECIALIZATIONS = [
  ['home-nursing', 'Home Nursing', '/services/home-nursing-care/'],
  ['icu', 'ICU Nursing', '/services/specialized-care/'],
  ['elderly', 'Elderly Care', '/services/elderly-care/'],
  ['newborn', 'Newborn & Baby Care', '/services/newborn-baby-nurse/'],
  ['post-surgery', 'Post-Surgery Care', '/services/post-surgery-care/'],
  ['rehab', 'Rehabilitation Care', '/services/physiotherapist-at-home/'],
  ['dementia', 'Dementia & Alzheimer\x27s Care', '/services/dementia-alzheimers-care/'],
  ['stroke', 'Stroke Patient Care', '/services/stroke-patient-care/'],
  ['cancer', 'Cancer Patient Care', '/services/cancer-patient-care/'],
  ['palliative', 'Palliative Care', '/services/palliative-care/'],
  ['disability', 'Disability Care', '/services/disability-support-services/'],
  ['dialysis', 'Dialysis Nursing', ''],
  ['maternity', 'Maternity Care', '/services/maternity-postnatal-care/'],
  ['psychiatric', 'Psychiatric Nursing', ''],
  ['emergency', 'Emergency Nursing', ''],
  ['tracheostomy', 'Tracheostomy Care', ''],
];

export const SKILLS = [
  ['iv-cannulation', 'IV cannulation'],
  ['injections', 'Injection administration'],
  ['wound-dressing', 'Wound dressing'],
  ['medication', 'Medication administration'],
  ['vitals', 'Vital signs monitoring'],
  ['glucose', 'Blood glucose monitoring'],
  ['catheter', 'Catheter care'],
  ['ng-feeding', 'NG tube feeding'],
  ['oxygen', 'Oxygen administration'],
  ['mobility', 'Patient mobility assistance'],
  ['ventilator', 'Ventilator care'],
  ['hygiene', 'Patient hygiene assistance'],
];

// Verification checks shown as badges on the public profile
export const CHECKS = [
  ['cnic', 'CNIC verified'],
  ['pnmc', 'PNMC registration verified'],
  ['qualification', 'Qualification verified'],
  ['police', 'Police verification completed'],
  ['experience', 'Experience verified'],
  ['interview', 'Interview completed'],
  ['references', 'References verified'],
];

export const DEGREES = ['BS Nursing (BSN)', 'Post RN BSN', 'MSN', 'General Nursing Diploma', 'Midwifery', 'LHV', 'Nursing assistant course', 'Caregiver course', 'Other'];
export const TITLES = ['Registered Nurse', 'Staff Nurse', 'Charge Nurse', 'ICU Nurse', 'Midwife', 'Lady Health Visitor', 'Nursing Assistant', 'Caregiver', 'Patient Attendant'];
export const EMPLOYMENT = ['Full-time', 'Part-time'];
export const SHIFTS = ['8-hour shift', '12-hour shift', '24-hour live-in care'];
export const TIMINGS = ['Day shift', 'Night shift'];
export const ORG_TYPES = ['Hospital', 'Clinic', 'Home healthcare company', 'Nursing home', 'Other'];
export const LANGS = ['Urdu', 'English', 'Punjabi', 'Pashto', 'Sindhi', 'Saraiki', 'Hindko', 'Balochi', 'Kashmiri', 'Arabic'];
export const SHIFT_STATUS = ['Scheduled', 'Completed', 'Late', 'Absent', 'Replaced'];
export const RATING_KEYS = [['behaviour', 'Professional behaviour'], ['punctuality', 'Punctuality'], ['communication', 'Communication'], ['skills', 'Nursing skills']];

export const labelOf = (list, key) => (list.find((x) => x[0] === key) || [, key])[1];
// Public profiles must have at least this many photos
export const MIN_PHOTOS = 3;
// Documents asked for in the public registration form (types must exist in admin/nurses.mjs DOC_TYPES)
export const REG_DOCS = [['CNIC front', true], ['CNIC back', true], ['Degree or diploma', false], ['PNMC certificate', false], ['Experience letter', false], ['Police verification', false], ['Training certificate', false]];
