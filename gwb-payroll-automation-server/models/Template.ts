// A production's payslip template. One Cosmos document per saved version in the
// `productions` container (partition /productionId); nothing is overwritten.
// The client's copy of this type is client/src/payslip/productions.ts.
export interface Template {
  id: string; // "<productionId>:<version>": a second write of the same version fails with 409
  productionId: string;
  type: 'template';
  version: number;
  savedBy: string;
  savedAt: string; // ISO time
  deleted: boolean;
  name: string;
  prefix: string;
  company: string;
  companyAddress: string[];
  productionTitle: string;
  dateLabel: string;
  currency: string;
  emailSubject: string; // {period} becomes the payment period
  items: { code: string; label: string }[]; // payslip order
  headings: { title: string; paymentPeriod: string; amount: string; message: string; net: string };
  show: { address: boolean; paymentPeriod: boolean; message: boolean };
  colours: { header: string; bar: string; rows: string; message: string; frame: string }; // #rrggbb
}

const ITEMS = [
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

const base = {
  type: 'template' as const,
  version: 1,
  savedBy: 'Initial template',
  deleted: false,
  headings: { title: 'Payslip - Confidential', paymentPeriod: 'Payment Period', amount: 'AMOUNT', message: 'Message', net: 'NET PAYMENT' },
  show: { address: true, paymentPeriod: true, message: true },
  colours: { header: '#999999', bar: '#BDBDBD', rows: '#F3F3F3', message: '#D9D9D9', frame: '#78909C' },
};

/** Version 1 of Matilda and Phantom: the wording Phase 1 had in code. Written once, when no template exists. */
export const SEED: Omit<Template, 'savedAt'>[] = [
  {
    ...base,
    id: 'MTM:1',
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
    id: 'POTO:1',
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

const str = (v: unknown, max = 200) => (typeof v === 'string' && v.length <= max ? v.trim() : null);
const HEX = /^#[0-9a-fA-F]{6}$/;

/**
 * The editable fields of a posted template, checked and copied field by field so nothing
 * else reaches Cosmos. Returns the fields, or a message saying what is wrong.
 */
export function cleanTemplate(t: any): Omit<Template, 'id' | 'productionId' | 'type' | 'version' | 'savedBy' | 'savedAt'> | string {
  if (!t || typeof t !== 'object') return 'No template sent.';
  const text = { name: str(t.name), prefix: str(t.prefix, 20), company: str(t.company), productionTitle: str(t.productionTitle),
    dateLabel: str(t.dateLabel), currency: str(t.currency, 5), emailSubject: str(t.emailSubject, 300) };
  for (const [k, v] of Object.entries(text)) if (v === null) return `${k} must be text.`;
  if (!text.name) return 'Name is required.';
  if (!/^[A-Za-z0-9]+$/.test(text.prefix!)) return 'Prefix must be letters and digits.';

  const address = Array.isArray(t.companyAddress) && t.companyAddress.length <= 6 ? t.companyAddress.map((l: unknown) => str(l)) : null;
  if (!address || address.includes(null)) return 'Company address must be up to 6 lines of text.';

  if (!Array.isArray(t.items) || !t.items.length || t.items.length > 60) return 'Add at least one item (60 at most).';
  const items = t.items.map((i: any) => ({ code: str(i?.code, 20), label: str(i?.label) }));
  if (items.some((i: any) => !i.code || !/^[A-Z0-9]+$/.test(i.code) || i.label === null)) return 'Item codes must be upper-case letters and digits.';
  if (new Set(items.map((i: any) => i.code)).size !== items.length) return 'Item codes must be different from each other.';

  const headings: any = {}, show: any = {}, colours: any = {};
  for (const k of ['title', 'paymentPeriod', 'amount', 'message', 'net']) {
    if ((headings[k] = str(t.headings?.[k])) === null) return `Heading ${k} must be text.`;
  }
  for (const k of ['address', 'paymentPeriod', 'message']) {
    if (typeof (show[k] = t.show?.[k]) !== 'boolean') return `Show ${k} must be true or false.`;
  }
  for (const k of ['header', 'bar', 'rows', 'message', 'frame']) {
    if (!HEX.test((colours[k] = t.colours?.[k]))) return `Colour ${k} must be #rrggbb.`;
  }
  return { ...(text as Record<keyof typeof text, string>), companyAddress: address, items, headings, show, colours, deleted: t.deleted === true };
}
