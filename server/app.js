import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { apiLimiter } from './middlewares/rateLimit.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1); // Render/Vercel sit behind a proxy (needed for rate limiting by IP)
  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        // allow same-origin/curl (no Origin header) and configured frontends
        if (!origin || env.clientOrigins.includes(origin)) return cb(null, true);
        cb(Object.assign(new Error(`Origin ${origin} not allowed by CORS`), { statusCode: 403 }));
      },
    })
  );
  app.use(express.json({ limit: '100kb' }));
  if (env.nodeEnv !== 'test') app.use(morgan(env.isProduction ? 'combined' : 'dev'));

  app.get('/', (_req, res) => res.json({ name: 'Text-to-Learn API', docs: '/api/health' }));
  app.use('/api', apiLimiter, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
