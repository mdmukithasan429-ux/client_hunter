import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { getTokenFromRequest } from '../utils/auth';
import { verifyToken } from '../utils/jwt';
import { AuthUser, SubStatus } from '../types';

const userSelect = {
  id: true,
  email: true,
  name: true,
  plan: true,
  subStatus: true,
  subExpiresAt: true,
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
      return {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        plan: dbUser.plan,
        subStatus: dbUser.subStatus,
        subExpiresAt: dbUser.subExpiresAt,
      };
    }
  } catch {
    // DB unreachable - keep the claims carried by the token.
  }
  return claims;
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
      current = {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        plan: dbUser.plan,
        subStatus: dbUser.subStatus,
        subExpiresAt: dbUser.subExpiresAt,
      };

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

  return current;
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
    next();
  } catch (err) {
    next(err);
  }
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
