import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Send } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { submitUserReport } from '../lib/firestoreService';

export function AboutPage() {
  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="pc-surface rounded-3xl p-8 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-[#6D28D9] mb-2">ABOUT PROMPTCRAFT</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A]">
            Craft better prompts with clear structure, zero paywalls.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#4E5A74] leading-relaxed">
            PromptCraft was built to solve a practical problem: most AI outputs fall short not because of the model, but because prompts miss critical context, framing, constraints, or negative exclusions. Instead of guessing or relying on opaque paid wrappers, PromptCraft gives everyone a deterministic, template-based studio covering 10 domains and 75+ subcategories.
          </p>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { title: 'Free for Everyone', desc: 'No subscriptions, no mandatory credits, and no locked templates.' },
              { title: 'Deterministic Engine', desc: 'Transparent composition rules and heuristic checklists — never falsely labeled as external AI model reasoning.' },
              { title: 'Privacy-First', desc: 'Use Guest Mode locally in your browser or sync securely to your Google-authenticated Firestore workspace.' },
            ].map((item) => (
              <div key={item.title} className="p-4 rounded-2xl bg-[#F8F7FF] border border-indigo-100">
                <h2 className="font-display text-sm font-bold text-[#0F172A] mb-1">{item.title}</h2>
                <p className="text-xs text-[#4E5A74] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/studio" className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold">
              Open Prompt Studio
            </Link>
            <Link to="/templates" className="px-5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm font-semibold text-[#0F172A]">
              Browse Templates
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

export function HelpPage() {
  const { user, openLoginPrompt } = useAuth();
  const [targetType, setTargetType] = useState<'bug' | 'template' | 'prompt' | 'other'>('bug');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openLoginPrompt('Sign in with Google to submit a feedback report or issue ticket.');
      return;
    }
    if (reason.trim().length < 8) {
      setError('Please describe your issue or suggestion in at least 8 characters.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitUserReport(user.uid, { targetType, reason: reason.trim() });
      setSubmitted(true);
      setReason('');
    } catch {
      setError('Could not submit report right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="pc-surface rounded-3xl p-8">
          <h1 className="font-display text-3xl font-bold text-[#0F172A] mb-3">Help & Keyboard Guide</h1>
          <p className="text-sm text-[#4E5A74] leading-relaxed mb-6">
            Quick reference for PromptCraft workflows, Guest Mode behavior, and productivity shortcuts.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-2xl bg-[#F8F7FF] border border-indigo-100">
              <h2 className="font-display font-bold text-[#0F172A] mb-1">Guest Mode vs Google Account</h2>
              <p className="text-xs text-[#4E5A74] leading-relaxed">
                Guests can generate, improve, compare variations, copy, and export TXT/Markdown prompts freely. Local drafts live in browser storage and can be imported into your Google account later.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F8F7FF] border border-indigo-100">
              <h2 className="font-display font-bold text-[#0F172A] mb-1">Keyboard Shortcuts</h2>
              <ul className="text-xs text-[#4E5A74] space-y-1.5 mt-1">
                <li><kbd className="font-mono bg-white px-1.5 py-0.5 rounded border border-indigo-100">Ctrl / ⌘ + K</kbd> — Open global search</li>
                <li><kbd className="font-mono bg-white px-1.5 py-0.5 rounded border border-indigo-100">Ctrl / ⌘ + Enter</kbd> — Regenerate prompt in Studio</li>
                <li><kbd className="font-mono bg-white px-1.5 py-0.5 rounded border border-indigo-100">Esc</kbd> — Close active modal or drawer</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pc-surface rounded-3xl p-8">
          <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">Report an Issue or Suggest a Template</h2>
          <p className="text-xs text-[#4E5A74] mb-5">
            Signed-in users can submit reports directly to the PromptCraft admin review queue.
          </p>
          {submitted ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-sm text-emerald-800">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              Thank you! Your report has been recorded in Firestore for review.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">Report Category</label>
                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as typeof targetType)}
                  className="w-full sm:w-64 rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A]"
                >
                  <option value="bug">Bug or UI Issue</option>
                  <option value="template">Template Suggestion</option>
                  <option value="prompt">Prompt Engine Feedback</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">Details</label>
                <textarea
                  rows={4}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={1000}
                  placeholder="Describe the issue, expected behavior, or template idea..."
                  className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30"
                />
              </div>
              {error && <p className="text-xs text-rose-600">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}

export function PrivacyPage() {
  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="pc-surface rounded-3xl p-8 sm:p-10 space-y-5 text-sm text-[#4E5A74] leading-relaxed">
          <h1 className="font-display text-3xl font-bold text-[#0F172A]">Privacy Policy</h1>
          <p>
            PromptCraft respects your privacy and minimizes data collection. We authenticate accounts exclusively via Google Sign-In through Firebase Authentication and never store passwords.
          </p>
          <h2 className="font-display text-lg font-bold text-[#0F172A] pt-2">1. Guest Mode Storage</h2>
          <p>
            In Guest Mode, drafts and temporary prompts are stored solely in your browser&apos;s Local Storage. No personal identifiers are written to Local Storage. Clearing browser site data removes local Guest prompts permanently.
          </p>
          <h2 className="font-display text-lg font-bold text-[#0F172A] pt-2">2. Authenticated Cloud Data</h2>
          <p>
            When you sign in with Google, we store your Firebase UID, display name, email address, profile photo URL, saved prompts, folders, favorites, and generation history inside Cloud Firestore scoped strictly to your user ID. Other users cannot access your private collections.
          </p>
          <h2 className="font-display text-lg font-bold text-[#0F172A] pt-2">3. Export & Deletion Rights</h2>
          <p>
            You can export all your personal data as JSON or permanently delete your account data at any time from the Settings page.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}

export function TermsPage() {
  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="pc-surface rounded-3xl p-8 sm:p-10 space-y-5 text-sm text-[#4E5A74] leading-relaxed">
          <h1 className="font-display text-3xl font-bold text-[#0F172A]">Terms of Use</h1>
          <p>
            PromptCraft is provided free of charge as a structured template-based prompt engineering studio. You retain full ownership of the prompts you create, edit, and export.
          </p>
          <h2 className="font-display text-lg font-bold text-[#0F172A] pt-2">1. Nature of the Prompt Engine</h2>
          <p>
            PromptCraft generates prompts using deterministic template composition and structural checklists. Quality readiness checks reflect structural completeness and do not guarantee specific outputs from third-party AI models.
          </p>
          <h2 className="font-display text-lg font-bold text-[#0F172A] pt-2">2. Acceptable Use</h2>
          <p>
            Users must not attempt to bypass authentication, probe administrative endpoints, or abuse API rate limits. Administrative actions are logged for security auditing.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
