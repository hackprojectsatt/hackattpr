import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { env } from './env.ts';

let firebaseAdminApp: App | null = null;

export function getFirebaseAdminApp(): App | null {
  if (!env.firebaseProjectId) {
    return null;
  }
  if (!firebaseAdminApp) {
    firebaseAdminApp = getApps().length
      ? getApp()
      : initializeApp({ projectId: env.firebaseProjectId });
  }
  return firebaseAdminApp;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<DecodedIdToken> {
  const app = getFirebaseAdminApp();
  if (!app) {
    throw new Error('Firebase project ID is not configured on the server.');
  }
  const auth = getAuth(app);
  return auth.verifyIdToken(idToken);
}
