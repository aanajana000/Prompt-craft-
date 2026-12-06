import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  GithubAuthProvider,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseAppletConfig from '../../firebase-applet-config.json';

function readEnv(key: string): string | undefined {
  const value = (import.meta.env as Record<string, string | undefined>)[key];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

/**
 * Resolve Firebase Web configuration from firebase-applet-config.json.
 * Optional VITE_FIREBASE_AUTH_DOMAIN allows same-origin reverse-proxy auth on Vercel
 * (e.g. craft-gamma-ochre.vercel.app proxying /__/auth/* to *.firebaseapp.com)
 * so mobile browsers with third-party cookie blocking succeed with signInWithRedirect.
 */
const envAuthDomain = readEnv('VITE_FIREBASE_AUTH_DOMAIN');

const resolvedFirebaseConfig = {
  apiKey: firebaseAppletConfig.apiKey,
  authDomain: envAuthDomain || firebaseAppletConfig.authDomain,
  projectId: firebaseAppletConfig.projectId,
  storageBucket: firebaseAppletConfig.storageBucket,
  messagingSenderId: firebaseAppletConfig.messagingSenderId,
  appId: firebaseAppletConfig.appId,
  ...(firebaseAppletConfig.measurementId ? { measurementId: firebaseAppletConfig.measurementId } : {}),
};

function validateFirebaseConfig(config: typeof resolvedFirebaseConfig): void {
  const missing: string[] = [];
  if (!config.apiKey) missing.push('apiKey');
  if (!config.authDomain) missing.push('authDomain');
  if (!config.projectId) missing.push('projectId');
  if (!config.appId) missing.push('appId');

  if (missing.length > 0) {
    console.error(`[Firebase Config] Missing required configuration fields: ${missing.join(', ')}`);
  }

  if (
    config.messagingSenderId &&
    config.appId &&
    !config.appId.startsWith(`1:${config.messagingSenderId}:`)
  ) {
    console.error(
      '[Firebase Config] Potential project mismatch: appId project number does not match messagingSenderId.'
    );
  }
}

validateFirebaseConfig(resolvedFirebaseConfig);

// Guard against duplicate Firebase app initialization
const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(resolvedFirebaseConfig);

// Optional Firebase App Check when a reCAPTCHA v3 site key is configured
const appCheckSiteKey = readEnv('VITE_FIREBASE_APP_CHECK_SITE_KEY') || firebaseAppletConfig.recaptchaSiteKey;

if (typeof window !== 'undefined' && appCheckSiteKey && appCheckSiteKey.trim().length > 0) {
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(appCheckSiteKey.trim()),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn('[Firebase] App Check initialization skipped:', err);
    }
  }
}

// Initialize Firebase Auth with explicit mobile-compatible persistence fallback chain
// and popup/redirect resolver. Falls back to getAuth(app) if already initialized.
function initFirebaseAuth(firebaseApp: FirebaseApp): Auth {
  if (typeof window === 'undefined') {
    return getAuth(firebaseApp);
  }
  try {
    return initializeAuth(firebaseApp, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(firebaseApp);
  }
}

export const db = getFirestore(app, firebaseAppletConfig.firestoreDatabaseId);
export const auth: Auth = initFirebaseAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const githubProvider = new GithubAuthProvider();
githubProvider.addScope('read:user');
githubProvider.addScope('user:email');
githubProvider.setCustomParameters({ allow_signup: 'true' });

export const FIREBASE_PROJECT_ID = resolvedFirebaseConfig.projectId;
export const FIREBASE_AUTH_DOMAIN = resolvedFirebaseConfig.authDomain;
export const FIRESTORE_DATABASE_ID = firebaseAppletConfig.firestoreDatabaseId;
export const BOOTSTRAP_ADMIN_EMAIL = 'aanajaana00055443@gmail.com';

export function isInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    // Cross-origin frame access throws SecurityError -> we are inside an iframe
    return true;
  }
}

export function isMobileBrowser(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const smallViewport = window.innerWidth > 0 && window.innerWidth <= 820;
  return mobileUa || (coarsePointer && smallViewport);
}

export type AuthProviderName = 'google' | 'github';

export interface FormattedAuthError {
  code: string | null;
  userMessage: string;
  suggestFallbackMethod: 'popup' | 'redirect' | null;
}

