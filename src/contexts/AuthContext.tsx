import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  checkIsAdminUser,
  ensureUserProfile,
  importGuestPromptsToCloud,
} from '../lib/firestoreService';
import { clearGuestPrompts, getGuestPrompts } from '../lib/guestStorage';
import type { AdminRole, GuestLocalPrompt, UserProfile } from '../types/promptcraft';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isGuest: boolean;
  isAdmin: boolean;
  adminRole: AdminRole | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  pendingGuestImport: GuestLocalPrompt[];
  loginModalContext: string | null;
  openLoginPrompt: (reason?: string) => void;
  closeLoginPrompt: () => void;
  signInWithGoogle: () => Promise<boolean>;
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
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingGuestImport, setPendingGuestImport] = useState<GuestLocalPrompt[]>([]);
  const [loginModalContext, setLoginModalContext] = useState<string | null>(null);

  const hydrateUser = useCallback(async (firebaseUser: User) => {
    try {
      const [userProfile, adminCheck] = await Promise.all([
        ensureUserProfile(firebaseUser),
        checkIsAdminUser(firebaseUser),
      ]);
      setProfile(userProfile);
      setIsAdmin(adminCheck.isAdmin);
      setAdminRole(adminCheck.roleRecord);

      // Verify Firebase ID token with our server endpoint (best effort)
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
      console.error('Failed to hydrate user profile:', err);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        setIsGuest(false);
        try {
          localStorage.removeItem(GUEST_SESSION_FLAG);
        } catch {
          // Ignore
        }
        await hydrateUser(firebaseUser);
      } else {
        setProfile(null);
        setIsAdmin(false);
        setAdminRole(null);
        setPendingGuestImport([]);
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [hydrateUser]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        setLoginModalContext(null);
        return true;
      }
      return false;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed before completing authentication.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Please allow popups for this site to sign in with Google.');
      } else {
        setAuthError('Could not complete Google Sign-In. Please try again.');
      }
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const continueAsGuest = useCallback(() => {
    setIsGuest(true);
    setLoginModalContext(null);
    try {
      localStorage.setItem(GUEST_SESSION_FLAG, 'true');
    } catch {
      // Ignore
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setProfile(null);
      setIsAdmin(false);
      setAdminRole(null);
      setIsGuest(false);
      setPendingGuestImport([]);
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
      await hydrateUser(auth.currentUser);
    }
  }, [hydrateUser]);

  const openLoginPrompt = useCallback((reason?: string) => {
    setAuthError(null);
    setLoginModalContext(
      reason || 'Sign in with Google to save prompts to your cloud workspace, organize folders, and sync across devices.'
    );
  }, []);

  const closeLoginPrompt = useCallback(() => {
    setLoginModalContext(null);
    setAuthError(null);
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
        authError,
        pendingGuestImport,
        loginModalContext,
        openLoginPrompt,
        closeLoginPrompt,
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
