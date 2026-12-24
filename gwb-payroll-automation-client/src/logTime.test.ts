import test from 'node:test';
import assert from 'node:assert/strict';
import { sentAt } from './logTime.ts';

test('sentAt reads both stored time formats as UTC', () => {
  assert.equal(sentAt('2026-12-15', '04:21:53 PM'), Date.UTC(2026, 11, 15, 16, 21, 53));
  assert.equal(sentAt('2026-12-15', '12:00:05 AM'), Date.UTC(2026, 11, 15, 0, 0, 5));
  assert.equal(sentAt('2026-12-15', '12:30:00 PM'), Date.UTC(2026, 11, 15, 12, 30, 0));
  assert.equal(sentAt('2025-06-09', '6/9/2025, 11:45:21 AM'), Date.UTC(2025, 5, 9, 11, 45, 21));
  assert.equal(sentAt('2026-12-15', ''), Date.UTC(2026, 11, 15));
});
