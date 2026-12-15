// TEST_MODE=true: no Microsoft login, emails are not sent, and the log only ever
// shows test rows. For local runs and Vercel preview deployments; refused when
// VERCEL_ENV=production so the live site can never run in it.
export const TEST_MODE = process.env.TEST_MODE === 'true' && process.env.VERCEL_ENV !== 'production';

export const TEST_USER = { name: 'Test mode', email: 'test-mode@localhost' };

if (process.env.TEST_MODE === 'true') {
  console.warn(TEST_MODE ? 'TEST_MODE on: no login, no emails sent, test log rows only.' : 'TEST_MODE ignored: VERCEL_ENV is production.');
}
