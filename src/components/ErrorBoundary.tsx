import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let message = 'Something went wrong while rendering this view.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        if (String(parsed.error).toLowerCase().includes('permission')) {
          message = 'You do not have permission to access or modify this resource. Please verify your sign-in status.';
        } else if (String(parsed.error).toLowerCase().includes('quota')) {
          message = 'Daily Firestore free-tier quota has been reached. Quota resets at midnight Pacific time.';
        } else {
          message = String(parsed.error);
        }
      }
    } catch {
      if (error?.message) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error): void {
    console.error('PromptCraft ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen pc-ambient-bg flex items-center justify-center p-6">
          <div className="pc-surface-elevated max-w-md w-full rounded-3xl p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#0F172A] mb-2">
              Unable to load this screen
            </h1>
            <p className="text-sm text-[#4E5A74] mb-6 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Return to PromptCraft
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
