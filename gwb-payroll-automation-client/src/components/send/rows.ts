import JSZip from 'jszip';
import type { Payslip, Problem } from '../../payslip/payroll';
import type { Production } from '../../payslip/productions';
import { payslipPdf } from '../../payslip/pdf';

export type Status = 'ready' | 'sending' | 'sent' | 'failed';

export type Row = Payslip & {
  file: string; // PDF file name
  open?: Uint8Array;
  locked?: Uint8Array;
  checked: boolean;
  status: Status;
  sendError?: string; // why the server refused the last send, when it says
};

/** Today in London as DD-MM-YYYY, like the Apps Script. */
export const londonToday = () =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: '2-digit', month: '2-digit', year: 'numeric' })
    .format(new Date())
    .replace(/\//g, '-');

export const fileName = (p: Payslip) =>
  `${p.no} - ${[p.worker?.title, p.worker?.name].filter(Boolean).join(' ')} Payslip.pdf`.replace(/[/\\:*?"<>|]/g, '_');

/** Draws the open and locked copies for one sendable payslip. A drawing error becomes a blocking problem. */
export async function generate(row: Row, prod: Production, period: string, date: string) {
  const w = row.worker!;
  try {
    const data = {
      company: prod.company,
      companyAddress: prod.companyAddress,
      productionTitle: prod.productionTitle,
      dateLabel: prod.dateLabel,
      workerNo: row.no,
      fullName: [w.title, w.name].filter(Boolean).join(' '),
      address: w.address,
      date,
      paymentPeriod: period,
      items: row.items,
      message: row.message,
      net: row.net,
      currencySymbol: row.currency,
    };
    row.open = await payslipPdf(data);
    row.locked = await payslipPdf(data, w.birthday);
  } catch (e) {
    const problem: Problem = { text: `Could not draw PDF: ${e instanceof Error ? e.message : e}`, blocking: true };
    row.problems.push(problem);
    row.sendable = false;
    row.checked = false;
  }
}

export function saveBlob(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

/** Two zips: open copies and locked copies. Nothing is kept after the download. */
export async function downloadAll(rows: Row[], label: string) {
  for (const kind of ['open', 'locked'] as const) {
    const zip = new JSZip();
    rows.forEach((r) => r[kind] && zip.file(r.file, r[kind]!));
    saveBlob(await zip.generateAsync({ type: 'blob' }), `${label} - ${kind === 'open' ? 'open' : 'locked'} payslips.zip`);
  }
}
