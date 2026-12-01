import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { adminRouter } from './routes/admin.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { profileRouter } from './routes/profile.js';
import { progressRouter } from './routes/progress.js';
import { roadmapRouter } from './routes/roadmap.js';
import { AppError } from './utils/errors.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  if (env.NODE_ENV !== 'test') {
    app.use(pinoHttp({ logger }));
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalizedOrigin = origin.replace(/\/+$/, '');
        const allowed = env.allowedOrigins.some((pattern) => {
          if (pattern === normalizedOrigin) return true;
          if (pattern.startsWith('https://*.')) {
            const suffix = pattern.slice('https://*'.length);
            return normalizedOrigin.startsWith('https://') && normalizedOrigin.endsWith(suffix);
          }
          return false;
        });
        if (allowed) {
          callback(null, true);
          return;
        }
        callback(new AppError(403, 'CORS_BLOCKED', 'Origin not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-CSRF-Token'],
    })
  );

  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '320kb' }));
  app.use(mongoSanitize());

  app.get('/', (_req, res) => {
    res.json({ ok: true, service: 'prep-scrapbook-api', health: '/api/health' });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'prep-scrapbook-api' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/roadmap', roadmapRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/progress', progressRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
