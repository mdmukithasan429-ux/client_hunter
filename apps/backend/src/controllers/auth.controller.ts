import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { prisma } from '../config/db';
import { ApiResponse } from '../utils/apiResponse';
import { AppError } from '../utils/appError';
import { hashPassword, comparePassword } from '../utils/password';
import { signToken } from '../utils/jwt';
import crypto from 'crypto';
import {
  buildGoogleAuthUrl,
  exchangeCodeForAccessToken,
  fetchGoogleProfile,
  isGoogleOAuthConfigured,
} from '../utils/google';
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from '../validations/auth';
import { PlanType, SubStatus } from '../types';

const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days, matches JWT_EXPIRES_IN

const cookieOptions = {
  httpOnly: true,
  sameSite: env.isProd ? ('none' as const) : ('lax' as const),
  secure: env.isProd,
  maxAge: COOKIE_MAX_AGE,
  path: '/',
};

const clearCookieOptions = {
  httpOnly: true,
  sameSite: env.isProd ? ('none' as const) : ('lax' as const),
  secure: env.isProd,
  path: '/',
};

const oauthStateCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: env.isProd,
  path: '/',
};

interface PendingOAuthSession {
  user: ReturnType<typeof publicUser>;
  token: string;
  expiresAt: number;
}

const pendingOAuthCodes = new Map<string, PendingOAuthSession>();

function createOAuthExchangeCode(user: ReturnType<typeof publicUser>, token: string): string {
  const now = Date.now();
  for (const [key, entry] of pendingOAuthCodes) {
    if (entry.expiresAt <= now) pendingOAuthCodes.delete(key);
  }
  const code = crypto.randomBytes(24).toString('hex');
  pendingOAuthCodes.set(code, { user, token, expiresAt: now + 2 * 60 * 1000 });
  return code;
}

function getRequestOrigin(req: Request): string | undefined {
  const host = req.get('host');
  if (!host) return undefined;
  return `${req.protocol}://${host}`;
}

function issueToken(user: { id: string; email: string; plan: string; subStatus: string }): string {
  return signToken({
    sub: user.id,
    email: user.email,
    plan: user.plan,
    subStatus: user.subStatus,
  });
}

function publicUser(user: { id: string; email: string; plan: string; subStatus: string; isAdmin?: boolean }) {
  return {
    id: user.id,
    email: user.email,
    plan: user.plan,
    subStatus: user.subStatus,
    isAdmin:
      Boolean(user.isAdmin) ||
      (!env.isProd && env.ADMIN_EMAILS.length === 0) ||
      env.ADMIN_EMAILS.includes(user.email.toLowerCase()),
  };
}

