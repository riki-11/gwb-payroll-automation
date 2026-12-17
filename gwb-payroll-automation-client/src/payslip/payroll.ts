// Turns the uploaded payroll workbook into one payslip per worker.
// Pure functions; nothing here touches the DOM or the network.
import * as XLSX from 'xlsx';

export type Worker = {
  no: string; // "MTM001"
  title: string;
  name: string;
  emails: string[];
  address: string;
  birthday: string; // DD-MM-YYYY, or '' when missing / malformed
  currency: string; // worker's own symbol, or ''
  row: number; // sheet row, for messages
};

export type PayrollRow = {
  row: number;
  num: number | null; // "Employee Work Number"
  name: string;
  code: string;
  quantity: unknown;
  amount: unknown;
  message: string;
};

export type Problem = { text: string; blocking: boolean };

export type Payslip = {
  num: number;
  no: string; // worker number, or prefix + number when not found
  worker?: Worker;
  items: { code: string; label: string; amount: number }[]; // payslip order, zeros dropped
  net: number;
  currency: string;
  message: string;
  problems: Problem[];
  sendable: boolean;
};

export type ProductionRules = {
  prefix: string;
  currency: string;
  items: { code: string; label: string }[]; // payslip order
};

const CURRENCY: Record<string, string> = { GBP: '£', USD: '$', EUR: '€' };

export const workerNum = (no: unknown): number | null => {
  const digits = String(no ?? '').replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : null;
};

export const splitEmails = (cell: unknown): string[] =>
  String(cell ?? '').split(/[\s,;]+/).filter(Boolean);

/** Birthday as DD-MM-YYYY, from text or an Excel date. '' when it cannot be read. */
export function birthday(cell: unknown): string {
  const d2 = (n: number) => String(n).padStart(2, '0');
  if (typeof cell === 'number') {
    const p = XLSX.SSF.parse_date_code(cell);
    return p ? `${d2(p.d)}-${d2(p.m)}-${p.y}` : '';
  }
  if (cell instanceof Date) return `${d2(cell.getDate())}-${d2(cell.getMonth() + 1)}-${cell.getFullYear()}`;
  const s = String(cell ?? '').trim();
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(s);
  return m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12 ? s : '';
}

/** Number from a cell; blank is 0; null when it is not a number. */
export function amount(cell: unknown): number | null {
  if (cell === undefined || cell === null || cell === '') return 0;
  if (typeof cell === 'number') return Number.isFinite(cell) ? cell : null;
  const s = String(cell).trim().replace(/,/g, '');
  const neg = /^\(.*\)$/.test(s);
  const n = Number(neg ? s.slice(1, -1) : s);
  return s === '' ? 0 : Number.isFinite(n) ? (neg ? -n : n) : null;
}

const norm = (s: string) => s.toLowerCase().replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ').trim();

function rows(wb: XLSX.WorkBook, tab: string): { header: string[]; body: unknown[][] } {
  const ws = wb.Sheets[tab];
  if (!ws) throw new Error(`The sheet has no "${tab}" tab.`);
  const all = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, blankrows: true, defval: '' });
  return { header: (all[0] ?? []).map((h) => String(h).trim()), body: all.slice(1) };
}

function col(header: string[], tab: string, ...names: string[]): number {
  const i = header.findIndex((h) => names.some((n) => h.toLowerCase() === n.toLowerCase()));
  if (i < 0) throw new Error(`"${tab}" has no "${names[0]}" column.`);
  return i;
}

/** Reads the `Employees` and `Payroll Sheet` tabs. Throws a readable message when a tab or column is missing. */
export function readWorkbook(data: ArrayBuffer): { workers: Worker[]; payroll: PayrollRow[] } {
  const wb = XLSX.read(data, { type: 'array' });

  const e = rows(wb, 'Employees');
  const [eNo, eEmail, eTitle, eName, eAddr, eBday] = [
    col(e.header, 'Employees', 'Worker No.', 'Worker No'),
    col(e.header, 'Employees', 'Email'),
    col(e.header, 'Employees', 'Title'),
    col(e.header, 'Employees', 'Name'),
    col(e.header, 'Employees', 'Address'),
    col(e.header, 'Employees', 'Birthday'),
  ];
  const eCur = e.header.findIndex((h) => h.toLowerCase() === 'currency');
  const workers = e.body
    .map((r, i): Worker => {
      const cur = eCur < 0 ? '' : String(r[eCur] ?? '').trim();
      return {
        no: String(r[eNo] ?? '').trim(),
        title: String(r[eTitle] ?? '').trim(),
        name: String(r[eName] ?? '').trim(),
        emails: splitEmails(r[eEmail]),
        address: String(r[eAddr] ?? '').trim(),
        birthday: birthday(r[eBday]),
        currency: CURRENCY[cur.toUpperCase()] ?? cur,
        row: i + 2,
      };
    })
    .filter((w) => w.no || w.name);

  const p = rows(wb, 'Payroll Sheet');
  const [pNum, pName, pCode, pQty, pAmt] = [
    col(p.header, 'Payroll Sheet', 'Employee Work Number'),
    col(p.header, 'Payroll Sheet', "Employee's Name", 'Employee’s Name', 'Employee Name'),
    col(p.header, 'Payroll Sheet', 'Item Code'),
    col(p.header, 'Payroll Sheet', 'Quantity'),
    col(p.header, 'Payroll Sheet', 'Amount'),
  ];
  const pMsg = p.header.findIndex((h) => h.toLowerCase() === 'message');
  const payroll = p.body
    .map((r, i): PayrollRow => ({
      row: i + 2,
      num: workerNum(r[pNum]),
      name: String(r[pName] ?? '').trim(),
      code: String(r[pCode] ?? '').trim().toUpperCase(),
      quantity: r[pQty],
      amount: r[pAmt],
      message: pMsg < 0 ? '' : String(r[pMsg] ?? '').trim(),
    }))
    .filter((r) => r.num !== null || r.code || r.name);

  return { workers, payroll };
}

