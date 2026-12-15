// Draws one payslip in the existing grey layout (measured from the Apps Script
// output in `testing files/PAYSLIP TEST`) and optionally locks it.
// Coordinates below are PDF points measured from the TOP of a US Letter page.
import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from '@cantoo/pdf-lib';

export type PayslipPdfData = {
  company: string;
  companyAddress: string[];
  productionTitle: string;
  dateLabel: string;
  workerNo: string;
  fullName: string; // "<Title> <Name>"
  address: string;
  date: string; // already formatted, e.g. 15-12-2026
  paymentPeriod: string;
  items: { label: string; amount: number }[]; // zero rows already dropped
  message: string;
  net: number;
  currencySymbol: string;
};

const PAGE_W = 612;
const PAGE_H = 792;
const FRAME_L = 50.5;
const FRAME_R = 452.5;
const TEXT_L = 79; // left text edge
const TEXT_R = 430; // right text edge
const ROW_H = 16;

// The payslip keeps its own greys; it is not part of the site's colour system.
const grey = (v: number) => rgb(v / 255, v / 255, v / 255);
const FRAME = rgb(0x78 / 255, 0x90 / 255, 0x9c / 255);
const HEADER = grey(0x99);
const BAR = grey(0xbd);
const ROW = grey(0xf3);
const MESSAGE_BG = grey(0xd9);
const WHITE = grey(0xff);
const BLACK = grey(0);

/** `#,##0.00;(#,##0.00)` — the template's number format. */
export function money(n: number): string {
  const s = Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n < 0 ? `(${s})` : s;
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && font.widthOfTextAtSize(next, size) > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

export async function payslipPdf(d: PayslipPdfData, password?: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Payslip ${d.workerNo}`);
  const page: PDFPage = doc.addPage([PAGE_W, PAGE_H]);
  // Arial in the original; Helvetica has the same metrics and needs no embedding.
  // ponytail: standard fonts only cover WinAnsi (Latin-1 plus a few); a name outside it
  // throws here and the caller lists that worker. Embed a TTF if that ever happens.
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const box = (x1: number, top: number, x2: number, bottom: number, color = HEADER) =>
    page.drawRectangle({ x: x1, y: PAGE_H - bottom, width: x2 - x1, height: bottom - top, color });
  // `top` is the top of the text's box, as pdftotext reports it.
  const text = (s: string, x: number, top: number, size: number, f = font, color = BLACK, align: 'l' | 'r' = 'l') => {
    const w = f.widthOfTextAtSize(s, size);
    page.drawText(s, { x: align === 'r' ? x - w : x, y: PAGE_H - top - size * 0.905, size, font: f, color });
  };

  // Header band
  box(FRAME_L, 53.5, FRAME_R, 182);
  text(d.company, TEXT_R, 93, 8, bold, WHITE, 'r');
  d.companyAddress.forEach((line, i) => text(line, TEXT_R, 106.8 + i * 10.08, 8, font, WHITE, 'r'));
  text('Payslip - Confidential', TEXT_L, 153.2, 11, bold, WHITE);
  text(d.productionTitle, TEXT_L, 170.8, 9, bold, WHITE);

  // Worker block
  text(`Worker No. ${d.workerNo}`, TEXT_L, 203.2, 8);
  page.drawRectangle({ x: 76.5, y: PAGE_H - 277.5, width: 205, height: 64, borderColor: HEADER, borderWidth: 1 });
  text(d.fullName, TEXT_L, 217.7, 11, bold);
  wrap(d.address, font, 8, 198).slice(0, 4).forEach((line, i) => text(line, TEXT_L, 234.3 + i * 10.08, 8));

  // Date / payment period
  text(d.dateLabel, TEXT_R, 204.2, 7, bold, BLACK, 'r');
  text(d.date, TEXT_R, 218.6, 8, font, BLACK, 'r');
  text('Payment Period', TEXT_R, 235.6, 7, bold, BLACK, 'r');
  text(d.paymentPeriod, TEXT_R, 250.8, 8, font, BLACK, 'r');

  // Items
  box(76, 293, 432.5, 309, BAR);
  text('AMOUNT', TEXT_R, 298.3, 9, bold, BLACK, 'r');
  let y = 309;
  for (const item of d.items) {
    box(76, y, 432.5, y + ROW_H, ROW);
    text(item.label, TEXT_L, y + 4.1, 8);
    text(money(item.amount), TEXT_R, y + 4.1, 8, font, BLACK, 'r');
    y += ROW_H;
  }

  // Message and net payment
  const top = y + 16;
  const msgLines = d.message ? wrap(d.message, font, 8, 195) : [];
  const bottom = Math.max(top + 64, top + 21 + msgLines.length * 10.08 + 8);
  box(FRAME_L, top, 281, bottom, MESSAGE_BG);
  box(281, top, FRAME_R, bottom);
  text('Message', TEXT_L, top + 6.4, 7, bold);
  msgLines.forEach((line, i) => text(line, TEXT_L, top + 19.3 + i * 10.08, 8));
  text('NET PAYMENT', 428, top + 6.4, 7, bold, WHITE, 'r');
  text(`${d.currencySymbol}${money(d.net)}`, TEXT_R, top + 22.4, 20, bold, WHITE, 'r');

  page.drawRectangle({ x: FRAME_L, y: PAGE_H - bottom, width: FRAME_R - FRAME_L, height: bottom - 53.5, borderColor: FRAME, borderWidth: 1 });

  if (password) {
    doc.encrypt({
      userPassword: password,
      // Random owner password: knowing the birthday must not lift the restrictions.
      ownerPassword: crypto.randomUUID(),
      permissions: { printing: false, modifying: false, copying: false, annotating: false, fillingForms: false, documentAssembly: false },
    });
  }
  return doc.save();
}
