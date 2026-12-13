/**
 * ClientHunter AI - Full-stack QA verification script.
 *
 * Run with: node scripts/verify-full-stack.mjs
 * Requires the Next.js web app (:3000) and backend API (:5001) to be running.
 */
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';

const WEB = process.env.WEB_URL || 'http://localhost:3000';
const API = process.env.API_URL || 'http://localhost:5001/api/v1';

let pass = 0;
let fail = 0;
function ok(msg) { pass++; console.log(`  [PASS] ${msg}`); }
function bad(msg) { fail++; console.log(`  [FAIL] ${msg}`); }

function request(url, options = {}) {
  return new Promise((resolve) => {
    const mod = url.startsWith('https') ? https : http;
    const req = mod.request(url, options, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve({ status: res.statusCode, body, headers: res.headers }));
    });
    req.on('error', (e) => resolve({ status: 0, body: '', error: e.message }));
    if (options.timeout) req.setTimeout(options.timeout, () => req.destroy());
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function checkPage(url, label) {
  const r = await request(url, { timeout: 5000 });
  if (r.status === 200) ok(`${label} -> 200`);
  else bad(`${label} -> ${r.status} ${r.error || ''}`);
  return r;
}

function scanMojibake(file) {
  if (!fs.existsSync(file)) return null;
  const s = fs.readFileSync(file, 'utf8');
  const bads = [];
  if (/\uFFFD/.test(s)) bads.push('U+FFFD replacement char');
  if (/[ÂÃ]/.test(s)) bads.push('Â/Ã mojibake');
  if (/(â€|ðY|â€™|â€œ)/.test(s)) bads.push('mojibake glyph');
  return bads;
}

async function main() {
  console.log('\n=== 1. Next.js pages & assets ===');
  for (const [p, label] of [
    ['/', 'Landing'],
    ['/dashboard', 'Dashboard'],
    ['/signin', 'Sign In'],
    ['/signup', 'Sign Up'],
    ['/pricing', 'Pricing'],
    ['/features', 'Features'],
    ['/platforms', 'Platforms'],
    ['/how-it-works', 'How It Works'],
    ['/privacy', 'Privacy'],
    ['/terms', 'Terms'],
    ['/favicon.svg', 'Favicon'],
  ]) {
    await checkPage(WEB + p, label);
  }

  console.log('\n=== 2. Backend API ===');
  const health = await request(`${API}/health`, { timeout: 5000 });
  if (health.status === 200 && health.body.includes('healthy')) ok('Health endpoint healthy');
  else bad(`Health endpoint -> ${health.status} ${health.body.slice(0, 120)}`);

  const leads = await request(`${API}/leads?limit=1`, { timeout: 5000 });
  if (leads.status === 200) ok('Leads endpoint -> 200');
  else bad(`Leads endpoint -> ${leads.status}`);

  // Auth flow (creates one test user; safe to repeat with random email)
  const email = `qa_${Date.now()}@example.com`;
  const reg = await request(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password123', name: 'QA User' }),
    timeout: 5000,
  });
  if (reg.status === 201 || reg.status === 200) ok('Register -> success');
  else bad(`Register -> ${reg.status} ${reg.body.slice(0, 160)}`);

  const dup = await request(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password123' }),
    timeout: 5000,
  });
  if (dup.status === 409) ok('Duplicate email -> 409');
  else bad(`Duplicate email -> ${dup.status}`);

  const login = await request(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password123' }),
    timeout: 5000,
  });
  if (login.status === 200) ok('Login -> 200');
  else bad(`Login -> ${login.status} ${login.body.slice(0, 160)}`);

  let token = '';
  try { token = JSON.parse(login.body).data?.token || ''; } catch {}
  const me = await request(`${API}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
    timeout: 5000,
  });
  if (me.status === 200) ok('GET /auth/me -> 200');
  else bad(`GET /auth/me -> ${me.status}`);

  console.log('\n=== 3. Mojibake scan ===');
  const frontendFiles = [
    'apps/web/src/app/page.tsx',
    'apps/web/src/app/layout.tsx',
    'apps/web/src/app/globals.css',
    'apps/web/src/app/dashboard/dashboard-client.tsx',
    'apps/web/src/app/signin/signin-form.tsx',
    'apps/web/src/app/signup/signup-form.tsx',
    'apps/web/src/components/subscription-panel.tsx',
    'apps/web/src/lib/api.ts',
    'apps/mobile/App.tsx',
  ];
  for (const f of frontendFiles) {
    const bads = scanMojibake(path.resolve(f));
    if (bads === null) bad(`${f} missing`);
    else if (bads.length) bad(`${f} contains ${bads.join(', ')}`);
    else ok(`${f} clean`);
  }

  console.log(`\n=== RESULT: ${pass} passed, ${fail} failed ===`);
  process.exit(fail ? 1 : 0);
}

main();
