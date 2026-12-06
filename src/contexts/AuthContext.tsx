import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  auth,
  FIREBASE_AUTH_DOMAIN,
  formatFirebaseAuthError,
  githubProvider,
  googleProvider,
  isInIframe,
  isMobileBrowser,
  type AuthProviderName,
} from '../lib/firebase';
import {
  checkIsAdminUser,
  ensureUserProfile,
  importGuestPromptsToCloud,
} from '../lib/firestoreService';
import { clearGuestPrompts, getGuestPrompts } from '../lib/guestStorage';
import type { AdminRole, GuestLocalPrompt, UserProfile } from '../types/promptcraft';

export type GoogleSignInMode = 'auto' | 'popup' | 'redirect';
export type AuthSignInMode = GoogleSignInMode;

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isGuest: boolean;
  isAdmin: boolean;
  adminRole: AdminRole | null;
  authReady: boolean;
  authBusy: boolean;
  activeAuthProvider: AuthProviderName | null;
  redirectLoading: boolean;
  authError: string | null;
  authErrorCode: string | null;
  fallbackAuthMethod: 'popup' | 'redirect' | null;
  fallbackAuthProvider: AuthProviderName;
  pendingGuestImport: GuestLocalPrompt[];
  loginModalContext: string | null;
  openLoginPrompt: (reason?: string) => void;
  closeLoginPrompt: () => void;
  clearAuthError: () => void;
  signInWithGoogle: (preferredMode?: AuthSignInMode) => Promise<boolean>;
  signInWithGitHub: (preferredMode?: AuthSignInMode) => Promise<boolean>;
  continueAsGuest: () => void;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  dismissGuestImport: () => void;
  runGuestImport: (
    onProgress?: (completed: number, total: number) => void
  ) => Promise<{ imported: number; skippedDuplicates: number; invalid: number }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const GUEST_SESSION_FLAG = 'promptcraft_guest_active';
const REDIRECT_PENDING_KEY = 'promptcraft_oauth_redirect_pending';
const LEGACY_REDIRECT_PENDING_KEY = 'promptcraft_google_redirect_pending';
const REDIRECT_PENDING_TTL_MS = 3 * 60 * 1000; // 3 minutes

interface PendingRedirectRecord {
  startedAt: number;
  fromModal?: boolean;
  provider?: AuthProviderName;
}

function markRedirectPending(fromModal: boolean, provider: AuthProviderName): void {
  try {
    const payload: PendingRedirectRecord = { startedAt: Date.now(), fromModal, provider };
    sessionStorage.setItem(REDIRECT_PENDING_KEY, JSON.stringify(payload));
  } catch {
    // sessionStorage unavailable in restricted contexts
  }
}

