const API = 'http://localhost:5001/api/v1';
const email = `test_${Date.now()}@example.com`;
const password = 'password123';

async function call(path, opts = {}) {
  const { headers: extraHeaders, ...rest } = opts;
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json', ...(extraHeaders || {}) },
    ...rest,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text, headers: res.headers };
}

let pass = 0, fail = 0;
const check = (name, cond, extra='') => {
  if (cond) { pass++; console.log(`[PASS] ${name} ${extra}`); }
  else { fail++; console.log(`[FAIL] ${name} ${extra}`); }
};

const reg = await call('/auth/register', { method:'POST', body: JSON.stringify({email,password,name:'Test User'}) });
check('register 201', reg.status===201, `got ${reg.status} ${reg.text.slice(0,120)}`);
check('register FREE/EXPIRED', reg.json?.data?.user?.plan==='FREE' && reg.json?.data?.user?.subStatus==='EXPIRED');
const token = reg.json?.data?.token;
check('register token present', !!token);

const dup = await call('/auth/register', { method:'POST', body: JSON.stringify({email,password}) });
check('duplicate 409', dup.status===409, `got ${dup.status}`);

const badLogin = await call('/auth/login', { method:'POST', body: JSON.stringify({email,password:'wrongpass'}) });
check('bad login 401', badLogin.status===401, `got ${badLogin.status}`);

const login = await call('/auth/login', { method:'POST', body: JSON.stringify({email,password}) });
check('login 200', login.status===200, `got ${login.status}`);
const loginToken = login.json?.data?.token || token;

const me = await call('/auth/me', { headers:{Authorization:`Bearer ${loginToken}`} });
check('me 200', me.status===200, `got ${me.status} ${me.text.slice(0,120)}`);

const unauth = await call('/auth/me');
check('me unauth 401', unauth.status===401, `got ${unauth.status}`);

const trx = 'TRX' + Date.now();
const subReq = await call('/subscriptions/request', { method:'POST', headers:{Authorization:`Bearer ${loginToken}`}, body: JSON.stringify({transactionId:trx,paymentMethod:'bkash',plan:'PRO'}) });
check('subscription request 201', subReq.status===201, `got ${subReq.status} ${subReq.text.slice(0,160)}`);
const subId = subReq.json?.data?.id;

const dupTrx = await call('/subscriptions/request', { method:'POST', headers:{Authorization:`Bearer ${loginToken}`}, body: JSON.stringify({transactionId:trx,paymentMethod:'bkash',plan:'PRO'}) });
check('duplicate trx 409', dupTrx.status===409, `got ${dupTrx.status}`);

// Admin approval must come from an admin account: with ADMIN_EMAILS locked only
// the premium tester qualifies; in dev-fallback mode the own token also works.
const premiumLogin = async () => {
  const first = await call('/auth/login', { method:'POST', body: JSON.stringify({email:'premium.tester@leadpulse.ai', password:'Premium123!'}) });
  if (first.status===200) return first.json?.data?.token;
  await call('/auth/register', { method:'POST', body: JSON.stringify({name:'Premium Tester', email:'premium.tester@leadpulse.ai', password:'Premium123!'}) });
  const second = await call('/auth/login', { method:'POST', body: JSON.stringify({email:'premium.tester@leadpulse.ai', password:'Premium123!'}) });
  return second.status===200 ? second.json?.data?.token : null;
};
const adminTok = await premiumLogin();
let approve = adminTok ? await call(`/subscriptions/admin/${subId}`, { method:'PATCH', headers:{Authorization:`Bearer ${adminTok}`}, body: JSON.stringify({action:'approve'}) }) : null;
if (!approve || approve.status===403) {
  approve = await call(`/subscriptions/admin/${subId}`, { method:'PATCH', headers:{Authorization:`Bearer ${loginToken}`}, body: JSON.stringify({action:'approve'}) });
}
check('admin approve 200', approve.status===200, `got ${approve.status} ${approve.text.slice(0,160)}`);
check('approved ACTIVE', approve.json?.data?.subscription?.status==='ACTIVE');

const status = await call('/subscriptions/status', { headers:{Authorization:`Bearer ${loginToken}`} });
check('status 200', status.status===200, `got ${status.status}`);
check('status PRO/ACTIVE', status.json?.data?.plan==='PRO' && status.json?.data?.subStatus==='ACTIVE', JSON.stringify(status.json?.data||{}).slice(0,160));
check('remainingDays ~30', status.json?.data?.remainingDays>=29 && status.json?.data?.remainingDays<=30, `got ${status.json?.data?.remainingDays}`);

console.log(`\nResult: ${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
