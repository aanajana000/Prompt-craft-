import React, { useState } from 'react';
import { CheckCircle2, CloudUpload, Loader2, Lock, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AssistantOrb } from './AssistantOrb';

export function GoogleIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function GitHubIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

export function GlobalAuthModals() {
  const {
    loginModalContext,
    closeLoginPrompt,
    signInWithGoogle,
    signInWithGitHub,
    continueAsGuest,
    authBusy,
    activeAuthProvider,
    redirectLoading,
    authError,
    fallbackAuthMethod,
    fallbackAuthProvider,
    pendingGuestImport,
    dismissGuestImport,
    runGuestImport,
  } = useAuth();

  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [importResult, setImportResult] = useState<{
    imported: number;
    skippedDuplicates: number;
    invalid: number;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleImport = async () => {
    setImporting(true);
    setImportError(null);
    setProgress({ done: 0, total: pendingGuestImport.length });
    try {
      const summary = await runGuestImport((completed, total) => {
        setProgress({ done: completed, total });
      });
      setImportResult(summary);
    } catch {
      setImportError('Could not complete cloud import. Your browser drafts were kept safely in local storage.');
    } finally {
      setImporting(false);
    }
  };

  const handleFallback = () => {
    if (!fallbackAuthMethod) return;
    if (fallbackAuthProvider === 'github') {
      void signInWithGitHub(fallbackAuthMethod);
    } else {
      void signInWithGoogle(fallbackAuthMethod);
    }
  };

  const isGoogleLoading = (authBusy || redirectLoading) && activeAuthProvider === 'google';
  const isGitHubLoading = (authBusy || redirectLoading) && activeAuthProvider === 'github';

  return (
    <>
      {/* Restricted Feature Account Login Prompt */}
      {loginModalContext && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-login-modal-title"
        >
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-md w-full p-7 relative">
            <button
              type="button"
              onClick={closeLoginPrompt}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Close sign in dialog"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center text-center">
              <AssistantOrb size="sm" className="mb-4" />
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] mb-2">
                <Lock className="w-3.5 h-3.5" />
                Free Cloud Workspace
              </div>
              <h2
                id="google-login-modal-title"
                className="font-display text-2xl font-bold text-[#0F172A] mb-2"
              >
                Sign in to PromptCraft
              </h2>
              <p className="text-sm text-[#4E5A74] leading-relaxed mb-6">{loginModalContext}</p>

              {authError && (
                <div
                  role="alert"
                  className="w-full mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 text-left leading-relaxed space-y-1.5"
                >
                  <p className="break-words">{authError}</p>
                  {fallbackAuthMethod && (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleFallback}
                      className="inline-flex items-center font-semibold text-rose-800 underline underline-offset-2 hover:text-rose-950 cursor-pointer disabled:opacity-50"
                    >
                      {fallbackAuthMethod === 'popup'
                        ? 'Try Popup Sign-In Instead'
                        : 'Try Redirect Sign-In Instead'}
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={authBusy || redirectLoading}
                onClick={() => void signInWithGoogle('auto')}
                className="w-full inline-flex items-center justify-center gap-3 px-5 py-3 rounded-xl pc-gradient-cta text-white font-semibold text-sm shadow-md transition-all cursor-pointer disabled:opacity-60"
              >
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center">
                  {isGoogleLoading ? (
                    <Loader2 className="w-4 h-4 text-[#6D28D9] animate-spin" />
                  ) : (
                    <GoogleIcon className="w-4 h-4" />
                  )}
                </span>
                {isGoogleLoading
                  ? redirectLoading
                    ? 'Completing Google Sign-In...'
                    : 'Connecting with Google...'
                  : 'Continue with Google'}
              </button>

              <button
                type="button"
                disabled={authBusy || redirectLoading}
                onClick={() => void signInWithGitHub('popup')}
                className="w-full mt-2.5 inline-flex items-center justify-center gap-3 px-5 py-3 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <span className="w-6 h-6 rounded-full bg-white/12 flex items-center justify-center">
                  {isGitHubLoading ? (
                    <Loader2 className="w-4 h-4 text-white animate-spin" />
                  ) : (
                    <GitHubIcon className="w-4 h-4 text-white" />
                  )}
                </span>
                {isGitHubLoading
                  ? redirectLoading
                    ? 'Completing GitHub Sign-In...'
                    : 'Connecting with GitHub...'
                  : 'Continue with GitHub'}
              </button>

              <button
                type="button"
                disabled={authBusy || redirectLoading}
                onClick={() => {
                  continueAsGuest();
                  closeLoginPrompt();
                }}
                className="w-full mt-2.5 px-5 py-2.5 rounded-xl border border-indigo-100 text-sm font-medium text-[#4E5A74] hover:bg-[#F8F7FF] transition-colors cursor-pointer disabled:opacity-60"
              >
                Stay in Guest Mode
              </button>

              <p className="mt-4 text-xs text-[#6C7893] flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#6D28D9]" />
                PromptCraft is 100% free. Sign in with Google or GitHub — no passwords stored.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Guest-to-Account Safe Migration Modal */}
      {(pendingGuestImport.length > 0 || importResult) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guest-import-title"
        >
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-md w-full p-7">
            {importResult ? (
              <div className="text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h2 id="guest-import-title" className="font-display text-xl font-bold text-[#0F172A] mb-2">
                  Guest Prompts Imported
                </h2>
                <p className="text-sm text-[#4E5A74] mb-5">
                  Imported <strong className="text-[#0F172A]">{importResult.imported}</strong> prompt
                  {importResult.imported === 1 ? '' : 's'} to your cloud workspace.
                  {importResult.skippedDuplicates > 0
                    ? ` Skipped ${importResult.skippedDuplicates} duplicate(s).`
                    : ''}
                  {importResult.invalid > 0
                    ? ` Ignored ${importResult.invalid} invalid draft(s).`
                    : ''}
                </p>
                <button
                  type="button"
                  onClick={() => setImportResult(null)}
                  className="w-full py-2.5 px-5 rounded-xl pc-gradient-cta text-white text-sm font-semibold cursor-pointer"
                >
                  Open My Workspace
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F3EEFF] text-[#6D28D9] flex items-center justify-center shrink-0">
                    <CloudUpload className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 id="guest-import-title" className="font-display text-lg font-bold text-[#0F172A]">
                      Import Guest Prompts?
                    </h2>
                    <p className="text-xs text-[#6C7893]">
                      Found {pendingGuestImport.length} local draft{pendingGuestImport.length === 1 ? '' : 's'} in this browser
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[#4E5A74] leading-relaxed mb-4">
                  We can validate and copy your local Guest prompts into your Google-linked cloud workspace. Duplicates are automatically skipped, and local data is only cleared after cloud saving succeeds.
                </p>

                {importing && (
                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-[#4E5A74] mb-1 tabular-nums">
                      <span>Importing to Firestore...</span>
                      <span>
                        {progress.done} / {progress.total}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-indigo-100 overflow-hidden">
                      <div
                        className="h-full pc-gradient-cta transition-all duration-200"
                        style={{
                          width: `${progress.total ? Math.round((progress.done / progress.total) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {importError && (
                  <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                    {importError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 mt-5">
                  <button
                    type="button"
                    disabled={importing}
                    onClick={dismissGuestImport}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Skip for now
                  </button>
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => void handleImport()}
                    className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {importing ? 'Importing...' : `Import ${pendingGuestImport.length} Prompt${pendingGuestImport.length === 1 ? '' : 's'}`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
