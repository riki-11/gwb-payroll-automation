// TEST_MODE=true: for local runs and Vercel preview deployments; refused when
// VERCEL_ENV=production so the live site can never run in it. Log rows are tagged
// test and the log only ever shows test rows.
//
// Two flavours:
// - TEST_CLIENT_ID unset: no login, nothing is emailed (FAKE_SEND).
// - TEST_CLIENT_ID / TEST_CLIENT_SECRET set (an app registration that accepts personal
//   Microsoft accounts): sign in with a personal Outlook account and really send, but only
//   accounts in TEST_LOGIN_EMAILS may sign in and only TEST_RECIPIENTS may receive.
export const TEST_MODE = process.env.TEST_MODE === 'true' && process.env.VERCEL_ENV !== 'production';
export const TEST_LOGIN = TEST_MODE && !!process.env.TEST_CLIENT_ID;
export const FAKE_SEND = TEST_MODE && !TEST_LOGIN;

export const TEST_USER = { name: 'Test mode', email: 'test-mode@localhost' };

const list = (v?: string) => (v ?? '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
export const TEST_LOGIN_EMAILS = list(process.env.TEST_LOGIN_EMAILS);
const TEST_RECIPIENTS = list(process.env.TEST_RECIPIENTS);
/** Addresses a real test send may not go to. An empty TEST_RECIPIENTS refuses everyone. */
export const notTestRecipients = (to: string[]) => to.filter((a) => !TEST_RECIPIENTS.includes(a.toLowerCase()));

if (process.env.TEST_MODE === 'true') {
  console.warn(
    !TEST_MODE ? 'TEST_MODE ignored: VERCEL_ENV is production.'
    : TEST_LOGIN ? `TEST_MODE on with personal sign-in: ${TEST_LOGIN_EMAILS.length} account(s) may sign in, ${TEST_RECIPIENTS.length} address(es) may receive.`
    : 'TEST_MODE on: no login, no emails sent.'
  );
}
