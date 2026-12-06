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
  Microscope,
  Music,
  PenTool,
  Search,
  SlidersHorizontal,
  Sparkles,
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
  Search,
  Microscope,
  Sparkles,
};

const ACCENT_STYLES: Record<string, string> = {
  violet: 'bg-[#F3EEFF] text-[#7C3AED] ring-1 ring-violet-200/70',
  blue: 'bg-[#EFF6FF] text-[#2563EB] ring-1 ring-blue-200/70',
  indigo: 'bg-[#EEF2FF] text-[#4F46E5] ring-1 ring-indigo-200/70',
  purple: 'bg-[#F5F3FF] text-[#7C3AED] ring-1 ring-purple-200/70',
  cyan: 'bg-[#ECFEFF] text-[#0891B2] ring-1 ring-cyan-200/70',
  pink: 'bg-[#FDF2F8] text-[#DB2777] ring-1 ring-pink-200/70',
  amber: 'bg-[#FFFBEB] text-[#D97706] ring-1 ring-amber-200/70',
  orange: 'bg-[#FFF7ED] text-[#EA580C] ring-1 ring-orange-200/70',
  emerald: 'bg-[#ECFDF5] text-[#059669] ring-1 ring-emerald-200/70',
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
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
        ? 'w-12 h-12 rounded-2xl'
        : 'w-10 h-10 rounded-xl';
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  return (
    <span className={`inline-flex items-center justify-center shrink-0 ${boxSize} ${colorClass}`}>
      <IconComp className={iconSize} />
    </span>
  );
}
