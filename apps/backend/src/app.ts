import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { env } from './config/env';
import { ensureDbConnected } from './config/db';
import { requestLogger } from './middleware/requestLogger';
import { notFoundHandler } from './middleware/notFoundHandler';
import { errorHandler } from './middleware/errorHandler';
import { apiRouter } from './routes';

function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true; // Non-browser clients (mobile app, curl, server-to-server)
  if (env.CORS_ORIGINS.includes(origin)) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  if (origin.endsWith('.vercel.app')) return true;
  return false;
}

const corsOptions: cors.CorsOptions = {
  origin(origin, callback) {
    callback(null, isOriginAllowed(origin));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'Accept',
    'x-search-api-key',
    'X-Requested-With',
    'Origin',
    'Range',
  ],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
};

export function createApp(): Application {
  const app = express();
  app.set('trust proxy', 1); // Correct req.ip behind Render/Vercel proxies

  // CORS first - before all middleware and routes
  app.options('*', cors(corsOptions)); // Handle preflight for every route
  app.use(cors(corsOptions));          // Apply CORS headers to all responses

  // Security headers (configured to not block cross-origin browser fetch)
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: false,
  }));

  // Cookies (auth token)
  app.use(cookieParser());

  // Gzip responses (lead payloads compress ~10x)
  app.use(compression());

  // Body parsers
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // HTTP Request Logging
  app.use(requestLogger);

  // Root Welcome Endpoint
  app.get('/', (_req: Request, res: Response) => {
    res.json({
      name: 'ClientHunter AI API',
      version: '1.0.0',
      status: 'online',
      documentation: `${env.API_PREFIX}/health`,
    });
  });

  // Ensure PostgreSQL is connected (lazy serverless cold-start safe)
  app.use(env.API_PREFIX, async (_req: Request, _res: Response, next) => {
    await ensureDbConnected();
    next();
  });

  // API Routes (e.g. /api/v1/...)
  app.use(env.API_PREFIX, apiRouter);

  // 404 Handler
  app.use(notFoundHandler);

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
}
