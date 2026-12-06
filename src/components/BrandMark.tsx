import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  theme?: 'light' | 'dark';
  className?: string;
}

export function BrandMark({
  size = 'md',
  showWordmark = true,
  theme = 'light',
  className = '',
}: BrandMarkProps) {
  const iconDim =
    size === 'sm'
      ? 'w-7 h-7'
      : size === 'lg'
        ? 'w-11 h-11'
        : size === 'xl'
          ? 'w-16 h-16'
          : 'w-8 h-8';
  const textSize =
    size === 'sm'
      ? 'text-base'
      : size === 'lg'
        ? 'text-2xl'
        : size === 'xl'
          ? 'text-3xl'
          : 'text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDim} shrink-0 drop-shadow-[0_4px_12px_rgba(124,58,237,0.38)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="pcLogoTile" x1="2" y1="2" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9333EA" />
            <stop offset="50%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
          <linearGradient id="pcLogoEdge" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E9D5FF" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="40" height="40" rx="12" fill="url(#pcLogoTile)" />
        <rect x="2.75" y="2.75" width="38.5" height="38.5" rx="11.25" stroke="url(#pcLogoEdge)" strokeWidth="1.5" />
        <path
          d="M13.5 31.5V12.5H22.8C27.2 12.5 30.2 15 30.2 19.1C30.2 23.2 27.2 25.8 22.8 25.8H18.1V31.5H13.5ZM18.1 21.8H22.4C24.4 21.8 25.6 20.8 25.6 19.1C25.6 17.4 24.4 16.4 22.4 16.4H18.1V21.8Z"
          fill="#FFFFFF"
        />
        <circle cx="30.2" cy="29.6" r="2.9" fill="#FFFFFF" />
      </svg>
      {showWordmark && (
        <span
          className={`font-display font-bold tracking-tight ${textSize} ${
            theme === 'dark' ? 'text-white' : 'text-[#0F172A]'
          }`}
        >
          PromptCraft
        </span>
      )}
    </span>
  );
}
