// Deep API surface probe: exercise every route group + error paths.
const API = 'http://localhost:5001/api/v1';
let pass = 0, fail = 0;
const check = (name, cond, extra = '') => {
  if (cond) { pass++; console.log(`[PASS] ${name} ${extra}`); }
  else { fail++; console.log(`[FAIL] ${name} ${extra}`); }
};
async function call(path, opts = {}) {
  const { headers: h, ...rest } = opts;
  const res = await fetch(API + path, { headers: { 'Content-Type': 'application/json', ...(h || {}) }, ...rest });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text };
}

// Health + root
let r = await call('/health');
check('GET /health 200', r.status === 200 && r.json?.success === true, `got ${r.status}`);

// Leads read paths
r = await call('/leads?limit=2');
check('GET /leads 200', r.status === 200, `got ${r.status}`);
check('GET /leads shape', Array.isArray(r.json?.data) || Array.isArray(r.json?.data?.data), r.text.slice(0, 80));

r = await call('/leads?page=abc&limit=-5');
check('GET /leads bad pagination handled (no 500)', r.status < 500, `got ${r.status}`);

// Scan validation: missing userId must 400, not 500
r = await call('/leads/scan', { method: 'POST', body: JSON.stringify({}) });
check('POST /leads/scan {} -> 400', r.status === 400, `got ${r.status} ${r.text.slice(0, 100)}`);

//malformed JSON body
try {
  const res = await fetch(API + '/leads/scan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json' });
  check('POST malformed JSON -> 4xx (no crash)', res.status >= 400 && res.status < 500, `got ${res.status}`);
} catch (e) { check('POST malformed JSON -> 4xx (no crash)', false, e.message); }

// Users CRUD validation
r = await call('/users', { method: 'POST', body: JSON.stringify({}) });
check('POST /users {} -> 4xx handled', r.status >= 400 && r.status < 500, `got ${r.status} ${r.text.slice(0, 100)}`);

r = await call('/users/nonexistent-id');
check('GET /users/:id missing -> 4xx handled', r.status >= 400 && r.status < 500, `got ${r.status} ${r.text.slice(0, 100)}`);

// Unknown route -> 404 JSON
r = await call('/does-not-exist');
check('GET unknown -> 404', r.status === 404, `got ${r.status} ${r.text.slice(0, 80)}`);

// Auth edge cases
const email = `probe_${Date.now()}@example.com`;
r = await call('/auth/register', { method: 'POST', body: JSON.stringify({ email: 'not-an-email', password: 'short' }) });
check('register bad email/short pw -> 400', r.status === 400, `got ${r.status}`);

r = await call('/auth/register', { method: 'POST', body: JSON.stringify({ email, password: 'password123', name: 'Probe' }) });
check('register ok 201', r.status === 201, `got ${r.status}`);
const token = r.json?.data?.token;

r = await call('/auth/login', { method: 'POST', body: JSON.stringify({ email, password: 'wrong' }) });
check('login wrong pw -> 401', r.status === 401, `got ${r.status}`);

r = await call('/auth/me', { headers: { Authorization: 'Bearer garbage.token.here' } });
check('me garbage token -> 401', r.status === 401, `got ${r.status}`);

r = await call('/subscriptions/status');
check('subscription status unauth -> 401', r.status === 401, `got ${r.status}`);

r = await call('/subscriptions/request', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ transactionId: 'x', paymentMethod: 'paypal', plan: 'PRO' }) });
check('subscription bad method -> 400', r.status === 400, `got ${r.status} ${r.text.slice(0, 120)}`);

r = await call('/subscriptions/admin/nonexistent', { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: 'approve' }) });
check('admin approve missing -> 404', r.status === 404, `got ${r.status} ${r.text.slice(0, 120)}`);

// Chat route probe (may require body)
r = await call('/chat', { method: 'POST', body: JSON.stringify({}) });
check('POST /chat {} handled (no 500 crash)', r.status < 500, `got ${r.status} ${r.text.slice(0, 120)}`);

// Password-reset + provider probes (Phase 18)
r = await call('/auth/providers');
check('GET /auth/providers reports apple=false', r.status === 200 && r.json?.data?.apple === false, `got ${r.status} ${r.text.slice(0, 120)}`);

r = await call('/auth/apple');
check('GET /auth/apple -> structured 503 (not configured)', r.status === 503 && r.json?.success === false, `got ${r.status} ${r.text.slice(0, 120)}`);

r = await call('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: 'not-an-email' }) });
check('POST /auth/forgot-password invalid email -> 400', r.status === 400, `got ${r.status}`);

r = await call('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token: 'short', password: 'NewPass456!' }) });
check('POST /auth/reset-password short token -> 400', r.status === 400, `got ${r.status}`);

console.log(`\nAPI probe: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
