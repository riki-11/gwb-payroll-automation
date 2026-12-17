// Run: yarn test   (node's own test runner; made-up data only)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { PDFDocument } from '@cantoo/pdf-lib';
import { amount, birthday, buildPayslips, readWorkbook } from './payroll.ts';
import { money, payslipPdf, textOn } from './pdf.ts';
import { PRODUCTIONS, samplePdfData } from './productions.ts';

const prod = { prefix: 'TST', currency: '£', items: [
  { code: 'BASIC', label: 'Basic Pay' }, { code: 'ALLOW', label: 'Touring Allowance' }, { code: 'WPEN', label: 'Worker Pension Payment' },
] };

function fixture(): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    ['Worker No.', 'Email', 'Title', 'Name', 'Address', 'Birthday', 'Currency'],
    ['TST001', 'a@example.com', 'Mr.', 'Alan Able', '1 Road, Town', '04-02-1990', ''],
    ['TST002', 'b@example.com agent@example.com', 'Ms.', 'Bea Bell', '2 Road', '23-11-1994', 'USD'],
    ['TST003', '', 'Mr.', 'Cal Cole', '3 Road', '1990-01-01', ''],
    ['TST004', 'd@example.com', 'Mx.', 'Dee Dunn', '4 Road', '30-07-1985', ''],
    ['TST004', 'd2@example.com', 'Mx.', 'Dee Dunn', '4 Road', '30-07-1985', ''],
    ['TST005', 'e@example.com', 'Mr.', 'Eli Eck', '5 Road', 32874, ''], // Excel date serial: 01-01-1990
  ]), 'Employees');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    ['Employee Work Number', "Employee's Name", 'Item Code', 'Item Name', 'Item Indicator', 'Quantity', 'Amount', 'Message'],
    [1, 'Alan Able', 'ALLOW', '', 'P', 1, 100, ''],
    [1, 'Alan Able', 'BASIC', '', 'P', 1, 0, 'first'],
    [1, 'Alan Able', 'ALLOW', '', 'P', 2, 25.5, ''], // duplicate code sums
    [1, 'Alan Able', 'WPEN', '', 'D', 1, -10, 'last message wins'], // negative deduction
    [2, 'Bea  BELL', 'BASIC', '', 'P', 1, 300, ''], // same name, other case/spacing
    [2, 'Bea Bell', 'XYZ', '', 'P', 1, 5, ''], // unknown code
    [3, 'Cal Cole', 'BASIC', '', 'P', 1, 50, ''],
    [4, 'Dee Dunn', 'BASIC', '', 'P', 1, 50, ''],
    [5, 'Eli Eckert', 'BASIC', '', 'P', 1, 'abc', ''], // name mismatch + non-numeric
    [9, 'Nobody', 'BASIC', '', 'P', 1, 10, ''], // not in worker list
    ['', '', '', '', '', '', '', ''],
  ]), 'Payroll Sheet');
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
}

test('cell helpers', () => {
  assert.equal(birthday('04-02-1990'), '04-02-1990');
  assert.equal(birthday('4-2-1990'), '');
  assert.equal(birthday('31-13-1990'), '');
  assert.equal(birthday(32874), '01-01-1990');
  assert.equal(amount(''), 0);
  assert.equal(amount('1,234.50'), 1234.5);
  assert.equal(amount('(10)'), -10);
  assert.equal(amount('abc'), null);
  assert.equal(money(-45.2), '(45.20)');
  assert.equal(money(1234.5), '1,234.50');
});

test('payslips from a workbook', () => {
  const { workers, payroll } = readWorkbook(fixture());
  assert.equal(workers.length, 6);
  const { payslips, sheetProblems } = buildPayslips(workers, payroll, prod);
  const by = Object.fromEntries(payslips.map((p) => [p.no, p]));
  assert.deepEqual(sheetProblems, []);
  assert.deepEqual(payslips.map((p) => p.no), ['TST001', 'TST002', 'TST003', 'TST004', 'TST005', 'TST009']);

  const a = by.TST001;
  assert.deepEqual(a.items.map((i) => [i.code, i.amount]), [['ALLOW', 151], ['WPEN', -10]]); // zero BASIC dropped, payslip order
  assert.equal(a.net, 141);
  assert.equal(a.message, 'last message wins');
  assert.equal(a.currency, '£');
  assert.ok(a.sendable);
  assert.deepEqual(a.problems, []);

  const b = by.TST002;
  assert.deepEqual(b.worker?.emails, ['b@example.com', 'agent@example.com']);
  assert.equal(b.currency, '$');
  assert.equal(b.items.find((i) => i.code === 'XYZ')?.label, 'XYZ');
  assert.deepEqual(b.problems, [{ text: 'Unknown item code XYZ', blocking: false }]);
  assert.ok(b.sendable);

  assert.ok(by.TST003.problems.some((p) => p.text === 'Email missing'));
  assert.ok(by.TST003.problems.some((p) => p.text.startsWith('Birthday')));
  assert.ok(!by.TST003.sendable);

  assert.ok(by.TST004.problems.some((p) => p.text.includes('2 times')));
  assert.ok(!by.TST004.sendable);

  const e = by.TST005;
  assert.equal(e.worker?.birthday, '01-01-1990');
  assert.ok(e.problems.some((p) => p.text === 'Name in payroll is "Eli Eckert"' && !p.blocking));
  assert.ok(e.problems.some((p) => p.text.includes('amount is not a number') && p.blocking));
  assert.ok(!e.sendable);

  const n = by.TST009;
  assert.equal(n.worker, undefined);
  assert.equal(n.problems[0].text, 'Not in worker list');
  assert.ok(!n.sendable);
});

test('missing tab is a readable error', () => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['x']]), 'Sheet1');
  assert.throws(() => readWorkbook(XLSX.write(wb, { type: 'array', bookType: 'xlsx' })), /no "Employees" tab/);
});

test('locked PDF opens only with the birthday', async () => {
  const d = samplePdfData(PRODUCTIONS[1]);
  const locked = await payslipPdf(d, '04-02-1990');
  await assert.rejects(PDFDocument.load(locked, { password: '01-01-2000' }));
  assert.equal((await PDFDocument.load(locked, { password: '04-02-1990' })).getPageCount(), 1);
});

test('header text turns black on a light colour, stays white on the default grey', () => {
  const white = textOn('#999999'), black = textOn('#FFF2CC');
  assert.deepEqual([white.red, white.green, white.blue], [1, 1, 1]);
  assert.deepEqual([black.red, black.green, black.blue], [0, 0, 0]);
  assert.deepEqual(textOn('#2F5233'), white);
});
