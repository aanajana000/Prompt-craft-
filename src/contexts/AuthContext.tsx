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
  googleProvider,
  isInIframe,
  isMobileBrowser,
} from '../lib/firebase';
import {
  checkIsAdminUser,
  ensureUserProfile,
  importGuestPromptsToCloud,
} from '../lib/firestoreService';
import { clearGuestPrompts, getGuestPrompts } from '../lib/guestStorage';
import type { AdminRole, GuestLocalPrompt, UserProfile } from '../types/promptcraft';

export type GoogleSignInMode = 'auto' | 'popup' | 'redirect';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isGuest: boolean;
  isAdmin: boolean;
  adminRole: AdminRole | null;
  authReady: boolean;
  authBusy: boolean;
  redirectLoading: boolean;
  authError: string | null;
  authErrorCode: string | null;
  fallbackAuthMethod: 'popup' | 'redirect' | null;
  pendingGuestImport: GuestLocalPrompt[];
  loginModalContext: string | null;
  openLoginPrompt: (reason?: string) => void;
  closeLoginPrompt: () => void;
  clearAuthError: () => void;
  signInWithGoogle: (preferredMode?: GoogleSignInMode) => Promise<boolean>;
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
const REDIRECT_PENDING_KEY = 'promptcraft_google_redirect_pending';
const REDIRECT_PENDING_TTL_MS = 3 * 60 * 1000; // 3 minutes

interface PendingRedirectRecord {
  startedAt: number;
  fromModal?: boolean;
}

function markRedirectPending(fromModal: boolean): void {
  try {
    const payload: PendingRedirectRecord = { startedAt: Date.now(), fromModal };
    sessionStorage.setItem(REDIRECT_PENDING_KEY, JSON.stringify(payload));
  } catch {
    // sessionStorage unavailable in restricted contexts
  }
}

