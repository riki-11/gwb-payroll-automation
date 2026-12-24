/**
 * When a payslip was sent, in epoch ms. Built from the row's own `date` + `timeSent` (UTC), not Cosmos `_ts`:
 * moving the database to a new account rewrote `_ts` on every old row.
 * `timeSent` is "04:21:53 PM", or "6/9/2025, 11:45:21 AM" on the oldest rows.
 */
export function sentAt(date: string, timeSent: string): number {
  const [y, mo, d] = date.split('-').map(Number);
  const m = /(\d+):(\d+):(\d+)\s*(AM|PM)/i.exec(timeSent);
  if (!m) return Date.UTC(y, mo - 1, d);
  const hour = (Number(m[1]) % 12) + (m[4].toUpperCase() === 'PM' ? 12 : 0);
  return Date.UTC(y, mo - 1, d, hour, Number(m[2]), Number(m[3]));
}
