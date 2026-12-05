import React from 'react';

interface AssistantOrbProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function AssistantOrb({ size = 'md', className = '' }: AssistantOrbProps) {
  const dims =
    size === 'sm'
      ? 'w-12 h-12'
      : size === 'lg'
        ? 'w-28 h-28 sm:w-32 sm:h-32'
        : 'w-20 h-20 sm:w-24 sm:h-24';

  return (
    <div
      className={`relative inline-flex items-center justify-center ${dims} ${className}`}
      aria-hidden="true"
    >
      {/* Ambient Lavender-Blue Halo */}
      <div
        className="absolute -inset-4 rounded-full opacity-70 blur-2xl pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(124,58,237,0.38) 0%, rgba(59,130,246,0.28) 52%, rgba(6,182,212,0.05) 78%, transparent 100%)',
        }}
      />
      {/* Luminous Translucent 3D Sphere */}
      <div
        className="relative w-full h-full rounded-full pc-orb-animate overflow-hidden border border-white/70"
        style={{
          background:
            'radial-gradient(circle at 30% 24%, #FFFFFF 0%, #DDD6FE 18%, #8B5CF6 48%, #3B82F6 76%, #22D3EE 100%)',
          boxShadow:
            'inset -10px -12px 24px rgba(46, 16, 101, 0.38), inset 8px 8px 18px rgba(255, 255, 255, 0.72), 0 14px 36px -8px rgba(109, 40, 217, 0.45)',
        }}
      >
        {/* Inner Refractive Wave */}
        <div
          className="absolute inset-1 rounded-full opacity-65"
          style={{
            background:
              'conic-gradient(from 210deg at 52% 48%, rgba(255,255,255,0.65), rgba(167,139,250,0.15), rgba(56,189,248,0.55), rgba(255,255,255,0.5))',
            filter: 'blur(4px)',
          }}
        />
        {/* Specular Top-Left Highlight */}
        <div
          className="absolute top-[13%] left-[18%] w-[36%] h-[22%] rounded-full bg-white/75 blur-[3px] -rotate-24"
        />
        {/* Lower Rim Cyan Bounce */}
        <div
          className="absolute bottom-[8%] right-[14%] w-[48%] h-[18%] rounded-full bg-[#67E8F9]/60 blur-[5px] -rotate-12"
        />
      </div>
    </div>
  );
}