/**
 * One payslip per worker number in the payroll rows, in sheet order.
 * `quantity * amount` summed per item code; zeros left off; net is a plain sum.
 * `sheetProblems` are rows that belong to no worker.
 */
export function buildPayslips(workers: Worker[], payroll: PayrollRow[], prod: ProductionRules) {
  const sheetProblems: string[] = [];
  const byNum = new Map<number, Worker[]>();
  for (const w of workers) {
    const n = workerNum(w.no);
    if (n === null) continue;
    byNum.set(n, [...(byNum.get(n) ?? []), w]);
  }

  const groups = new Map<number, PayrollRow[]>();
  for (const r of payroll) {
    if (r.num === null) {
      if (amount(r.amount) !== 0) sheetProblems.push(`Payroll row ${r.row} has an amount but no worker number.`);
      continue;
    }
    groups.set(r.num, [...(groups.get(r.num) ?? []), r]);
  }

  const order = prod.items.map((i) => i.code);
  const labels = new Map(prod.items.map((i) => [i.code, i.label]));
  const payslips = [...groups].map(([num, rs]): Payslip => {
    const problems: Problem[] = [];
    const found = byNum.get(num) ?? [];
    const worker = found[0];
    if (found.length > 1) problems.push({ text: `Worker number appears ${found.length} times in Employees`, blocking: true });

    const sums = new Map<string, number>();
    let message = '';
    for (const r of rs) {
      const q = amount(r.quantity), a = amount(r.amount);
      if (q === null || a === null) {
        problems.push({ text: `Row ${r.row}: ${q === null ? 'quantity' : 'amount'} is not a number`, blocking: true });
        continue;
      }
      if (!r.code) {
        if (q * a !== 0) problems.push({ text: `Row ${r.row}: amount with no item code`, blocking: true });
      } else {
        if (!labels.has(r.code) && q * a !== 0) problems.push({ text: `Unknown item code ${r.code}`, blocking: false });
        sums.set(r.code, (sums.get(r.code) ?? 0) + q * a);
      }
      if (r.message) message = r.message;
    }
    // Round per item so pennies on the payslip add up to the net shown.
    const items = [...sums]
      .map(([code, v]) => ({ code, label: labels.get(code) ?? code, amount: Math.round(v * 100) / 100 }))
      .filter((i) => i.amount !== 0)
      .sort((x, y) => (order.indexOf(x.code) + 1 || 1e9) - (order.indexOf(y.code) + 1 || 1e9));
    const net = Math.round(items.reduce((t, i) => t + i.amount * 100, 0)) / 100;

    if (!worker) problems.unshift({ text: 'Not in worker list', blocking: true });
    else {
      const sheetName = rs.find((r) => r.name)?.name ?? '';
      if (sheetName && norm(sheetName) !== norm(worker.name))
        problems.push({ text: `Name in payroll is "${sheetName}"`, blocking: false });
      if (!worker.emails.length) problems.push({ text: 'Email missing', blocking: true });
      else if (worker.emails.some((m) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)))
        problems.push({ text: 'Email looks wrong', blocking: true });
      if (!worker.birthday) problems.push({ text: 'Birthday missing or not DD-MM-YYYY', blocking: true });
    }

    return {
      num,
      no: worker?.no ?? prod.prefix + String(num).padStart(3, '0'),
      worker,
      items,
      net,
      currency: worker?.currency || prod.currency,
      message,
      problems,
      sendable: !!worker && !problems.some((p) => p.blocking),
    };
  });

  return { payslips, sheetProblems };
}
