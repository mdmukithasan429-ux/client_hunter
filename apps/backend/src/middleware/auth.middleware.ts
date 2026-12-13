import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { getTokenFromRequest } from '../utils/auth';
import { verifyToken } from '../utils/jwt';
import { AuthUser, SubStatus } from '../types';
import { env } from '../config/env';


function computeIsAdmin(email: string, dbIsAdmin = false): boolean {
  // Display flag: DB flag, allowlist, or dev fallback (empty allowlist =
  // any authenticated user is treated as admin, local development only).
  return (
    dbIsAdmin ||
    env.ADMIN_EMAILS.length === 0 ||
    env.ADMIN_EMAILS.includes(email.toLowerCase())
  );
}

/** Strict admin (DB flag or allowlist, never the dev fallback) — used for CRM ownership bypass. */
export function isStrictAdmin(user: Pick<AuthUser, 'email' | 'isAdminDb'> | undefined): boolean {
  if (!user) return false;
  return Boolean(user.isAdminDb) || env.ADMIN_EMAILS.includes(user.email.toLowerCase());
}

function withAdmin<T extends AuthUser>(user: T, dbIsAdmin = false): T {
  return { ...user, isAdmin: computeIsAdmin(user.email, dbIsAdmin), isAdminDb: dbIsAdmin || undefined };
}

const userSelect = {
  id: true,
  email: true,
  name: true,
  plan: true,
  subStatus: true,
  subExpiresAt: true,
  isAdmin: true,
  disabled: true,
} as const;

/**
 * Prefer fresh database values over stale token claims. If the database is
 * unavailable (in-memory fallback mode) the token claims are used as-is.
 */
async function resolveAuthUser(claims: AuthUser): Promise<AuthUser> {
  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: claims.id },
      select: userSelect,
    });
    if (dbUser) {
      return withAdmin(
        {
          id: dbUser.id,
          email: dbUser.email,
          name: dbUser.name,
          plan: dbUser.plan,
          subStatus: dbUser.subStatus,
          subExpiresAt: dbUser.subExpiresAt,
          disabled: dbUser.disabled,
        },
        dbUser.isAdmin,
      );
    }
  } catch {
    // DB unreachable - keep the claims carried by the token.
  }
  return withAdmin(claims);
}

/**
 * Auto-downgrade: an ACTIVE subscription whose expiry has passed is written
 * back to EXPIRED so every consumer sees a consistent state.
 */
export async function syncExpiredSubscription(user: AuthUser): Promise<AuthUser> {
  let current = user;

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: userSelect,
    });

    if (dbUser) {
      current = withAdmin(
        {
          id: dbUser.id,
          email: dbUser.email,
          name: dbUser.name,
          plan: dbUser.plan,
          subStatus: dbUser.subStatus,
          subExpiresAt: dbUser.subExpiresAt,
          disabled: dbUser.disabled,
        },
        dbUser.isAdmin,
      );

      if (
        dbUser.subStatus === SubStatus.ACTIVE &&
        dbUser.subExpiresAt &&
        dbUser.subExpiresAt.getTime() < Date.now()
      ) {
        await prisma.user.update({
          where: { id: dbUser.id },
          data: { subStatus: SubStatus.EXPIRED },
        });
        current = { ...current, subStatus: SubStatus.EXPIRED };
      }
    }
  } catch {
    // DB unreachable - fall through to the in-memory expiry check below.
  }

  if (
    current.subStatus === SubStatus.ACTIVE &&
    current.subExpiresAt &&
    current.subExpiresAt.getTime() < Date.now()
  ) {
    current = { ...current, subStatus: SubStatus.EXPIRED };
  }

  return withAdmin(current, Boolean(current.isAdminDb));
}

/**
 * Optional auth for CRM lead routes: attach `req.user` when a valid token is
 * presented, otherwise continue anonymously (SSR/scripts/machine-key path).
 * A valid token for a disabled account is rejected outright.
 */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = getTokenFromRequest(req);
    if (!token) {
      next();
      return;
    }
    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      next(); // Invalid token on an optional-auth route = anonymous, not an error.
      return;
    }
    if (!payload?.sub || !payload?.email) {
      next();
      return;
    }
    const claims: AuthUser = {
      id: payload.sub,
      email: payload.email,
      plan: payload.plan || 'FREE',
      subStatus: payload.subStatus || SubStatus.EXPIRED,
    };
    req.user = await resolveAuthUser(claims);
    if (req.user.disabled) {
      next(AppError.forbidden('This account has been disabled. Contact support.'));
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}

/** Require a valid bearer token or `token` cookie. Attaches `req.user`. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = getTokenFromRequest(req);
    if (!token) {
      next(AppError.unauthorized('Authentication required. Please log in.'));
      return;
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      next(AppError.unauthorized('Invalid or expired authentication token.'));
      return;
    }

    if (!payload?.sub || !payload?.email) {
      next(AppError.unauthorized('Invalid authentication token payload.'));
      return;
    }

    const claims: AuthUser = {
      id: payload.sub,
      email: payload.email,
      plan: payload.plan || 'FREE',
      subStatus: payload.subStatus || SubStatus.EXPIRED,
    };

    req.user = await resolveAuthUser(claims);
    if (req.user.disabled) {
      next(AppError.forbidden('This account has been disabled. Contact support.'));
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}

let warnedAdminAllowAll = false;

/**
 * Require an admin account (email allowlist via ADMIN_EMAILS).
 * If ADMIN_EMAILS is unset, any authenticated user passes (dev fallback) with
 * a one-time warning — set ADMIN_EMAILS in production to lock admin routes.
 */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(AppError.unauthorized('Authentication required. Please log in.'));
    return;
  }

  if (env.ADMIN_EMAILS.length === 0) {
    if (!warnedAdminAllowAll) {
      warnedAdminAllowAll = true;
      console.warn('[admin-warning] ADMIN_EMAILS is not set; admin endpoints accept any authenticated user. Set ADMIN_EMAILS in production.');
    }
    next();
    return;
  }

  if (!env.ADMIN_EMAILS.includes(req.user.email.toLowerCase())) {
    next(AppError.forbidden('Admin access required.'));
    return;
  }

  next();
}

/** Require an ACTIVE, non-expired subscription. Auto-downgrades stale rows. */
export async function requireActiveSubscription(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(AppError.unauthorized('Authentication required. Please log in.'));
      return;
    }

    const current = await syncExpiredSubscription(req.user);
    req.user = current;

    if (current.subStatus !== SubStatus.ACTIVE) {
      next(AppError.forbidden('An active subscription is required to access this resource.'));
      return;
    }

    next();
  } catch (err) {
    next(err);
  }
}
