import express, { Application, Request, Response } from 'express';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'path';
import config from './app/config/index.js';
import router from './app/routes/index.js';
import globalErrorHandler from './app/middlewares/globalErrorHandler.js';
import notFound from './app/middlewares/notFound.js';
import { apiLimiter } from './app/middlewares/rateLimiter.js';
import { sanitize } from './app/middlewares/sanitize.js';

const app: Application = express();

app.set('trust proxy', 1);

const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3001',
  config.client_url,
  ...config.allowed_origins.split(',').map((o) => o.trim()),
]
  .filter(Boolean)
  .map((o) => o.replace(/\/+$/, ''));

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const clean = origin.replace(/\/+$/, '');
      if (
        allowedOrigins.includes(clean) ||
        clean.includes('localhost') ||
        clean.includes('127.0.0.1') ||
        config.NODE_ENV === 'development'
      ) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  }),
);

app.use(compression());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
// Express 5 safety: ensure req.body is always an object even when Content-Type or body is omitted
app.use((req, _res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});
app.use(cookieParser());
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  }),
);
app.use(apiLimiter);
app.use(sanitize);

// Serve uploaded media files
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// API Routes (both /api and /api/v1)
app.use('/api/v1', router);
app.use('/api', router);

app.get('/', (_req: Request, res: Response) => {
  res.json({
    success: true,
    name: 'Ghorer Bazar API Server',
    version: '1.0.0',
    status: 'healthy',
  });
});

app.get('/health', (_req: Request, res: Response) => {
  res.json({ success: true, uptime: process.uptime(), timestamp: new Date().toISOString() });
});

app.use(globalErrorHandler);
app.use(notFound);

export default app;
