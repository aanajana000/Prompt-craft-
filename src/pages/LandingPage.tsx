import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookmarkCheck,
  Brain,
  Code2,
  Cpu,
  FileText,
  Film,
  Gift,
  Image,
  Layers,
  Rocket,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';

const TOP_CATEGORIES = [
  {
    id: 'image',
    title: 'Image Prompts',
    desc: 'Create stunning AI images',
    icon: 'Image',
    accent: 'blue',
    to: '/image-prompts',
  },
  {
    id: 'video',
    title: 'Video Prompts',
    desc: 'Cinematic & creative video prompts',
    icon: 'Film',
    accent: 'pink',
    to: '/video-prompts',
  },
  {
    id: 'coding',
    title: 'Coding Prompts',
    desc: 'Build apps, websites and more',
    icon: 'Code2',
    accent: 'cyan',
    to: '/coding-prompts',
  },
  {
    id: 'writing',
    title: 'Writing Prompts',
    desc: 'Stories, scripts, blogs and content',
    icon: 'PenTool',
    accent: 'purple',
    to: '/writing-prompts',
  },
];

const SECONDARY_CATEGORIES = [
  {
    id: 'business',
    title: 'Business Prompts',
    desc: 'Marketing, ideas & strategy',
    icon: 'Briefcase',
    accent: 'amber',
    to: '/business-prompts',
  },
  {
    id: 'education',
    title: 'Education Prompts',
    desc: 'Learning & study prompts',
    icon: 'GraduationCap',
    accent: 'indigo',
    to: '/education-prompts',
  },
  {
    id: 'research',
    title: 'Research Prompts',
    desc: 'Analysis, reports & insights',
    icon: 'Search',
    accent: 'violet',
    to: '/research-prompts',
  },
  {
    id: 'audio',
    title: 'Music Prompts',
    desc: 'Lyrics, composition & audio ideas',
    icon: 'Music',
    accent: 'orange',
    to: '/music-prompts',
  },
  {
    id: 'game',
    title: 'Game Dev Prompts',
    desc: 'Game design, story & mechanics',
    icon: 'Gamepad2',
    accent: 'emerald',
    to: '/game-prompts',
  },
];

const WHY_CHOOSE = [
  {
    title: 'Smart Generator',
    desc: 'Get detailed, structured high-quality prompts every time using category-tailored rules.',
    icon: Zap,
    color: 'text-[#6D28D9]',
    bg: 'bg-[#F3EEFF]',
  },
  {
    title: 'Organized Workspace',
    desc: 'Save, manage, folder, favorite, and reuse your prompts effortlessly across sessions.',
    icon: Layers,
    color: 'text-[#4F46E5]',
    bg: 'bg-[#EEF2FF]',
  },
  {
    title: 'Secure & Private',
    desc: 'Your prompts are protected by Firebase Authentication and strict per-user access controls.',
    icon: ShieldCheck,
    color: 'text-[#7C3AED]',
    bg: 'bg-[#F5F3FF]',
  },
  {
    title: 'Free & Powerful',
    desc: 'All essential prompt engineering features available for everyone without any cost.',
    icon: Rocket,
    color: 'text-[#2563EB]',
    bg: 'bg-[#EFF6FF]',
  },
];