export function formatFirebaseAuthError(
  error: unknown,
  context: { method: 'popup' | 'redirect' | 'redirect-result'; provider?: AuthProviderName }
): FormattedAuthError {
  const errObj = error as {
    code?: unknown;
    message?: unknown;
    name?: unknown;
    customData?: Record<string, unknown>;
  } | null;

  const code = typeof errObj?.code === 'string' ? errObj.code : null;
  const rawMessage =
    typeof errObj?.message === 'string'
      ? errObj.message
      : error instanceof Error
        ? error.message
        : String(error);

  const providerLabel = context.provider === 'github' ? 'GitHub' : 'Google';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'unknown';

  // Log exact Firebase error code and non-sensitive diagnostics in dev, and concise code in prod
  if (import.meta.env.DEV) {
    console.error('[Firebase Auth Error]', {
      provider: context.provider || 'google',
      code,
      message: rawMessage,
      method: context.method,
      origin,
      authDomain: FIREBASE_AUTH_DOMAIN,
      projectId: FIREBASE_PROJECT_ID,
      inIframe: isInIframe(),
      isMobile: isMobileBrowser(),
      customData: errObj?.customData
        ? {
            appName: errObj.customData.appName,
            email: errObj.customData.email,
          }
        : undefined,
    });
  } else {
    console.warn(
      `[Firebase Auth] ${providerLabel} ${context.method} failed (${code || 'unknown'}): ${rawMessage}`
    );
  }

  switch (code) {
    case 'auth/unauthorized-domain':
      return {
        code,
        userMessage: `This domain (${origin}) is not authorized in Firebase Authentication (${code}). Add "${typeof window !== 'undefined' ? window.location.hostname : origin}" under Firebase Console → Authentication → Settings → Authorized domains.`,
        suggestFallbackMethod: null,
      };
    case 'auth/popup-blocked':
      return {
        code,
        userMessage: `Your browser blocked the ${providerLabel} Sign-In popup (${code}). Allow popups or use Redirect Sign-In below.`,
        suggestFallbackMethod: isInIframe() ? null : 'redirect',
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        userMessage: `${providerLabel} Sign-In was cancelled because the sign-in window was closed before completing (${code}).`,
        suggestFallbackMethod: isInIframe() ? null : 'redirect',
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        userMessage: `A previous sign-in attempt was still open (${code}). Please try clicking Continue with ${providerLabel} once.`,
        suggestFallbackMethod: null,
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        userMessage: `${providerLabel} Sign-In is not enabled in Firebase Console (${code}). Enable the ${providerLabel} provider under Authentication → Sign-in method.`,
        suggestFallbackMethod: null,
      };
    case 'auth/operation-not-supported-in-this-environment':
      return {
        code,
        userMessage: `This browser environment does not support ${context.method === 'popup' ? 'popup' : 'redirect'} sign-in (${code}).`,
        suggestFallbackMethod: context.method === 'popup' && !isInIframe() ? 'redirect' : 'popup',
      };
    case 'auth/network-request-failed':
      return {
        code,
        userMessage: `Network error while contacting ${providerLabel} Sign-In (${code}). Check your connection or disable strict content blockers and try again.`,
        suggestFallbackMethod: null,
      };
    case 'auth/web-storage-unsupported':
      return {
        code,
        userMessage: `Browser storage or cookies are blocked (${code}). Enable cookies/site storage or disable private-mode tracking protection to sign in.`,
        suggestFallbackMethod: context.method === 'redirect' ? 'popup' : null,
      };
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
    case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
      return {
        code,
        userMessage: `Firebase configuration error (${code}). Verify that your Firebase web apiKey, authDomain, and projectId belong to the same project and that API key HTTP referrer restrictions allow ${origin}.`,
        suggestFallbackMethod: null,
      };
    case 'auth/internal-error':
      return {
        code,
        userMessage: `${providerLabel} authentication handler error (${code}). Verify that authDomain (${FIREBASE_AUTH_DOMAIN}) and OAuth Authorized Redirect URIs / callback URLs are properly configured.`,
        suggestFallbackMethod: context.method === 'popup' && !isInIframe() ? 'redirect' : 'popup',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        userMessage: `An account already exists with this email using a different sign-in provider (${code}). Please sign in with the provider you originally used (e.g., Google or GitHub).`,
        suggestFallbackMethod: null,
      };
    case 'auth/user-disabled':
      return {
        code,
        userMessage: `This account has been disabled (${code}). Please contact support for assistance.`,
        suggestFallbackMethod: null,
      };
    case 'auth/too-many-requests':
      return {
        code,
        userMessage: `Too many sign-in attempts (${code}). Please wait a moment and try again.`,
        suggestFallbackMethod: null,
      };
    default: {
      const codeLabel = code ? ` (${code})` : '';
      const cleanMessage = rawMessage
        .replace(/^Firebase:\s*/i, '')
        .replace(/\s*\(auth\/[^)]+\)\.?$/, '')
        .trim();
      return {
        code,
        userMessage: cleanMessage
          ? `${providerLabel} Sign-In failed${codeLabel}: ${cleanMessage}`
          : `${providerLabel} Sign-In failed${codeLabel}. Please try again.`,
        suggestFallbackMethod:
          context.method === 'popup' && !isInIframe()
            ? 'redirect'
            : context.method !== 'popup'
              ? 'popup'
              : null,
      };
    }
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}
