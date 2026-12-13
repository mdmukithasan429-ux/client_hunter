import { createApp } from './app';
import { env } from './config/env';
import { connectDB, disconnectDB, isDbConnected, startDbReconnectLoop, stopDbReconnectLoop } from './config/db';
import { redisConnection, redisEnabled } from './config/redis'; // initialise Redis (optional)
import { leadWorker } from './queues/leadQueue'; // boot the BullMQ Worker when Redis is configured

process.on('unhandledRejection', (reason, promise) => {
  console.warn('[warn] Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.warn('[warn] Uncaught Exception:', error);
});

async function bootstrap() {
  const app = createApp();

  // Attempt DB connection gracefully - never blocks HTTP server startup
  try {
    await connectDB();
  } catch (err) {
    console.warn('[warn] Non-fatal DB connection error during startup:', err);
  }
  if (!isDbConnected) {
    startDbReconnectLoop();
  }

  const server = app.listen(env.PORT, () => {
    console.log('====================================================');
    console.log(`ClientHunter AI Backend Server Running!`);
    console.log(`Environment: ${env.NODE_ENV}`);
    console.log(`API Base:    http://0.0.0.0:${env.PORT}${env.API_PREFIX}`);
    console.log(`Healthcheck: http://0.0.0.0:${env.PORT}${env.API_PREFIX}/health`);
    console.log(`CORS Allowed: ${env.CORS_ORIGINS.length} configured origin(s) + localhost/*.vercel.app (credentials: true)`);
    console.log('====================================================');
  });

  // Graceful shutdown handling
  const shutdown = async (signal: string) => {
    console.log(`\nReceived ${signal}. Starting graceful shutdown...`);
    server.close(async () => {
      console.log('HTTP server closed.');
      try {
        if (leadWorker) {
          try { await leadWorker.close(); } catch (err: any) { console.warn('[warn] Lead worker close failed:', err?.message); }
        }
        if (redisEnabled && redisConnection) {
          try { await redisConnection.quit(); } catch (err: any) { console.warn('[warn] Redis quit failed:', err?.message); }
        }
      } finally {
        // Always release the DB connection, even if a cleanup step fails.
        stopDbReconnectLoop();
        await disconnectDB();
      }
      console.log('Process terminated gracefully.');
      process.exit(0);
    });

    // Force exit after 10 seconds if lingering connections exist
    setTimeout(() => {
      console.warn('[warn] Could not close connections in time, forcefully shutting down');
      process.exit(0);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('[error] Startup encountered an error, attempting emergency server start:', err);
  try {
    const emergencyApp = createApp();
    emergencyApp.listen(env.PORT || 5001, () => {
      console.log(`Emergency fallback server listening on port ${env.PORT || 5001}`);
    });
  } catch (fatalErr) {
    console.error('[fatal] Fatal error starting emergency server:', fatalErr);
    process.exit(1);
  }
});
