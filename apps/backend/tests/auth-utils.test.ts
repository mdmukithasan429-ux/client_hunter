import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import type { z } from 'zod';

type PasswordModule = typeof import('../src/utils/password');
type JwtModule = typeof import('../src/utils/jwt');
type AuthSchemas = typeof import('../src/validations/auth');
type GoogleModule = typeof import('../src/utils/google');

let hashPassword: PasswordModule['hashPassword'];
let comparePassword: PasswordModule['comparePassword'];
let signToken: JwtModule['signToken'];
let verifyToken: JwtModule['verifyToken'];
let registerSchema: AuthSchemas['registerSchema'];
let loginSchema: AuthSchemas['loginSchema'];
let subscriptionRequestSchema: AuthSchemas['subscriptionRequestSchema'];
let buildGoogleAuthUrl: GoogleModule['buildGoogleAuthUrl'];
let isGoogleOAuthConfigured: GoogleModule['isGoogleOAuthConfigured'];

before(async () => {
  // Google OAuth + JWT config must be set before importing modules that read env at load time.
  process.env.GOOGLE_CLIENT_ID = 'test-client-id';
  process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';
  process.env.JWT_SECRET = 'test-jwt-secret-for-unit-tests';

  ({ hashPassword, comparePassword } = await import('../src/utils/password'));
  ({ signToken, verifyToken } = await import('../src/utils/jwt'));
  ({ registerSchema, loginSchema, subscriptionRequestSchema } = await import('../src/validations/auth'));
  ({ buildGoogleAuthUrl, isGoogleOAuthConfigured } = await import('../src/utils/google'));
});

describe('password hashing', () => {
  it('hashes and verifies a correct password', async () => {
    const hash = await hashPassword('correct horse battery');
    assert.notEqual(hash, 'correct horse battery');
    assert.equal(await comparePassword('correct horse battery', hash), true);
  });

  it('rejects a wrong password', async () => {
    const hash = await hashPassword('correct horse battery');
    assert.equal(await comparePassword('wrong password', hash), false);
  });
});

describe('jwt sign/verify', () => {
  it('round-trips claims including plan and subStatus', () => {
    const token = signToken({ sub: 'user_1', email: 'a@example.com', plan: 'PRO', subStatus: 'ACTIVE' });
    const payload = verifyToken(token);
    assert.equal(payload.sub, 'user_1');
    assert.equal(payload.plan, 'PRO');
    assert.equal(payload.subStatus, 'ACTIVE');
  });

  it('rejects a tampered token', () => {
    const token = signToken({ sub: 'user_1', email: 'a@example.com', plan: 'FREE', subStatus: 'EXPIRED' });
    assert.throws(() => verifyToken(`${token}x`));
  });
});

describe('auth validation schemas', () => {
  it('register normalizes email (trim + lowercase) and trims name', () => {
    const parsed = registerSchema.parse({ name: '  Jane Doe  ', email: '  JANE@Example.COM ', password: 'password123' });
    assert.equal(parsed.email, 'jane@example.com');
    assert.equal(parsed.name, 'Jane Doe');
  });

  it('register rejects short passwords and invalid emails', () => {
    assert.throws(() => registerSchema.parse({ email: 'a@example.com', password: 'short' }));
    assert.throws(() => registerSchema.parse({ email: 'not-an-email', password: 'password123' }));
  });

  it('login requires a password', () => {
    assert.throws(() => loginSchema.parse({ email: 'a@example.com', password: '' }));
  });

  it('subscription request restricts payment methods and plans', () => {
    const ok = subscriptionRequestSchema.parse({ transactionId: 'TRX123', paymentMethod: 'bkash', plan: 'PRO' });
    assert.equal(ok.plan, 'PRO');
    assert.throws(() =>
      subscriptionRequestSchema.parse({ transactionId: 'TRX123', paymentMethod: 'paypal', plan: 'PRO' }),
    );
    assert.throws(() =>
      subscriptionRequestSchema.parse({ transactionId: 'ab', paymentMethod: 'nagad', plan: 'PRO' }),
    );
  });
});

describe('google oauth helpers', () => {
  it('reports configured when client credentials are present', () => {
    assert.equal(isGoogleOAuthConfigured(), true);
  });

  it('builds an authorization URL with state and scopes', () => {
    const url = new URL(buildGoogleAuthUrl('state-123'));
    assert.equal(url.hostname, 'accounts.google.com');
    assert.equal(url.searchParams.get('client_id'), 'test-client-id');
    assert.equal(url.searchParams.get('state'), 'state-123');
    assert.equal(url.searchParams.get('response_type'), 'code');
    assert.match(url.searchParams.get('scope') ?? '', /email/);
  });
});

// Keep zod types referenced so unused-import linting stays quiet in editors.
export type _ZodKeepAlive = z.ZodTypeAny;
