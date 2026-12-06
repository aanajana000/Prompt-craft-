import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Sparkles, Wrench } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { CategoryIcon } from '../components/CategoryIcon';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../contexts/AuthContext';

const PROMPT_TOOLS = [
  {
    id: 'image',
    title: 'Image Prompt Generator',
    desc: 'Craft detailed prompts with lighting, camera lens, aspect ratio, composition, and negative exclusions for Midjourney, DALL·E 3, Flux, and SDXL.',
    icon: 'Image',
    accent: 'blue',
    to: '/image-prompts',
  },
  {
    id: 'video',
    title: 'Video Prompt Generator',
    desc: 'Direct camera motion, subject action, lighting mood, duration, and audio cues for Runway, Sora, Kling, and Veo.',
    icon: 'Film',
    accent: 'pink',
    to: '/video-prompts',
  },
  {
    id: 'coding',
    title: 'Coding Prompt Generator',
    desc: 'Structure full-stack specs, API endpoints, bug fixes, tests, and code reviews with exact language and framework constraints.',
    icon: 'Code2',
    accent: 'cyan',
    to: '/coding-prompts',
  },
  {
    id: 'writing',
    title: 'Writing Prompt Generator',
    desc: 'Create stories, YouTube scripts, SEO articles, blog posts, and brand copy with consistent tone, audience, and format.',
    icon: 'PenTool',
    accent: 'purple',
    to: '/writing-prompts',
  },
  {
    id: 'business',
    title: 'Business Prompt Generator',
    desc: 'Build go-to-market plans, marketing strategies, pitch narratives, and executive deliverables with measurable KPIs.',
    icon: 'Briefcase',
    accent: 'amber',
    to: '/business-prompts',
  },
  {
    id: 'education',
    title: 'Education Prompt Generator',
    desc: 'Generate study roadmaps, lesson plans, interactive quizzes, and clear explanations tailored to any learning level.',
    icon: 'GraduationCap',
    accent: 'indigo',
    to: '/education-prompts',
  },
  {
    id: 'research',
    title: 'Research Prompt Generator',
    desc: 'Structure literature syntheses, comparative matrices, source-oriented briefs, and executive analytical reports.',
    icon: 'Search',
    accent: 'violet',
    to: '/research-prompts',
  },
  {
    id: 'audio',
    title: 'Music & Audio Prompt Generator',
    desc: 'Compose song lyrics, genre tags, BPM/tempo cues, instrumentation, and sound design briefs for Suno, Udio, and audio tools.',
    icon: 'Music',
    accent: 'orange',
    to: '/music-prompts',
  },
  {
    id: 'game',
    title: 'Game Dev Prompt Generator',
    desc: 'Design gameplay loops, character backstories, level layouts, and mechanics specs for Unity, Unreal, and Godot.',
    icon: 'Gamepad2',
    accent: 'emerald',
    to: '/game-prompts',
  },
  {
    id: 'agent',
    title: 'AI Agent Prompt Generator',
    desc: 'Author disciplined system prompts with role boundaries, tool usage rules, safety guardrails, and output formats.',
    icon: 'Bot',
    accent: 'indigo',
    to: '/studio/agent',
  },
  {
    id: 'custom',
    title: 'Custom Prompt Studio',
    desc: 'Combine freeform goals, personas, constraints, and section reordering for any specialized AI workflow.',
    icon: 'SlidersHorizontal',
    accent: 'violet',
    to: '/studio/custom',
  },
];

export function ToolsPage() {
  const { user } = useAuth();

  const content = (
    <div className="space-y-8">
      <div className="pc-banner-gradient rounded-3xl p-7 sm:p-10 text-white relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 w-64 h-64 rounded-full bg-cyan-300/20 blur-3xl"
        />
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-semibold mb-3">
            <Wrench className="w-3.5 h-3.5" />
            <span>Free AI Prompt Generators</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight">
            PromptCraft Prompt Tools
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-indigo-100 leading-relaxed">
            Pick a specialized generator built with tailored parameters, negative prompt builders, variations, and one-click export.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {PROMPT_TOOLS.map((tool, idx) => (
          <motion.div
            key={tool.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: idx * 0.03 }}
          >
            <Link
              to={tool.to}
              className="group pc-card-interactive bg-white rounded-3xl p-6 border border-indigo-100/90 h-full flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <CategoryIcon icon={tool.icon} accent={tool.accent} size="lg" />
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5F2FF] text-[11px] font-bold text-[#6D28D9]">
                    <Sparkles className="w-3 h-3" />
                    Free
                  </span>
                </div>
                <h2 className="font-display text-lg font-extrabold text-[#121633] group-hover:text-[#6D28D9] transition-colors">
                  {tool.title}
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-[#54607E] leading-relaxed">
                  {tool.desc}
                </p>
              </div>
              <div className="pt-3 border-t border-indigo-50 flex items-center justify-between text-xs font-bold text-[#6D28D9]">
                <span>Open Generator</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );

  if (user) {
    return (
      <AppShell
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Prompt Tools' },
        ]}
      >
        {content}
      </AppShell>
    );
  }

  return (
    <PublicLayout headerVariant="light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">{content}</div>
    </PublicLayout>
  );
}
