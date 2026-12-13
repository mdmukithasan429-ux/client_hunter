/**
 * Creates (or reuses) a full PRO tester account through the real API flow:
 * register -> login -> subscription request -> admin approve -> verify ACTIVE.
 *
 * Usage: node scripts/create-premium-tester.mjs
 * Env overrides: TESTER_EMAIL, TESTER_PASSWORD, TESTER_NAME, API_URL
 */
const API = (process.env.API_URL || 'http://localhost:5001/api/v1').replace(/\/$/, '');
const email = process.env.TESTER_EMAIL || 'premium.tester@leadpulse.ai';
const password = process.env.TESTER_PASSWORD || 'Premium123!';
const name = process.env.TESTER_NAME || 'Premium Tester';

async function call(path, opts = {}) {
  const { headers, ...rest } = opts;
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(headers || {}) },
    ...rest,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text };
}

const reg = await call('/auth/register', {
  method: 'POST',
  body: JSON.stringify({ name, email, password }),
});
if (reg.status !== 201 && reg.status !== 409) {
  console.error(`Register failed (${reg.status}): ${reg.text.slice(0, 200)}`);
  process.exit(1);
}
console.log(reg.status === 201 ? 'Registered premium tester.' : 'Tester already exists; logging in.');

const login = await call('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password }),
});
if (login.status !== 200) {
  console.error(`Login failed (${login.status}): ${login.text.slice(0, 200)}`);
  process.exit(1);
}
const token = login.json.data.token;
const auth = { Authorization: `Bearer ${token}` };

// Ensure the tester carries the DB admin flag (complementing ADMIN_EMAILS).
const meId = login.json.data.user?.id;
let adminFlagSet = Boolean(login.json.data.user?.isAdmin);
if (meId) {
  const flag = await call(`/admin/users/${meId}`, {
    method: 'PATCH',
    headers: auth,
    body: JSON.stringify({ isAdmin: true }),
  });
  adminFlagSet = flag.status === 200 || adminFlagSet;
  console.log(adminFlagSet ? 'Premium tester DB admin flag set.' : `Admin flag step skipped (${flag.status}) — ADMIN_EMAILS allowlist may already cover it.`);
}

let status = await call('/subscriptions/status', { headers: auth });
if (status.json?.data?.plan !== 'PRO' || status.json?.data?.subStatus !== 'ACTIVE') {
  const trx = `TESTER${Date.now()}`;
  const req = await call('/subscriptions/request', {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({ transactionId: trx, paymentMethod: 'bkash', plan: 'PRO' }),
  });
  if (req.status !== 201) {
    console.error(`Subscription request failed (${req.status}): ${req.text.slice(0, 200)}`);
    process.exit(1);
  }
  const approve = await call(`/subscriptions/admin/${req.json.data.id}`, {
    method: 'PATCH',
    headers: auth,
    body: JSON.stringify({ action: 'approve' }),
  });
  if (approve.status !== 200) {
    console.error(`Approve failed (${approve.status}): ${approve.text.slice(0, 200)}`);
    process.exit(1);
  }
  status = await call('/subscriptions/status', { headers: auth });
}

const data = status.json?.data;
console.log(`Email:    ${email}`);
console.log(`Password: ${password}`);
console.log(`Plan:     ${data?.plan} (${data?.subStatus}, ${data?.remainingDays} days left)`);
console.log(`Expires:  ${data?.subExpiresAt}`);
console.log(`Admin:    ${adminFlagSet ? 'yes (DB flag and/or ADMIN_EMAILS allowlist)' : 'via ADMIN_EMAILS allowlist only'}`);
if (data?.plan !== 'PRO' || data?.subStatus !== 'ACTIVE') process.exit(1);
