import fs from 'fs';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

const BOOTSTRAP_ADMIN_EMAIL = (
  process.env.ADMIN_BOOTSTRAP_EMAIL || 'aanajaana00055443@gmail.com'
).toLowerCase();

let cachedAdminApp: App | null = null;

function getFirebaseAdminApp(): App | null {
  if (cachedAdminApp) return cachedAdminApp;
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
      projectId?: string;
    };
    if (!raw.projectId || raw.projectId === 'remixed-project-id') {
      return null;
    }
    cachedAdminApp = getApps().length
      ? getApp()
      : initializeApp({ projectId: raw.projectId });
    return cachedAdminApp;
  } catch {
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  firebaseUser?: DecodedIdToken;
  isServerVerifiedAdmin?: boolean;
}

export function isBootstrappedAdminToken(token: DecodedIdToken): boolean {
  return (
    token.email_verified === true &&
    typeof token.email === 'string' &&
    token.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL
  );
}

export async function verifyFirebaseToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 8192) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  const app = getFirebaseAdminApp();
  if (!app) {
    res.status(503).json({ error: 'Authentication service is not configured.' });
    return;
  }

  try {
    // verifyIdToken(token) validates cryptographic signature & project aud without needing IAM roles
    const decoded = await getAuth(app).verifyIdToken(token);
    const signInProvider =
      typeof decoded.firebase?.sign_in_provider === 'string'
        ? decoded.firebase.sign_in_provider
        : '';
    const isTrustedOAuthProvider =
      signInProvider === 'google.com' || signInProvider === 'github.com';
    const isVerifiedEmail = decoded.email_verified === true;

    // Allow verified-email accounts and Firebase-authenticated Google/GitHub users
    // (GitHub accounts may have private or unverified emails); never trust client claims.
    if (!isVerifiedEmail && !isTrustedOAuthProvider) {
      res.status(403).json({ error: 'Verified email or trusted OAuth provider is required.' });
      return;
    }

    req.firebaseUser = decoded;
    // Admin authorization strictly requires a cryptographically verified email
    req.isServerVerifiedAdmin = isBootstrappedAdminToken(decoded);
    next();
  } catch {
    res.status(401).json({ error: 'Expired or invalid Firebase ID token.' });
  }
}
