import React from 'react';
import {
  Bot,
  Briefcase,
  Code2,
  Film,
  Gamepad2,
  GraduationCap,
  Image,
  Layers,
  Music,
  PenTool,
  SlidersHorizontal,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Image,
  Film,
  Code2,
  PenTool,
  Briefcase,
  Gamepad2,
  Music,
  GraduationCap,
  Bot,
  SlidersHorizontal,
  Layers,
};

const ACCENT_STYLES: Record<string, string> = {
  violet: 'bg-[#F3EEFF] text-[#6D28D9]',
  blue: 'bg-[#EFF6FF] text-[#2563EB]',
  indigo: 'bg-[#EEF2FF] text-[#4338CA]',
  purple: 'bg-[#F5F3FF] text-[#7C3AED]',
  cyan: 'bg-[#ECFEFF] text-[#0891B2]',
};

export function CategoryIcon({
  icon,
  accent = 'violet',
  size = 'md',
}: {
  icon?: string;
  accent?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const IconComp = ICON_MAP[icon || 'Layers'] || Layers;
  const colorClass = ACCENT_STYLES[accent] || ACCENT_STYLES.violet;
  const boxSize =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-12 h-12 rounded-2xl' : 'w-10 h-10 rounded-xl';
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  return (
    <span className={`inline-flex items-center justify-center shrink-0 ${boxSize} ${colorClass}`}>
      <IconComp className={iconSize} />
    </span>
  );
}
