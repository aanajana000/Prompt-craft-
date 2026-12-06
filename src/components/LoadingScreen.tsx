import React from 'react';
import { motion } from 'motion/react';
import { BrandMark } from './BrandMark';

interface LoadingScreenProps {
  message?: string;
  /** Pass a real 0-100 progress value only when actual countable progress is known; never fabricate a percentage. */
  progress?: number | null;
  fullScreen?: boolean;
}

export function LoadingScreen({
  message = 'Loading your workspace...',
  progress = null,
  fullScreen = true,
}: LoadingScreenProps) {
  const hasRealProgress =
    typeof progress === 'number' && Number.isFinite(progress) && progress >= 0 && progress <= 100;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      role="status"
      aria-live="polite"
      className={`${
        fullScreen ? 'fixed inset-0 z-[100]' : 'min-h-[380px] rounded-3xl'
      } pc-hero-bg flex flex-col items-center justify-center p-6 overflow-hidden select-none`}
    >
      {/* Animated Diagonal Energy Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-24 opacity-60"
        style={{
          background:
            'radial-gradient(ellipse 52% 24% at 50% 48%, rgba(168, 85, 247, 0.45), transparent 72%), radial-gradient(ellipse 38% 18% at 64% 56%, rgba(56, 189, 248, 0.28), transparent 70%)',
          transform: 'rotate(-16deg)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
        {/* Centered Glowing PromptCraft Logo */}
        <div className="relative mb-5">
          <div
            aria-hidden="true"
            className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#7C3AED]/60 via-[#A855F7]/45 to-[#38BDF8]/50 blur-2xl pc-glow-pulse"
          />
          <div className="relative p-2 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md shadow-2xl">
            <BrandMark size="xl" showWordmark={false} theme="dark" />
          </div>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
          PromptCraft
        </h1>

        <p className="mt-2 text-sm text-indigo-100/80">{message}</p>

        {/* Real Progress Bar (when progress is supplied) OR Smooth Indeterminate Bar */}
        <div className="mt-6 w-full max-w-[260px] flex items-center gap-3">
          <div className="relative flex-1 h-2 rounded-full bg-white/12 border border-white/10 overflow-hidden">
            {hasRealProgress ? (
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#A855F7] via-[#7C3AED] to-[#38BDF8] shadow-[0_0_16px_rgba(168,85,247,0.85)] transition-[width] duration-300 ease-out"
                style={{ width: `${Math.round(progress)}%` }}
              />
            ) : (
              <div className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#A855F7] to-[#38BDF8] shadow-[0_0_14px_rgba(168,85,247,0.9)] pc-indeterminate-bar" />
            )}
          </div>
          {hasRealProgress && (
            <span className="text-xs font-mono font-medium text-indigo-100/90 tabular-nums shrink-0">
              {Math.round(progress)}%
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
