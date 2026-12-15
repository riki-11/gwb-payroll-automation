// Production wording printed on payslips. Adding a production or changing a label is a code change.
import type { ProductionRules } from './payroll';

export type Production = ProductionRules & {
  id: string;
  name: string; // shown in the production picker
  company: string;
  companyAddress: string[];
  productionTitle: string;
  dateLabel: string;
  emailSubject: string; // {period} becomes the payment period
};

// Item code -> label, in the order the payslip template lists them (rows 16-42).
const LABELS: Record<string, string> = {
  BASIC: 'Basic Pay',
  MPENC: 'Manager Pension Contribution',
  ALLOW: 'Touring Allowance',
  TOUR: 'Travel Allowance',
  EX: 'Exceptional Payment',
  WT: 'Extras',
  MPENP: 'Manager Pension Payment',
  WPEN: 'Worker Pension Payment',
  DED: 'Misc. Deductions',
  OT: 'Overtime',
  REH: 'Rehearsal Payment',
  PERF: 'Performance Payment',
  REHSP: 'Rehearsal Sick Pay',
  HOL: 'Holiday Pay',
  PERFSP: 'Performance Sick Pay',
  SSP: 'Statutory Sick Pay',
  USTOB: 'Understudy Obligation',
  SWOB: 'Swing Obligation',
  DCOB: 'Dance Captain Obligation',
  BHOL: 'Bank Holiday',
  USTPERF: 'Understudy Performance',
  SUNDPAY: 'Sundry Payment',
  TRAV: 'Travel Reimbursement',
  CSPSSPSMP: 'Company Sick Pay, Statutory Sick Pay, Statutory Maternity Pay',
  SUNDED: 'Sundry Deductions',
  TUP: 'Top-Up Payment',
  SBP: 'Standby Payment',
};

export const PRODUCTIONS: Production[] = [
  {
    id: 'MTM',
    name: 'Matilda the Musical',
    prefix: 'MTM',
    company: 'Matilda International Touring Limited',
    companyAddress: ['11 Russell Gardens Mews', 'London W14 8EU'],
    productionTitle: 'MATILDA THE MUSICAL - INTERNATIONAL TOUR',
    dateLabel: 'Payslip created on',
    emailSubject: 'Matilda The Musical UK and Ireland Tour - Payslip w/c {period}',
    currency: '', // the Matilda template prints net payment with no symbol
    labels: LABELS,
  },
  {
    id: 'POTO',
    name: 'The Phantom of the Opera',
    prefix: 'POTO',
    company: 'Angel of Music Limited',
    companyAddress: ['6 Catherine Street', 'London WC2B 5JY', 'United Kingdom'],
    productionTitle: 'THE PHANTOM OF THE OPERA - INTERNATIONAL TOUR',
    dateLabel: 'Date',
    emailSubject: 'POTO Payslip - Period ending {period}',
    currency: '$',
    labels: { ...LABELS, ALLOW: 'Additional Allowance' },
  },
];
