import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { env } from './config/env.ts';
import { apiRouter } from './routes/api.ts';

export function configureApiMiddleware(app: Express): void {
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    const origin = req.headers.origin;
    if (origin) {
      const hostOrigin = req.headers.host ? `https://${req.headers.host}` : '';
      const localOrigin = req.headers.host ? `http://${req.headers.host}` : '';
      const allowList = new Set([
        ...env.allowedOrigins,
        env.appUrl,
        hostOrigin,
        localOrigin,
      ].filter(Boolean));

      if (allowList.has(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
      }
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  });

  app.use('/api', apiRouter);
}

export function createStandaloneBackendApp(): Express {
  const app = express();
  configureApiMiddleware(app);
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ error: err.message || 'Internal server error' });
  });
  return app;
}
