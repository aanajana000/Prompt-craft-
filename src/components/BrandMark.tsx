import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export function BrandMark({ size = 'md', showWordmark = true, className = '' }: BrandMarkProps) {
  const iconDim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDim} shrink-0 drop-shadow-sm`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="pcLogoGradA" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="55%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
          <linearGradient id="pcLogoGradB" x1="8" y1="36" x2="34" y2="10" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4C1D95" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#pcLogoGradA)" />
        <path
          d="M12.5 29V11.5H21.2C25.3 11.5 28 13.8 28 17.5C28 21.2 25.3 23.6 21.2 23.6H16.8V29H12.5ZM16.8 19.9H20.8C22.6 19.9 23.7 19 23.7 17.5C23.7 16 22.6 15.1 20.8 15.1H16.8V19.9Z"
          fill="#FFFFFF"
        />
        <circle cx="27.5" cy="27.5" r="3.4" fill="#A5F3FC" />
      </svg>
      {showWordmark && (
        <span className={`font-display font-bold tracking-tight text-[#0F172A] ${textSize}`}>
          Prompt<span className="pc-gradient-text">Craft</span>
        </span>
      )}
    </span>
  );
}