function readRawPendingRecord(): PendingRedirectRecord | null {
  try {
    const raw =
      sessionStorage.getItem(REDIRECT_PENDING_KEY) ||
      sessionStorage.getItem(LEGACY_REDIRECT_PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingRedirectRecord>;
    if (typeof parsed.startedAt !== 'number') return null;
    if (Date.now() - parsed.startedAt >= REDIRECT_PENDING_TTL_MS) return null;
    return {
      startedAt: parsed.startedAt,
      fromModal: Boolean(parsed.fromModal),
      provider: parsed.provider === 'github' ? 'github' : 'google',
    };
  } catch {
    return null;
  }
}

function consumeFreshRedirectPending(): PendingRedirectRecord | null {
  const record = readRawPendingRecord();
  clearRedirectPending();
  return record;
}

function peekFreshRedirectPending(): PendingRedirectRecord | null {
  return readRawPendingRecord();
}

function clearRedirectPending(): void {
  try {
    sessionStorage.removeItem(REDIRECT_PENDING_KEY);
    sessionStorage.removeItem(LEGACY_REDIRECT_PENDING_KEY);
  } catch {
    // Ignore
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initialPending = peekFreshRedirectPending();

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => {
    try {
      return localStorage.getItem(GUEST_SESSION_FLAG) === 'true';
    } catch {
      return false;
    }
  });
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [redirectLoading, setRedirectLoading] = useState<boolean>(() => Boolean(initialPending));
  const [authBusy, setAuthBusy] = useState<boolean>(() => Boolean(initialPending));
  const [activeAuthProvider, setActiveAuthProvider] = useState<AuthProviderName | null>(
    () => initialPending?.provider || null
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [fallbackAuthMethod, setFallbackAuthMethod] = useState<'popup' | 'redirect' | null>(null);
  const [fallbackAuthProvider, setFallbackAuthProvider] = useState<AuthProviderName>('google');
  const [pendingGuestImport, setPendingGuestImport] = useState<GuestLocalPrompt[]>([]);
  const [loginModalContext, setLoginModalContext] = useState<string | null>(null);

  // Synchronous guards to prevent duplicate requests, duplicate redirect checks, or hydration races
  const signInInFlightRef = useRef(false);
  const redirectCheckedRef = useRef(false);
  const redirectResolvedRef = useRef(false);
  const authStateResolvedRef = useRef(false);
  const hydratedUidRef = useRef<string | null>(null);

  const markReadyIfBothSettled = useCallback(() => {
    if (redirectResolvedRef.current && authStateResolvedRef.current) {
      setAuthReady(true);
    }
  }, []);

  const hydrateUser = useCallback(async (firebaseUser: User, force = false) => {
    if (!force && hydratedUidRef.current === firebaseUser.uid) {
      return;
    }
    hydratedUidRef.current = firebaseUser.uid;

    try {
      const [userProfile, adminCheck] = await Promise.all([
        ensureUserProfile(firebaseUser),
        checkIsAdminUser(firebaseUser),
      ]);
      setProfile(userProfile);
      setIsAdmin(adminCheck.isAdmin);
      setAdminRole(adminCheck.roleRecord);

      // Verify Firebase ID token with our server endpoint (best effort; skipped on static hosts)
      try {
        const idToken = await firebaseUser.getIdToken();
        await fetch('/api/auth/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
        });
      } catch {
        // Server verification fallback does not block client auth state
      }

      // Check if local guest prompts exist to offer safe migration
      const localGuestPrompts = getGuestPrompts();
      if (localGuestPrompts.length > 0) {
        setPendingGuestImport(localGuestPrompts);
      }
    } catch (err) {
      hydratedUidRef.current = null;
      if (import.meta.env.DEV) {
        console.error('[PromptCraft Auth] Failed to create/load Firestore user profile:', err);
      } else {
        console.warn('[PromptCraft Auth] User profile sync failed.');
      }
    }
  }, []);

  // 1. Handle Firebase redirect sign-in result ONCE on startup (never triggers redirect loops)
  useEffect(() => {
    if (redirectCheckedRef.current) return;
    redirectCheckedRef.current = true;

    const pendingRedirect = consumeFreshRedirectPending();
    const hadPendingRedirect = Boolean(pendingRedirect);
    const pendingProvider: AuthProviderName = pendingRedirect?.provider || 'google';
    const providerLabel = pendingProvider === 'github' ? 'GitHub' : 'Google';
    const shouldReopenModalOnError =
      Boolean(pendingRedirect?.fromModal) &&
      typeof window !== 'undefined' &&
      window.location.pathname !== '/login';

    if (hadPendingRedirect) {
      setRedirectLoading(true);
      setAuthBusy(true);
      setActiveAuthProvider(pendingProvider);
    }

    let cancelled = false;

    const resolveRedirect = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (cancelled) return;

        if (result?.user) {
          setAuthError(null);
          setAuthErrorCode(null);
          setFallbackAuthMethod(null);
          setLoginModalContext(null);
          setIsGuest(false);
          try {
            localStorage.removeItem(GUEST_SESSION_FLAG);
          } catch {
            // Ignore
          }
          setUser(result.user);
          await hydrateUser(result.user);
        } else if (hadPendingRedirect) {
          // Wait for Firebase Auth persistence hydration before concluding redirect failed
          if (typeof auth.authStateReady === 'function') {
            await auth.authStateReady();
          }
          if (!cancelled && !auth.currentUser) {
            const host = typeof window !== 'undefined' ? window.location.host : '';
            const isCrossOriginAuthDomain =
              Boolean(host) &&
              FIREBASE_AUTH_DOMAIN.toLowerCase() !== host.toLowerCase();

            if (import.meta.env.DEV) {
              console.warn('[Firebase Auth] Redirect returned without user session.', {
                provider: pendingProvider,
                host,
                authDomain: FIREBASE_AUTH_DOMAIN,
                isCrossOriginAuthDomain,
                isMobile: isMobileBrowser(),
              });
            }

            setAuthErrorCode('auth/redirect-session-missing');
            setAuthError(
              isCrossOriginAuthDomain
                ? `${providerLabel} redirected back, but this browser did not retain the sign-in session across domains (${host} vs ${FIREBASE_AUTH_DOMAIN}) — usually caused by mobile third-party cookie/storage blocking (auth/redirect-session-missing). Use "Try Popup Sign-In" below, or enable the same-origin /__/auth proxy domain.`
                : `${providerLabel} Sign-In did not return an active session (auth/redirect-session-missing). If you cancelled the sign-in or your browser blocked storage, please try again or use Popup Sign-In below.`
            );
            setFallbackAuthMethod('popup');
            setFallbackAuthProvider(pendingProvider);
            if (shouldReopenModalOnError) {
              setLoginModalContext(`Complete ${providerLabel} Sign-In to access your free cloud workspace.`);
            }
          }
        }
      } catch (err) {
        if (cancelled) return;
        const formatted = formatFirebaseAuthError(err, {
          method: 'redirect-result',
          provider: pendingProvider,
        });
        setAuthError(formatted.userMessage);
        setAuthErrorCode(formatted.code);
        setFallbackAuthMethod(formatted.suggestFallbackMethod);
        setFallbackAuthProvider(pendingProvider);
        if (shouldReopenModalOnError) {
          setLoginModalContext(`Complete ${providerLabel} Sign-In to access your free cloud workspace.`);
        }
      } finally {
        if (!cancelled) {
          redirectResolvedRef.current = true;
          setRedirectLoading(false);
          if (!signInInFlightRef.current) {
            setAuthBusy(false);
            setActiveAuthProvider(null);
          }
          markReadyIfBothSettled();
        }
      }
    };

    void resolveRedirect();

    return () => {
      cancelled = true;
    };
  }, [hydrateUser, markReadyIfBothSettled]);

  // 2. Subscribe to Firebase auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        clearRedirectPending();
        setIsGuest(false);
        setAuthError(null);
        setAuthErrorCode(null);
        setFallbackAuthMethod(null);
        setLoginModalContext(null);
        try {
          localStorage.removeItem(GUEST_SESSION_FLAG);
        } catch {
          // Ignore
        }
        await hydrateUser(firebaseUser);
      } else {
        hydratedUidRef.current = null;
        setProfile(null);
        setIsAdmin(false);
        setAdminRole(null);
        setPendingGuestImport([]);
      }
      authStateResolvedRef.current = true;
      markReadyIfBothSettled();
    });

    return () => unsubscribe();
  }, [hydrateUser, markReadyIfBothSettled]);

  const startRedirectSignIn = useCallback(
    async (providerName: AuthProviderName): Promise<boolean> => {
      const providerInstance = providerName === 'github' ? githubProvider : googleProvider;
      markRedirectPending(Boolean(loginModalContext), providerName);
      try {
        await signInWithRedirect(auth, providerInstance);
        // Browser is navigating away to OAuth provider; keep authBusy true until unload
        return true;
      } catch (err) {
        clearRedirectPending();
        const formatted = formatFirebaseAuthError(err, {
          method: 'redirect',
          provider: providerName,
        });
        setAuthError(formatted.userMessage);
        setAuthErrorCode(formatted.code);
        setFallbackAuthMethod(formatted.suggestFallbackMethod);
        setFallbackAuthProvider(providerName);
        return false;
      }
    },
    [loginModalContext]
  );

  const signInWithProvider = useCallback(
    async (
      providerName: AuthProviderName,
      preferredMode: AuthSignInMode
    ): Promise<boolean> => {
      // Prevent duplicate concurrent sign-in requests across Google & GitHub (e.g. double-taps)
      if (signInInFlightRef.current || redirectLoading) {
        return false;
      }

      signInInFlightRef.current = true;
      setAuthBusy(true);
      setActiveAuthProvider(providerName);
      setAuthError(null);
      setAuthErrorCode(null);
      setFallbackAuthMethod(null);
      setFallbackAuthProvider(providerName);

      const inIframe = isInIframe();
      const onMobile = isMobileBrowser();
      const providerInstance = providerName === 'github' ? githubProvider : googleProvider;

      // Decide strategy:
      // - Inside an iframe: always use popup because OAuth providers block iframe redirects
      // - Explicit 'popup': use signInWithPopup directly (default for GitHub)
      // - Explicit 'redirect' (outside iframe): use signInWithRedirect directly
      // - 'auto' on standalone mobile browser: prefer redirect for Google mobile compatibility
      // - 'auto' on standalone desktop browser: use popup, auto-fallback to redirect if popup is blocked
      const useRedirectFirst =
        !inIframe &&
        (preferredMode === 'redirect' || (preferredMode === 'auto' && onMobile));

      let navigatingAway = false;

      try {
        if (useRedirectFirst) {
          navigatingAway = await startRedirectSignIn(providerName);
          return navigatingAway;
        }

        const result = await signInWithPopup(auth, providerInstance);
        if (result.user) {
          setLoginModalContext(null);
          return true;
        }
        return false;
      } catch (err) {
        const errCode =
          typeof (err as { code?: unknown } | null)?.code === 'string'
            ? (err as { code: string }).code
            : null;

        // Automatic fallback to redirect when popup is blocked or unsupported on standalone browsers in 'auto' mode
        if (
          preferredMode === 'auto' &&
          !inIframe &&
          (errCode === 'auth/popup-blocked' ||
            errCode === 'auth/operation-not-supported-in-this-environment')
        ) {
          if (import.meta.env.DEV) {
            console.info(
              `[Firebase Auth] ${providerName} popup unavailable (${errCode}); falling back to signInWithRedirect.`
            );
          }
          navigatingAway = await startRedirectSignIn(providerName);
          return navigatingAway;
        }

        const formatted = formatFirebaseAuthError(err, {
          method: 'popup',
          provider: providerName,
        });
        setAuthError(formatted.userMessage);
        setAuthErrorCode(formatted.code);
        setFallbackAuthMethod(formatted.suggestFallbackMethod);
        setFallbackAuthProvider(providerName);
        return false;
      } finally {
        if (!navigatingAway) {
          signInInFlightRef.current = false;
          setAuthBusy(false);
          setActiveAuthProvider(null);
        }
      }
    },
    [redirectLoading, startRedirectSignIn]
  );

  const signInWithGoogle = useCallback(
    async (preferredMode: AuthSignInMode = 'auto'): Promise<boolean> => {
      return signInWithProvider('google', preferredMode);
    },
    [signInWithProvider]
  );

  const signInWithGitHub = useCallback(
    async (preferredMode: AuthSignInMode = 'popup'): Promise<boolean> => {
      return signInWithProvider('github', preferredMode);
    },
    [signInWithProvider]
  );

  const continueAsGuest = useCallback(() => {
    setIsGuest(true);
    setLoginModalContext(null);
    setAuthError(null);
    setAuthErrorCode(null);
    setFallbackAuthMethod(null);
    try {
      localStorage.setItem(GUEST_SESSION_FLAG, 'true');
    } catch {
      // Ignore
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthBusy(true);
    try {
      clearRedirectPending();
      await signOut(auth);
      hydratedUidRef.current = null;
      setProfile(null);
      setIsAdmin(false);
      setAdminRole(null);
      setIsGuest(false);
      setPendingGuestImport([]);
      setAuthError(null);
      setAuthErrorCode(null);
      setFallbackAuthMethod(null);
      try {
        localStorage.removeItem(GUEST_SESSION_FLAG);
      } catch {
        // Ignore
      }
    } finally {
      setAuthBusy(false);
      setActiveAuthProvider(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await hydrateUser(auth.currentUser, true);
    }
  }, [hydrateUser]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthErrorCode(null);
    setFallbackAuthMethod(null);
  }, []);

  const openLoginPrompt = useCallback((reason?: string) => {
    setAuthError(null);
    setAuthErrorCode(null);
    setFallbackAuthMethod(null);
    setLoginModalContext(
      reason ||
        'Sign in with Google or GitHub to save prompts to your cloud workspace, organize folders, and sync across devices.'
    );
  }, []);

  const closeLoginPrompt = useCallback(() => {
    setLoginModalContext(null);
    setAuthError(null);
    setAuthErrorCode(null);
    setFallbackAuthMethod(null);
  }, []);

  const dismissGuestImport = useCallback(() => {
    setPendingGuestImport([]);
  }, []);

  const runGuestImport = useCallback(
    async (onProgress?: (completed: number, total: number) => void) => {
      if (!user) throw new Error('Must be signed in to import prompts.');
      const promptsToImport = getGuestPrompts();
      const summary = await importGuestPromptsToCloud(user.uid, promptsToImport, onProgress);
      // Only delete guest data AFTER confirmed successful import
      clearGuestPrompts();
      setPendingGuestImport([]);
      return summary;
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isGuest,
        isAdmin,
        adminRole,
        authReady,
        authBusy,
        activeAuthProvider,
        redirectLoading,
        authError,
        authErrorCode,
        fallbackAuthMethod,
        fallbackAuthProvider,
        pendingGuestImport,
        loginModalContext,
        openLoginPrompt,
        closeLoginPrompt,
        clearAuthError,
        signInWithGoogle,
        signInWithGitHub,
        continueAsGuest,
        logout,
        refreshProfile,
        dismissGuestImport,
        runGuestImport,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
