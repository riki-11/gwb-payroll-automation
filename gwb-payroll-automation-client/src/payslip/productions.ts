// A production's payslip template, as stored in Cosmos (`productions` container, one
// document per saved version) and edited on the Templates page.
import type { PayslipPdfData } from './pdf';

export type Item = { code: string; label: string };

export type Template = {
  id?: string; // "<productionId>:<version>"
  productionId: string; // stable: MTM, POTO, or generated for new productions
  type?: 'template';
  version: number;
  savedBy?: string;
  savedAt?: string; // ISO time
  deleted: boolean;
  name: string; // shown in the production picker
  prefix: string; // worker-number prefix
  company: string;
  companyAddress: string[];
  productionTitle: string;
  dateLabel: string;
  currency: string;
  emailSubject: string; // {period} becomes the payment period
  items: Item[]; // payslip order
  headings: { title: string; paymentPeriod: string; amount: string; message: string; net: string };
  show: { address: boolean; paymentPeriod: boolean; message: boolean };
  colours: { header: string; bar: string; rows: string; message: string; frame: string }; // #rrggbb
};

// Today's grey layout and headings. The server seeds Matilda and Phantom with the same values.
export const DEFAULT_HEADINGS: Template['headings'] = {
  title: 'Payslip - Confidential', paymentPeriod: 'Payment Period', amount: 'AMOUNT', message: 'Message', net: 'NET PAYMENT',
};
export const DEFAULT_SHOW: Template['show'] = { address: true, paymentPeriod: true, message: true };
export const DEFAULT_COLOURS: Template['colours'] = {
  header: '#999999', bar: '#BDBDBD', rows: '#F3F3F3', message: '#D9D9D9', frame: '#78909C',
};

const ITEMS: Item[] = [
  ['BASIC', 'Basic Pay'],
  ['MPENC', 'Manager Pension Contribution'],
  ['ALLOW', 'Touring Allowance'],
  ['TOUR', 'Travel Allowance'],
  ['EX', 'Exceptional Payment'],
  ['WT', 'Extras'],
  ['MPENP', 'Manager Pension Payment'],
  ['WPEN', 'Worker Pension Payment'],
  ['DED', 'Misc. Deductions'],
  ['OT', 'Overtime'],
  ['REH', 'Rehearsal Payment'],
  ['PERF', 'Performance Payment'],
  ['REHSP', 'Rehearsal Sick Pay'],
  ['HOL', 'Holiday Pay'],
  ['PERFSP', 'Performance Sick Pay'],
  ['SSP', 'Statutory Sick Pay'],
  ['USTOB', 'Understudy Obligation'],
  ['SWOB', 'Swing Obligation'],
  ['DCOB', 'Dance Captain Obligation'],
  ['BHOL', 'Bank Holiday'],
  ['USTPERF', 'Understudy Performance'],
  ['SUNDPAY', 'Sundry Payment'],
  ['TRAV', 'Travel Reimbursement'],
  ['CSPSSPSMP', 'Company Sick Pay, Statutory Sick Pay, Statutory Maternity Pay'],
  ['SUNDED', 'Sundry Deductions'],
  ['TUP', 'Top-Up Payment'],
  ['SBP', 'Standby Payment'],
].map(([code, label]) => ({ code, label }));

const base = { version: 1, deleted: false, headings: DEFAULT_HEADINGS, show: DEFAULT_SHOW, colours: DEFAULT_COLOURS };

// ponytail: copy of the server seed (server/models/Template.ts), used until the store has
// loaded the saved templates. T-3 deletes it and makes the Send page wait for the server.
export const PRODUCTIONS: Template[] = [
  {
    ...base,
    productionId: 'MTM',
    name: 'Matilda the Musical',
    prefix: 'MTM',
    company: 'Matilda International Touring Limited',
    companyAddress: ['11 Russell Gardens Mews', 'London W14 8EU'],
    productionTitle: 'MATILDA THE MUSICAL - INTERNATIONAL TOUR',
    dateLabel: 'Payslip created on',
    emailSubject: 'Matilda The Musical UK and Ireland Tour - Payslip w/c {period}',
    currency: '', // the Matilda template prints net payment with no symbol
    items: ITEMS,
  },
  {
    ...base,
    productionId: 'POTO',
    name: 'The Phantom of the Opera',
    prefix: 'POTO',
    company: 'Angel of Music Limited',
    companyAddress: ['6 Catherine Street', 'London WC2B 5JY', 'United Kingdom'],
    productionTitle: 'THE PHANTOM OF THE OPERA - INTERNATIONAL TOUR',
    dateLabel: 'Date',
    emailSubject: 'POTO Payslip - Period ending {period}',
    currency: '$',
    items: ITEMS.map((i) => (i.code === 'ALLOW' ? { ...i, label: 'Additional Allowance' } : i)),
  },
];

/** The template's wording, headings, show flags and colours, as `payslipPdf` takes them. */
export const templatePdfFields = (t: Template) => ({
  company: t.company,
  companyAddress: t.companyAddress,
  productionTitle: t.productionTitle,
  dateLabel: t.dateLabel,
  headings: t.headings,
  show: t.show,
  colours: t.colours,
});

/** A made-up worker for the Templates page preview: every item gets a non-zero amount. */
export function samplePdfData(t: Template): PayslipPdfData {
  const items = t.items.map((i, n) => ({ label: i.label, amount: n % 5 === 4 ? -(25 + n) : 100 * (n + 1) + 0.5 }));
  return {
    ...templatePdfFields(t),
    workerNo: `${t.prefix}001`,
    fullName: 'Ms. Sample Worker',
    address: '1 Example Street, Sampletown, AB1 2CD',
    date: '01-01-2027',
    paymentPeriod: 'Week ending 01 January',
    items,
    message: 'This is where the message from the payroll sheet appears.',
    net: Math.round(items.reduce((s, i) => s + i.amount * 100, 0)) / 100,
    currencySymbol: t.currency,
  };
}