export function LandingPage() {
  const { user, continueAsGuest } = useAuth();
  const { templates, categories } = useCatalog();
  const navigate = useNavigate();

  const featuredTemplates = templates.filter((t) => t.featured).slice(0, 6);

  const handleStartFree = () => {
    if (!user) continueAsGuest();
    navigate('/studio');
  };

  const handleOpenCategory = (to: string) => {
    if (!user) continueAsGuest();
    navigate(to);
  };

  return (
    <PublicLayout headerVariant="dark-hero">
      {/* COSMIC DARK HERO SECTION */}
      <section className="relative pc-hero-bg text-white overflow-hidden pt-28 pb-24 sm:pt-32 sm:pb-28">
        {/* Decorative Atmospheric Glow Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 w-[520px] h-[520px] rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(124, 58, 237, 0.72), transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-12 right-[8%] w-[460px] h-[460px] rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(56, 189, 248, 0.65), transparent 70%)' }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Hero Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 text-left"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full pc-glass-dark text-xs sm:text-sm font-medium text-[#D7DBFA] mb-6">
                <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Your Ultimate AI Prompt Studio</span>
              </div>

              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[1.06]"
                style={{ fontSize: 'clamp(2.45rem, 4.9vw, 4.15rem)', textWrap: 'balance' }}
              >
                Create Powerful AI Prompts for{' '}
                <span className="pc-hero-accent-text">Any Platform</span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-[#C4CBEB] max-w-xl leading-relaxed">
                Generate, improve, and manage professional prompts for Image, Video, Coding, Writing and much more — all in one place.
              </p>

              {/* Hero CTAs */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleStartFree}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full pc-gradient-cta text-white text-sm sm:text-base font-semibold cursor-pointer whitespace-nowrap"
                >
                  Start Creating Free
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link
                  to="/templates"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-indigo-300/35 bg-white/[0.05] hover:bg-white/[0.12] text-white text-sm sm:text-base font-semibold transition-all whitespace-nowrap"
                >
                  Explore Templates
                </Link>
              </div>
            </motion.div>

            {/* Hero Right 3D-Style Glowing Emblem & Floating Glass Category Cards */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 relative flex items-center justify-center min-h-[320px] sm:min-h-[390px]"
            >
              {/* Concentric Orbital Rings */}
              <div
                aria-hidden="true"
                className="absolute w-[270px] h-[270px] sm:w-[340px] sm:h-[340px] rounded-full border border-cyan-400/20"
                style={{ boxShadow: '0 0 80px rgba(99, 102, 241, 0.35), inset 0 0 60px rgba(56, 189, 248, 0.14)' }}
              />
              <div
                aria-hidden="true"
                className="absolute w-[205px] h-[205px] sm:w-[255px] sm:h-[255px] rounded-full border border-violet-400/30"
              />

              {/* Central Glowing 3D-Style PromptCraft Tile */}
              <button
                type="button"
                onClick={handleStartFree}
                aria-label="Launch PromptCraft Studio"
                className="relative z-10 w-32 h-32 sm:w-40 sm:h-40 rounded-[34px] flex items-center justify-center pc-glow-pulse cursor-pointer transition-transform hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 48%, #4F46E5 100%)',
                  border: '2px solid rgba(196, 181, 253, 0.55)',
                  transform: 'rotate(-8deg)',
                }}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-1.5 rounded-[26px] pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(150deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.04) 55%, rgba(56,189,248,0.22) 100%)',
                  }}
                />
                <span className="relative font-display font-extrabold text-6xl sm:text-7xl tracking-tight text-white drop-shadow-[0_6px_20px_rgba(0,0,0,0.28)]">
                  P.
                </span>
              </button>

              {/* Floating Orbiting Category Glass Cards */}
              <button
                type="button"
                onClick={() => handleOpenCategory('/image-prompts')}
                title="Image Prompt Generator"
                className="absolute top-3 left-[12%] sm:left-[16%] w-14 h-14 sm:w-16 sm:h-16 rounded-2xl pc-glass-dark flex items-center justify-center text-cyan-200 hover:border-cyan-300/60 hover:scale-105 transition-transform pc-float-orb cursor-pointer shadow-lg"
                style={{ transform: 'rotate(-10deg)' }}
              >
                <Image className="w-7 h-7" />
              </button>

              <button
                type="button"
                onClick={() => handleOpenCategory('/video-prompts')}
                title="Video Prompt Generator"
                className="absolute top-6 right-[10%] sm:right-[14%] w-14 h-14 sm:w-16 sm:h-16 rounded-2xl pc-glass-dark flex items-center justify-center text-pink-200 hover:border-pink-300/60 hover:scale-105 transition-transform pc-float-alt cursor-pointer shadow-lg"
                style={{ transform: 'rotate(11deg)' }}
              >
                <Film className="w-7 h-7" />
              </button>

              <button
                type="button"
                onClick={() => handleOpenCategory('/coding-prompts')}
                title="Coding Prompt Generator"
                className="absolute top-1/2 -translate-y-1/2 left-[2%] sm:left-[5%] w-14 h-14 sm:w-16 sm:h-16 rounded-2xl pc-glass-dark flex items-center justify-center text-sky-200 hover:border-sky-300/60 hover:scale-105 transition-transform pc-float-alt cursor-pointer shadow-lg"
                style={{ transform: 'rotate(-14deg)' }}
              >
                <Code2 className="w-7 h-7" />
              </button>

              <button
                type="button"
                onClick={() => handleOpenCategory('/writing-prompts')}
                title="Writing Prompt Generator"
                className="absolute top-1/2 -translate-y-1/2 right-[2%] sm:right-[5%] w-14 h-14 sm:w-16 sm:h-16 rounded-2xl pc-glass-dark flex items-center justify-center text-violet-200 hover:border-violet-300/60 hover:scale-105 transition-transform pc-float-orb cursor-pointer shadow-lg"
                style={{ transform: 'rotate(9deg)' }}
              >
                <FileText className="w-7 h-7" />
              </button>

              <button
                type="button"
                onClick={() => handleOpenCategory('/studio')}
                title="Prompt Studio"
                className="absolute bottom-5 left-[14%] sm:left-[19%] w-14 h-14 sm:w-16 sm:h-16 rounded-2xl pc-glass-dark flex items-center justify-center text-purple-200 hover:border-purple-300/60 hover:scale-105 transition-transform pc-float-orb cursor-pointer shadow-lg"
                style={{ transform: 'rotate(8deg)' }}
              >
                <Sparkles className="w-7 h-7" />
              </button>

              <button
                type="button"
                onClick={() => handleOpenCategory('/research-prompts')}
                title="Research Prompt Generator"
                className="absolute bottom-4 right-[14%] sm:right-[19%] w-14 h-14 sm:w-16 sm:h-16 rounded-2xl pc-glass-dark flex items-center justify-center text-indigo-200 hover:border-indigo-300/60 hover:scale-105 transition-transform pc-float-alt cursor-pointer shadow-lg"
                style={{ transform: 'rotate(-9deg)' }}
              >
                <Brain className="w-7 h-7" />
              </button>
            </motion.div>
          </div>

          {/* 4 Glass Feature Badges */}
          <div className="mt-12 sm:mt-14 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { icon: Sparkles, label: `${templates.length}+ Curated Templates`, accent: 'text-amber-300' },
              { icon: Cpu, label: 'All AI Platforms', accent: 'text-cyan-300' },
              { icon: BookmarkCheck, label: 'Save & Organize', accent: 'text-violet-300' },
              { icon: Gift, label: 'Free to Use', accent: 'text-emerald-300' },
            ].map((badge) => {
              const Icon = badge.icon;
              return (
                <div
                  key={badge.label}
                  className="pc-glass-dark rounded-full px-4 sm:px-5 py-3 flex items-center justify-center gap-2.5 text-xs sm:text-sm font-semibold text-[#E8ECFF]"
                >
                  <Icon className={`w-4 h-4 shrink-0 ${badge.accent}`} />
                  <span className="truncate">{badge.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Soft Lavender Wave Transition into Light Content */}
        <div className="absolute bottom-0 inset-x-0 overflow-hidden leading-none pointer-events-none" aria-hidden="true">
          <svg
            viewBox="0 0 1440 72"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-10 sm:h-16"
            preserveAspectRatio="none"
          >
            <path
              d="M0 32C240 72 480 0 720 34C960 68 1200 10 1440 36V72H0V32Z"
              fill="#F5F4FF"
            />
          </svg>
        </div>
      </section>

      {/* EXPLORE PROMPT CATEGORIES */}
      <section className="py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#121633] tracking-tight">
              Explore Prompt Categories
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#54607E]">
              Choose from a wide range of categories and create professional prompts instantly.
            </p>
          </div>

          {/* Primary 4 Category Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {TOP_CATEGORIES.map((cat, idx) => (
              <motion.button
                key={cat.id}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.32, delay: idx * 0.04 }}
                onClick={() => handleOpenCategory(cat.to)}
                className="group pc-card-interactive bg-white rounded-2xl p-5 border border-indigo-100/90 text-left flex items-center gap-4 cursor-pointer"
              >
                <CategoryIcon icon={cat.icon} accent={cat.accent} size="lg" />
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-[#121633] group-hover:text-[#6D28D9] transition-colors">
                    {cat.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#5B6785] leading-relaxed">
                    {cat.desc}
                  </p>
                </div>
              </motion.button>
            ))}
          </div>

          {/* Secondary 5 Category Cards */}
          <div className="mt-4 sm:mt-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {SECONDARY_CATEGORIES.map((cat, idx) => (
              <motion.button
                key={cat.id}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.32, delay: idx * 0.04 }}
                onClick={() => handleOpenCategory(cat.to)}
                className="group pc-card-interactive bg-white rounded-2xl p-4 border border-indigo-100/90 text-left flex items-center gap-3.5 cursor-pointer"
              >
                <CategoryIcon icon={cat.icon} accent={cat.accent} size="md" />
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-[#121633] group-hover:text-[#6D28D9] transition-colors truncate">
                    {cat.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#5B6785] leading-snug line-clamp-2">
                    {cat.desc}
                  </p>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE PROMPTCRAFT */}
      <section className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#121633] tracking-tight">
              Why Choose PromptCraft?
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#54607E]">
              A professional prompt tool built for creators, developers and everyday users.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WHY_CHOOSE.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.32, delay: idx * 0.05 }}
                  className="bg-white/95 rounded-2xl p-5 border border-indigo-100/90 shadow-xs flex items-start gap-4"
                >
                  <div className={`w-11 h-11 rounded-2xl ${item.bg} ${item.color} flex items-center justify-center shrink-0`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#121633]">{item.title}</h3>
                    <p className="mt-1 text-xs sm:text-sm text-[#5B6785] leading-relaxed">{item.desc}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED STARTER TEMPLATES */}
      <section className="py-12 sm:py-16 border-t border-indigo-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121633]">
                Featured Starter Templates
              </h2>
              <p className="mt-1.5 text-sm text-[#54607E]">
                Launch any curated blueprint directly inside Prompt Studio and customize every parameter.
              </p>
            </div>
            <Link
              to="/templates"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6D28D9] hover:text-[#4F46E5] whitespace-nowrap"
            >
              Browse All Templates
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredTemplates.map((tpl) => {
              const cat = categories.find((c) => c.id === tpl.categoryId);
              return (
                <div
                  key={tpl.id}
                  className="pc-card-interactive bg-white rounded-2xl p-5 border border-indigo-100/90 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-2.5">
                      <span className="font-semibold text-[#6D28D9] bg-[#F3EEFF] px-2.5 py-0.5 rounded-md">
                        {cat?.name || tpl.categoryId}
                      </span>
                      <span className="text-[#6C7893] tabular-nums">{tpl.usageCount} uses</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#121633] mb-1.5">
                      {tpl.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#54607E] leading-relaxed line-clamp-2">
                      {tpl.summary}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-indigo-50 flex items-center justify-between gap-3">
                    <Link
                      to={`/templates/${tpl.slug}`}
                      className="text-xs font-semibold text-[#54607E] hover:text-[#121633]"
                    >
                      View details
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) continueAsGuest();
                        navigate(`/studio/${tpl.categoryId}?template=${tpl.slug}`);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-[#EFE9FF] hover:bg-[#6D28D9] text-[#5B21B6] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Use Template
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* BOTTOM WORKSPACE CTA BANNER */}
      <section className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="pc-banner-gradient rounded-3xl p-8 sm:p-12 text-white relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 w-72 h-72 rounded-full bg-cyan-400/20 blur-3xl"
            />
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Ready to craft better AI prompts?
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-indigo-100 leading-relaxed">
                  Start immediately in Guest Mode or sign in with Google or GitHub to save prompts, organize folders, and keep your full generation history in sync.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleStartFree}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#4C1D95] hover:bg-indigo-50 text-sm font-bold shadow-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Open Prompt Studio
                  <ArrowRight className="w-4 h-4" />
                </button>
                {!user && (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/35 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Sign In Free
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
