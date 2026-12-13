import { NextFunction, Request, Response } from 'express';

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
}

/**
 * Lightweight in-memory sliding-window rate limiter (per IP + route).
 * Suitable for single-instance deployments; swap for a Redis-backed store
 * when scaling horizontally behind the optional BullMQ/Redis setup.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const { windowMs, max, message = 'Too many requests. Please try again shortly.' } = options;
  const hits = new Map<string, number[]>();

  return function rateLimiter(req: Request, res: Response, next: NextFunction): void {
    const now = Date.now();
    const key = `${req.ip || req.socket.remoteAddress || 'unknown'}:${req.baseUrl}${req.path}`;
    const windowStart = now - windowMs;

    const timestamps = (hits.get(key) ?? []).filter((ts) => ts > windowStart);

    if (timestamps.length >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((timestamps[0] + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.status(429).json({
        success: false,
        status: 'fail',
        message,
      });
      hits.set(key, timestamps);
      return;
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - timestamps.length)));

    // Opportunistic cleanup so the map cannot grow without bound.
    if (hits.size > 10000) {
      for (const [mapKey, stamps] of hits) {
        if (stamps.every((ts) => ts <= windowStart)) hits.delete(mapKey);
      }
    }

    next();
  };
}
