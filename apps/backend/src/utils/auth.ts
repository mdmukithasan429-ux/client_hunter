import { Request } from 'express';

/**
 * Read the bearer token from `Authorization: Bearer <token>` or from the
 * `token` cookie set by the auth controller. Returns null when absent.
 */
export function getTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers['authorization'];
  if (authHeader) {
    const match = /^Bearer\s+(.+)$/i.exec(authHeader);
    if (match && match[1].trim()) return match[1].trim();
  }

  const cookieToken = req.cookies?.token;
  if (typeof cookieToken === 'string' && cookieToken.trim()) return cookieToken.trim();

  return null;
}