export class AuthController {
  /** Create a FREE account with an EXPIRED subscription. */
  static async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, email, password } = registerSchema.parse(req.body);

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        throw AppError.conflict(
          'An account with this email already exists. Please log in instead.'
        );
      }

      const hashedPassword = await hashPassword(password);
      const user = await prisma.user.create({
        data: {
          email,
          name,
          password: hashedPassword,
          plan: PlanType.FREE,
          subStatus: SubStatus.EXPIRED,
        },
      });

      const token = issueToken(user);
      res.cookie('token', token, cookieOptions);

      ApiResponse.created(res, {
        message: 'Account registered successfully.',
        data: { user: publicUser(user), token },
      });
    } catch (err) {
      next(err);
    }
  }

  /** Verify credentials and return a token carrying the current plan/status. */
  static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = loginSchema.parse(req.body);

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || !user.password) {
        throw AppError.unauthorized('Invalid email or password.');
      }

      const passwordMatches = await comparePassword(password, user.password);
      if (!passwordMatches) {
        throw AppError.unauthorized('Invalid email or password.');
      }

      if (user.disabled) {
        throw AppError.forbidden('This account has been disabled. Contact support.');
      }

      const token = issueToken(user);
      res.cookie('token', token, cookieOptions);

      ApiResponse.success(res, {
        message: 'Logged in successfully.',
        data: { user: publicUser(user), token },
      });
    } catch (err) {
      next(err);
    }
  }

  /** Clear the HTTP-only auth cookie. */
  static async logout(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      res.clearCookie('token', clearCookieOptions);
      ApiResponse.success(res, { message: 'Logged out successfully.', data: null });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /auth/forgot-password — always returns the same generic message to
   * avoid account enumeration. When the account exists, a raw reset token is
   * generated, only its SHA-256 hash is stored (30 min expiry), and the reset
   * link is logged (dev) — wire an email provider in production to deliver it.
   */
  static async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = forgotPasswordSchema.parse(req.body);
      const user = await prisma.user.findUnique({ where: { email } });

      if (user) {
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        await prisma.user.update({
          where: { id: user.id },
          data: {
            passwordResetTokenHash: tokenHash,
            passwordResetExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
          },
        });
        if (env.isDev) {
          console.log(
            `[auth] Password reset requested for ${email}. Reset link (dev log): ${env.FRONTEND_URL}/reset-password?token=${rawToken}`,
          );
        }
      }

      ApiResponse.success(res, {
        message: 'If an account exists for that email, a password reset link has been sent.',
        data: null,
      });
    } catch (err) {
      next(err);
    }
  }

  /** POST /auth/reset-password — verify hashed token + expiry, then set the new password. */
  static async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token, password } = resetPasswordSchema.parse(req.body);
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

      const user = await prisma.user.findFirst({
        where: {
          passwordResetTokenHash: tokenHash,
          passwordResetExpiresAt: { gt: new Date() },
        },
      });
      if (!user) {
        throw AppError.badRequest('This reset link is invalid or has expired. Request a new one.');
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          password: await hashPassword(password),
          passwordResetTokenHash: null,
          passwordResetExpiresAt: null,
        },
      });

      ApiResponse.success(res, {
        message: 'Password updated successfully. Please sign in.',
        data: null,
      });
    } catch (err) {
      next(err);
    }
  }

  /** Apple sign-in is not wired up — structured 503 so clients can degrade gracefully. */
  static async appleSignIn(_req: Request, res: Response): Promise<void> {
    res.status(503).json({
      success: false,
      status: 'error',
      message: 'Apple sign-in is not configured on the server (requires an Apple Developer account and /auth/apple OAuth setup).',
    });
  }

  /** Public provider availability for the frontend (e.g. Google button). */
  static async providers(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      ApiResponse.success(res, {
        message: 'Auth providers retrieved successfully.',
        data: { google: isGoogleOAuthConfigured(), apple: false },
      });
    } catch (err) {
      next(err);
    }
  }

  /** Start Google OAuth: redirect to Google consent with a CSRF state cookie. */
  static async googleRedirect(req: Request, res: Response): Promise<void> {
    if (!isGoogleOAuthConfigured()) {
      const frontend = env.FRONTEND_URL.replace(/\/$/, '');
      if (req.accepts('html')) {
        res.redirect(`${frontend}/signin?error=google_not_configured`);
        return;
      }
      res.status(503).json({
        success: false,
        status: 'error',
        message: 'Google sign-in is not configured on the server (set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET).',
      });
      return;
    }
    const state = crypto.randomBytes(24).toString('hex');
    res.cookie('google_oauth_state', state, {
      ...oauthStateCookieOptions,
      maxAge: 10 * 60 * 1000,
    });
    res.redirect(buildGoogleAuthUrl(state, getRequestOrigin(req)));
  }

  /** Google OAuth callback: exchange code, provision/find user, issue session cookie + 1-time code. */
  static async googleCallback(req: Request, res: Response): Promise<void> {
    const frontend = env.FRONTEND_URL.replace(/\/$/, '');
    const fail = (reason: string) => {
      res.clearCookie('google_oauth_state', oauthStateCookieOptions);
      res.redirect(`${frontend}/signin?error=${reason}`);
    };

    if (!isGoogleOAuthConfigured()) {
      fail('google_not_configured');
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const expectedState = (req.cookies?.google_oauth_state as string | undefined) ?? '';

    if (!code || !state || !expectedState || state !== expectedState) {
      fail('google_state');
      return;
    }

    try {
      const requestOrigin = getRequestOrigin(req);
      const accessToken = await exchangeCodeForAccessToken(code, requestOrigin);
      const profile = await fetchGoogleProfile(accessToken);
      if (profile.email_verified === false) {
        fail('google_unverified');
        return;
      }
      const email = profile.email.trim().toLowerCase();

      let user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        user = await prisma.user.create({
          data: {
            email,
            name: profile.name ?? null,
            password: null,
            plan: PlanType.FREE,
            subStatus: SubStatus.EXPIRED,
          },
        });
      }

      if (user.disabled) {
        fail('account_disabled');
        return;
      }

      const token = issueToken(user);
      const sessionUser = publicUser(user);
      const exchangeCode = createOAuthExchangeCode(sessionUser, token);
      res.cookie('token', token, cookieOptions);
      res.clearCookie('google_oauth_state', oauthStateCookieOptions);
      // Pass a short-lived single-use exchange code so cross-origin SPAs can also store Bearer auth.
      res.redirect(`${frontend}/auth/success?code=${encodeURIComponent(exchangeCode)}`);
    } catch (err) {
      console.error('[error] Google OAuth callback failed:', err);
      fail('google_failed');
    }
  }

  /** Exchange a single-use Google OAuth redirect code for { user, token }. */
  static async exchangeOAuthCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
      if (!code) {
        throw AppError.badRequest('OAuth exchange code is required.');
      }
      const pending = pendingOAuthCodes.get(code);
      pendingOAuthCodes.delete(code);
      if (!pending || pending.expiresAt <= Date.now()) {
        throw AppError.unauthorized('Google sign-in session expired. Please try again.');
      }
      res.cookie('token', pending.token, cookieOptions);
      ApiResponse.success(res, {
        message: 'Google sign-in completed successfully.',
        data: { user: pending.user, token: pending.token },
      });
    } catch (err) {
      next(err);
    }
  }

  /** Return the principal attached by requireAuth. */
  static async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required. Please log in.');
      }
      ApiResponse.success(res, {
        message: 'Current user retrieved successfully.',
        data: req.user,
      });
    } catch (err) {
      next(err);
    }
  }
}
