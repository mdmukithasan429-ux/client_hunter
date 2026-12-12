import IORedis from 'ioredis';
import { env } from './env';

/**
 * Shared IORedis connection for BullMQ and general caching.
 * Redis is optional for local SQLite development.
 */
export const redisEnabled = Boolean(env.REDIS_URL);

export const redisConnection = redisEnabled
  ? new IORedis(env.REDIS_URL, {
      // Required by BullMQ - disables the per-request retry limit
      maxRetriesPerRequest: null,
      // Keep alive to avoid idle disconnects from hosted Redis
      enableReadyCheck: false,
      // Reconnect strategy
      retryStrategy(times: number) {
        if (times > 5) {
          console.error('[error] Redis: too many reconnect attempts, giving up.');
          return null;
        }
        const delay = Math.min(times * 200, 2000);
        console.warn(`[warn] Redis: reconnecting in ${delay}ms (attempt ${times})`);
        return delay;
      },
    })
  : null;

if (redisConnection) {
  redisConnection.on('connect', () => {
    console.log('[ok] Redis connected successfully.');
  });

  redisConnection.on('error', (err) => {
    console.error('[error] Redis connection error:', err.message);
  });
} else {
  console.log('[info] REDIS_URL not set. BullMQ queue disabled; scan endpoints will run synchronously/fallback mode.');
}

export default redisConnection;
