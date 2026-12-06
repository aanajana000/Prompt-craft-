import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Cloud, HardDrive, Loader2, ShieldCheck } from 'lucide-react';
import { AssistantOrb } from '../components/AssistantOrb';
import { GitHubIcon, GoogleIcon } from '../components/AuthModals';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const {
    user,
    authReady,
    signInWithGoogle,
    signInWithGitHub,
    continueAsGuest,
    authBusy,
    activeAuthProvider,
    redirectLoading,
    authError,
    fallbackAuthMethod,
    fallbackAuthProvider,
  } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (authReady && user) {
      navigate('/dashboard', { replace: true });
    }
  }, [authReady, user, navigate]);

  const handleGoogle = async (mode: 'auto' | 'popup' | 'redirect' = 'auto') => {
    await signInWithGoogle(mode);
  };

  const handleGitHub = async (mode: 'auto' | 'popup' | 'redirect' = 'popup') => {
    await signInWithGitHub(mode);
  };

  const handleFallback = () => {
    if (!fallbackAuthMethod) return;
    if (fallbackAuthProvider === 'github') {
      void handleGitHub(fallbackAuthMethod);
    } else {
      void handleGoogle(fallbackAuthMethod);
    }
  };

  const handleGuest = () => {
    continueAsGuest();
    navigate('/studio');
  };

  const isGoogleLoading = (authBusy || redirectLoading) && activeAuthProvider === 'google';
  const isGitHubLoading = (authBusy || redirectLoading) && activeAuthProvider === 'github';

  const googleButtonLabel = isGoogleLoading
    ? redirectLoading
      ? 'Completing Google Sign-In...'
      : 'Connecting to Google...'
    : 'Continue with Google';

  const githubButtonLabel = isGitHubLoading
    ? redirectLoading
      ? 'Completing GitHub Sign-In...'
      : 'Connecting to GitHub...'
    : 'Continue with GitHub';

  return (
    <div className="min-h-screen pc-ambient-bg flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="mb-8">
        <Link to="/">
          <BrandMark size="lg" />
        </Link>
      </div>

      <div className="pc-surface-elevated rounded-3xl max-w-lg w-full p-7 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <AssistantOrb size="sm" className="mb-5" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
            Welcome to PromptCraft
          </h1>
          <p className="mt-2 text-sm text-[#4E5A74] max-w-sm leading-relaxed">
            Choose how you would like to enter. PromptCraft is 100% free with no subscriptions or credit gates.
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="mt-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 leading-relaxed space-y-2"
          >
            <p className="break-words">{authError}</p>
            {fallbackAuthMethod && (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleFallback}
                className="inline-flex items-center gap-1.5 font-semibold text-rose-800 underline underline-offset-2 hover:text-rose-950 cursor-pointer disabled:opacity-50"
              >
                {fallbackAuthMethod === 'popup'
                  ? 'Try Popup Sign-In Instead'
                  : 'Try Redirect Sign-In Instead'}
              </button>
            )}
          </div>
        )}

        <div className="mt-7 space-y-3">
          <button
            type="button"
            disabled={authBusy || redirectLoading}
            onClick={() => void handleGoogle('auto')}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-5 rounded-xl pc-gradient-cta text-white text-sm font-semibold shadow-md transition-all cursor-pointer disabled:opacity-60"
          >
            <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
              {isGoogleLoading ? (
                <Loader2 className="w-4 h-4 text-[#6D28D9] animate-spin" />
              ) : (
                <GoogleIcon className="w-4 h-4" />
              )}
            </span>
            {googleButtonLabel}
          </button>

          <button
            type="button"
            disabled={authBusy || redirectLoading}
            onClick={() => void handleGitHub('popup')}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            <span className="w-6 h-6 rounded-full bg-white/12 flex items-center justify-center shrink-0">
              {isGitHubLoading ? (
                <Loader2 className="w-4 h-4 text-white animate-spin" />
              ) : (
                <GitHubIcon className="w-4 h-4 text-white" />
              )}
            </span>
            {githubButtonLabel}
          </button>

          <button
            type="button"
            disabled={authBusy || redirectLoading}
            onClick={handleGuest}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-white border border-indigo-200 text-[#0F172A] hover:bg-[#F7F5FF] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            Continue as Guest
            <ArrowRight className="w-4 h-4 text-[#6D28D9]" />
          </button>
        </div>

        <div className="mt-7 pt-6 border-t border-indigo-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#F8F7FF] border border-indigo-100/80">
            <div className="flex items-center gap-2 font-semibold text-[#0F172A] mb-1">
              <Cloud className="w-4 h-4 text-[#6D28D9]" />
              Cloud Account
            </div>
            <p className="text-[#4E5A74] leading-relaxed">
              Sign in with Google or GitHub for cloud-saved prompts, folders, favorites, history, and JSON backups.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F8F7FF] border border-indigo-100/80">
            <div className="flex items-center gap-2 font-semibold text-[#0F172A] mb-1">
              <HardDrive className="w-4 h-4 text-[#3B82F6]" />
              Guest Mode
            </div>
            <p className="text-[#4E5A74] leading-relaxed">
              Full access to public generators & templates. Local browser drafts can clear if browser storage is wiped.
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#6C7893] flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#6D28D9]" />
          Sign in securely with Google or GitHub. No passwords stored.
        </p>
      </div>

      <div className="mt-6 flex items-center gap-5 text-xs text-[#6C7893]">
        <Link to="/privacy" className="hover:text-[#6D28D9]">Privacy Policy</Link>
        <Link to="/terms" className="hover:text-[#6D28D9]">Terms of Use</Link>
        <Link to="/help" className="hover:text-[#6D28D9]">Help</Link>
      </div>
    </div>
  );
}
