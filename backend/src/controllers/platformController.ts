import type { Request, Response } from 'express';
import { env } from '../config/env.ts';
import type { AuthenticatedRequest } from '../types/index.ts';

export function healthCheckHandler(_req: Request, res: Response): void {
  res.json({
    status: 'ok',
    service: 'scale-map-backend',
    timestamp: new Date().toISOString(),
    integrations: {
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY || env.geminiApiKey),
      firebaseConfigured: Boolean(process.env.FIREBASE_PROJECT_ID || env.firebaseProjectId),
      placesConfigured: Boolean(
        process.env.GOOGLE_MAPS_SERVER_API_KEY ||
          process.env.VITE_GOOGLE_MAPS_API_KEY ||
          env.googleMapsApiKey
      ),
    },
  });
}

export function verifySessionHandler(req: AuthenticatedRequest, res: Response): void {
  res.json({
    authenticated: true,
    user: req.user,
  });
}

export function adminStatusHandler(req: AuthenticatedRequest, res: Response): void {
  res.json({
    authorized: true,
    adminEmail: req.user?.email,
    checkedAt: new Date().toISOString(),
  });
}
