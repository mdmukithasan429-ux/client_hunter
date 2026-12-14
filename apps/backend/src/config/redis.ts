import IORedis from 'ioredis';
import { env } from './env';

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

/**
 * Shared IORedis connection for BullMQ and general caching.
 * Disabled in serverless runtimes and when REDIS_URL is unset.
 */
export const redisEnabled = !isServerless && Boolean(env.REDIS_URL);

export const redisConnection = redisEnabled
  ? new IORedis(env.REDIS_URL, {
      // Required by BullMQ - disables the per-request retry limit
      maxRetriesPerRequest: null,
      // Keep alive to avoid idle disconnects from hosted Redis
      enableReadyCheck: false,
      // Reconnect strategy: exponential backoff capped at 30s, never give up
      // permanently (a Redis that starts later should be picked up). Logs are
      // throttled so a long outage cannot spam the console.
      retryStrategy(times: number) {
        const delay = Math.min(200 * 2 ** Math.min(times - 1, 8), 30000);
        if (times <= 5 || times % 10 === 0) {
          console.warn(`[warn] Redis: reconnecting in ${delay}ms (attempt ${times})`);
        }
        return delay;
      },
    })
  : null;

if (redisConnection) {
  redisConnection.on('connect', () => {
    console.log('[ok] Redis connected successfully.');
  });

  let redisErrorCount = 0;
  redisConnection.on('error', (err) => {
    redisErrorCount += 1;
    // Throttle during outages: every retry emits an error event, which would
    // otherwise flood the log with identical DNS/connection failures.
    if (redisErrorCount <= 3 || redisErrorCount % 25 === 0) {
      console.error(`[error] Redis connection error (#{redisErrorCount}):`, err.message);
    }
  });
} else {
  console.log('[info] REDIS_URL not set. BullMQ queue disabled; scan endpoints will run synchronously/fallback mode.');
}

export default redisConnection;
