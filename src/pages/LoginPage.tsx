import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Cloud, HardDrive, Loader2, ShieldCheck } from 'lucide-react';
import { GitHubIcon, GoogleIcon } from '../components/AuthModals';
import { BrandMark } from '../components/BrandMark';
import { LoadingScreen } from '../components/LoadingScreen';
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

  if (redirectLoading) {
    return (
      <LoadingScreen
        message={
          activeAuthProvider === 'github'
            ? 'Completing GitHub sign-in...'
            : 'Completing Google sign-in...'
        }
      />
    );
  }

  const isGoogleLoading = (authBusy || redirectLoading) && activeAuthProvider === 'google';
  const isGitHubLoading = (authBusy || redirectLoading) && activeAuthProvider === 'github';

  const googleButtonLabel = isGoogleLoading
    ? 'Connecting to Google...'
    : 'Continue with Google';

  const githubButtonLabel = isGitHubLoading
    ? 'Connecting to GitHub...'
    : 'Continue with GitHub';

  return (
    <div className="min-h-screen pc-hero-bg flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/4 w-[480px] h-[480px] rounded-full opacity-35 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(124, 58, 237, 0.72), transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 right-1/4 w-[420px] h-[420px] rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(56, 189, 248, 0.65), transparent 70%)' }}
      />

      <div className="relative z-10 mb-7">
        <Link to="/">
          <BrandMark size="lg" theme="dark" />
        </Link>
      </div>

      <div className="relative z-10 bg-white/97 backdrop-blur-xl rounded-3xl border border-indigo-200/80 shadow-[0_24px_70px_rgba(6,6,24,0.48)] max-w-lg w-full p-7 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4">
            <BrandMark showWordmark={false} size="lg" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121633]">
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
            className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-white border border-indigo-200 text-[#121633] hover:bg-[#F7F5FF] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            Continue as Guest
            <ArrowRight className="w-4 h-4 text-[#6D28D9]" />
          </button>
        </div>

        <div className="mt-7 pt-6 border-t border-indigo-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#F8F7FF] border border-indigo-100/80">
            <div className="flex items-center gap-2 font-semibold text-[#121633] mb-1">
              <Cloud className="w-4 h-4 text-[#6D28D9]" />
              Cloud Account
            </div>
            <p className="text-[#4E5A74] leading-relaxed">
              Sign in with Google or GitHub for cloud-saved prompts, folders, favorites, history, and JSON backups.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F8F7FF] border border-indigo-100/80">
            <div className="flex items-center gap-2 font-semibold text-[#121633] mb-1">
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

      <div className="relative z-10 mt-6 flex items-center gap-5 text-xs text-[#B8BFE4]">
        <Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
        <Link to="/terms" className="hover:text-white transition-colors">Terms & Conditions</Link>
        <Link to="/help" className="hover:text-white transition-colors">Help</Link>
      </div>
    </div>
  );
}