function consumeFreshRedirectPending(): PendingRedirectRecord | null {
  try {
    const raw = sessionStorage.getItem(REDIRECT_PENDING_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(REDIRECT_PENDING_KEY);
    const parsed = JSON.parse(raw) as Partial<PendingRedirectRecord>;
    if (typeof parsed.startedAt !== 'number') return null;
    if (Date.now() - parsed.startedAt >= REDIRECT_PENDING_TTL_MS) return null;
    return { startedAt: parsed.startedAt, fromModal: Boolean(parsed.fromModal) };
  } catch {
    try {
      sessionStorage.removeItem(REDIRECT_PENDING_KEY);
    } catch {
      // Ignore
    }
    return null;
  }
}

function peekFreshRedirectPending(): boolean {
  try {
    const raw = sessionStorage.getItem(REDIRECT_PENDING_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<PendingRedirectRecord>;
    if (typeof parsed.startedAt !== 'number') return false;
    return Date.now() - parsed.startedAt < REDIRECT_PENDING_TTL_MS;
  } catch {
    return false;
  }
}

function clearRedirectPending(): void {
  try {
    sessionStorage.removeItem(REDIRECT_PENDING_KEY);
  } catch {
    // Ignore
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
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
  const [redirectLoading, setRedirectLoading] = useState<boolean>(() => peekFreshRedirectPending());
  const [authBusy, setAuthBusy] = useState<boolean>(() => peekFreshRedirectPending());
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [fallbackAuthMethod, setFallbackAuthMethod] = useState<'popup' | 'redirect' | null>(null);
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
    const shouldReopenModalOnError =
      Boolean(pendingRedirect?.fromModal) &&
      typeof window !== 'undefined' &&
      window.location.pathname !== '/login';

    if (hadPendingRedirect) {
      setRedirectLoading(true);
      setAuthBusy(true);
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
                host,
                authDomain: FIREBASE_AUTH_DOMAIN,
                isCrossOriginAuthDomain,
                isMobile: isMobileBrowser(),
              });
            }

            setAuthErrorCode('auth/redirect-session-missing');
            setAuthError(
              isCrossOriginAuthDomain
                ? `Google redirected back, but this browser did not retain the sign-in session across domains (${host} vs ${FIREBASE_AUTH_DOMAIN}) — usually caused by mobile third-party cookie/storage blocking (auth/redirect-session-missing). Use "Try Popup Sign-In" below, or enable the same-origin /__/auth proxy domain.`
                : `Google Sign-In did not return an active session (auth/redirect-session-missing). If you cancelled the sign-in or your browser blocked storage, please try again or use Popup Sign-In below.`
            );
            setFallbackAuthMethod('popup');
            if (shouldReopenModalOnError) {
              setLoginModalContext('Complete Google Sign-In to access your free cloud workspace.');
            }
          }
        }
      } catch (err) {
        if (cancelled) return;
        const formatted = formatFirebaseAuthError(err, { method: 'redirect-result' });
        setAuthError(formatted.userMessage);
        setAuthErrorCode(formatted.code);
        setFallbackAuthMethod(formatted.suggestFallbackMethod);
        if (shouldReopenModalOnError) {
          setLoginModalContext('Complete Google Sign-In to access your free cloud workspace.');
        }
      } finally {
        if (!cancelled) {
          redirectResolvedRef.current = true;
          setRedirectLoading(false);
          if (!signInInFlightRef.current) {
            setAuthBusy(false);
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

  const startRedirectSignIn = useCallback(async (): Promise<boolean> => {
    markRedirectPending(Boolean(loginModalContext));
    try {
      await signInWithRedirect(auth, googleProvider);
      // Browser is navigating away to Google; keep authBusy true until unload
      return true;
    } catch (err) {
      clearRedirectPending();
      const formatted = formatFirebaseAuthError(err, { method: 'redirect' });
      setAuthError(formatted.userMessage);
      setAuthErrorCode(formatted.code);
      setFallbackAuthMethod(formatted.suggestFallbackMethod);
      return false;
    }
  }, [loginModalContext]);

  const signInWithGoogle = useCallback(
    async (preferredMode: GoogleSignInMode = 'auto'): Promise<boolean> => {
      // Prevent duplicate concurrent sign-in requests (e.g. double-taps on mobile)
      if (signInInFlightRef.current || redirectLoading) {
        return false;
      }

      signInInFlightRef.current = true;
      setAuthBusy(true);
      setAuthError(null);
      setAuthErrorCode(null);
      setFallbackAuthMethod(null);

      const inIframe = isInIframe();
      const onMobile = isMobileBrowser();

      // Decide strategy:
      // - Inside an iframe (e.g., embedded preview): must use popup because Google blocks iframe redirects
      // - Explicit 'popup': use popup directly
      // - Explicit 'redirect' (outside iframe): use redirect directly
      // - 'auto' on standalone mobile browser: prefer redirect for mobile browser reliability
      // - 'auto' on standalone desktop browser: use popup, auto-fallback to redirect if popup is blocked
      const useRedirectFirst =
        !inIframe &&
        (preferredMode === 'redirect' || (preferredMode === 'auto' && onMobile));

      let navigatingAway = false;

      try {
        if (useRedirectFirst) {
          navigatingAway = await startRedirectSignIn();
          return navigatingAway;
        }

        const result = await signInWithPopup(auth, googleProvider);
        if (result.user) {
          setLoginModalContext(null);
          return true;
        }
        return false;
      } catch (err) {
        const errCode =
          typeof (err as { code?: unknown } | null)?.code === 'string'
            ? ((err as { code: string }).code)
            : null;

        // Automatic fallback to redirect when popup is blocked or unsupported on standalone browsers
        if (
          preferredMode === 'auto' &&
          !inIframe &&
          (errCode === 'auth/popup-blocked' ||
            errCode === 'auth/operation-not-supported-in-this-environment')
        ) {
          if (import.meta.env.DEV) {
            console.info(
              `[Firebase Auth] Popup unavailable (${errCode}); falling back to signInWithRedirect.`
            );
          }
          navigatingAway = await startRedirectSignIn();
          return navigatingAway;
        }

        const formatted = formatFirebaseAuthError(err, { method: 'popup' });
        setAuthError(formatted.userMessage);
        setAuthErrorCode(formatted.code);
        setFallbackAuthMethod(formatted.suggestFallbackMethod);
        return false;
      } finally {
        if (!navigatingAway) {
          signInInFlightRef.current = false;
          setAuthBusy(false);
        }
      }
    },
    [redirectLoading, startRedirectSignIn]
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
      reason || 'Sign in with Google to save prompts to your cloud workspace, organize folders, and sync across devices.'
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
        redirectLoading,
        authError,
        authErrorCode,
        fallbackAuthMethod,
        pendingGuestImport,
        loginModalContext,
        openLoginPrompt,
        closeLoginPrompt,
        clearAuthError,
        signInWithGoogle,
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
