import type { NextFunction, Response } from 'express';
import { env } from '../config/env.ts';
import { verifyFirebaseIdToken } from '../config/firebase.ts';
import type { AuthenticatedRequest } from '../types/index.ts';

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authentication required. Missing Bearer token.',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 8192) {
    res.status(401).json({
      error: 'Invalid authentication token format.',
    });
    return;
  }

  try {
    const decoded = await verifyFirebaseIdToken(token);
    const email = typeof decoded.email === 'string' ? decoded.email.toLowerCase() : null;
    const emailVerified = Boolean(decoded.email_verified);
    const isAdmin = Boolean(email && emailVerified && env.adminEmails.includes(email));

    req.user = {
      uid: decoded.uid,
      email,
      emailVerified,
      isAdmin,
    };
    next();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Token verification failed.';
    res.status(401).json({
      error: `Invalid or expired Firebase authentication token. ${message}`,
    });
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!req.user.isAdmin) {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  next();
}
