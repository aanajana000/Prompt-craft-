import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Code2,
  Film,
  Image,
  Layers,
  PenTool,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import { AssistantOrb } from '../components/AssistantOrb';
import { BrandMark } from '../components/BrandMark';
import { CategoryIcon } from '../components/CategoryIcon';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';

const FAQ_ITEMS = [
  {
    q: 'Is PromptCraft completely free to use?',
    a: 'Yes. Every prompt category, template, quality check, TXT/Markdown export, and cloud workspace feature is free for everyone with no subscriptions, credits, or paywalls.',
  },
  {
    q: 'Do I need an account to start generating prompts?',
    a: 'No. Guest Mode lets you use the Prompt Studio, browse public templates, run deterministic prompt improvements, copy, and download TXT or Markdown files immediately. Drafts stay in your browser local storage.',
  },
  {
    q: 'Does PromptCraft call an external AI model to generate prompts?',
    a: 'No. PromptCraft uses a transparent, deterministic template-based Prompt Generation Engine. It structures your inputs using category-specific composition rules and screens for missing parameters or contradictions.',
  },
  {
    q: 'What happens to my Guest prompts if I sign in with Google later?',
    a: 'After signing in with Google, PromptCraft detects local Guest prompts and offers a safe one-click cloud import that validates content, skips duplicates, and only clears local storage after cloud saving succeeds.',
  },
];

export function LandingPage() {
  const { user, continueAsGuest, openLoginPrompt } = useAuth();
  const { categories, templates } = useCatalog();
  const navigate = useNavigate();

  const [previewInput, setPreviewInput] = useState('');
  const [previewCategory, setPreviewCategory] = useState<'image' | 'video' | 'coding' | 'writing'>('image');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const featuredTemplates = templates.filter((t) => t.featured).slice(0, 6);

  const handleLaunchFromPreview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) continueAsGuest();
    const trimmed = previewInput.trim();
    navigate(
      trimmed
        ? `/studio/${previewCategory}?idea=${encodeURIComponent(trimmed)}`
        : `/studio/${previewCategory}`
    );
  };

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs sm:text-sm font-semibold tracking-[0.18em] text-[#4E5A74] mb-3">
            INTRODUCING PROMPTCRAFT
          </p>

          <h1
            className="font-display font-extrabold tracking-tight text-[#0F172A] mx-auto max-w-4xl leading-[1.06]"
            style={{ fontSize: 'clamp(2.5rem, 5.5vw, 4.5rem)', textWrap: 'balance' }}
          >
            Create Better <span className="pc-gradient-text">Prompts.</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-[#4E5A74] max-w-2xl mx-auto leading-relaxed">
            Your creative workspace to design powerful, structured prompts for every AI workflow. Free for everyone — start instantly as a guest or sync with Google.
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => {
                if (!user) continueAsGuest();
                navigate('/studio');
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl pc-gradient-cta text-white text-sm font-semibold shadow-md transition-all cursor-pointer whitespace-nowrap"
            >
              Start Creating
              <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              to="/templates"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/90 border border-indigo-200/80 text-sm font-semibold text-[#0F172A] hover:border-[#6D28D9]/40 hover:bg-white transition-all whitespace-nowrap"
            >
              Explore Templates
            </Link>
            {!user && (
              <button
                type="button"
                onClick={() => openLoginPrompt()}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-[#6D28D9] hover:bg-white/70 transition-colors cursor-pointer whitespace-nowrap"
              >
                Continue with Google
              </button>
            )}
          </div>

          {/* Quick Category Shortcut Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {[
              { label: 'Image Prompts', to: '/studio/image', icon: Image },
              { label: 'Video Prompts', to: '/studio/video', icon: Film },
              { label: 'Coding Prompts', to: '/studio/coding', icon: Code2 },
              { label: 'Creative Writing', to: '/studio/writing', icon: PenTool },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    if (!user) continueAsGuest();
                    navigate(item.to);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/80 hover:bg-white border border-indigo-100 text-sm font-medium text-[#0F172A] shadow-xs transition-all cursor-pointer whitespace-nowrap"
                >
                  <Icon className="w-4 h-4 text-[#6D28D9]" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Interactive Dashboard Preview Window — Inspired by Reference Layout */}
          <div className="mt-12 sm:mt-16 pc-surface-elevated rounded-3xl overflow-hidden text-left border border-indigo-200/70">
            {/* Window Top Chrome */}
            <div className="px-5 py-3 border-b border-indigo-100/80 bg-white/75 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#FF5F57]" />
                <span className="w-3 h-3 rounded-full bg-[#FEBC2E]" />
                <span className="w-3 h-3 rounded-full bg-[#28C840]" />
              </div>
              <div className="text-xs font-medium text-[#6C7893] hidden sm:block">
                PromptCraft Studio Workspace
              </div>
              <button
                type="button"
                onClick={() => navigate(user ? '/dashboard' : '/studio')}
                className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer whitespace-nowrap"
              >
                Launch Full Studio
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[480px]">
              {/* Preview Left Sidebar */}
              <div className="hidden lg:flex lg:col-span-3 flex-col justify-between p-4 bg-[#F9F7FF]/90 border-r border-indigo-100/80">
                <div className="space-y-4">
                  <BrandMark size="sm" />
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) continueAsGuest();
                      navigate('/studio');
                    }}
                    className="w-full py-2.5 px-3 rounded-xl pc-deep-btn text-white text-xs font-semibold cursor-pointer"
                  >
                    + New Prompt
                  </button>
                  <div className="space-y-1 text-xs font-medium text-[#4E5A74]">
                    {[
                      { name: 'Explore', to: '/explore' },
                      { name: 'Library', to: '/templates' },
                      { name: 'Files & Drafts', to: '/files' },
                      { name: 'History', to: '/history' },
                    ].map((link) => (
                      <Link
                        key={link.name}
                        to={link.to}
                        className="block px-3 py-2 rounded-lg hover:bg-white/90 hover:text-[#6D28D9] transition-colors"
                      >
                        {link.name}
                      </Link>
                    ))}
                  </div>
                  <div className="pt-3 border-t border-indigo-100">
                    <p className="text-[11px] font-semibold text-[#6C7893] px-2 mb-2">
                      Recent templates
                    </p>
                    <div className="space-y-1.5">
                      {featuredTemplates.slice(0, 3).map((tpl) => (
                        <Link
                          key={tpl.id}
                          to={`/templates/${tpl.slug}`}
                          className="block px-2.5 py-1.5 rounded-lg hover:bg-white/90 text-xs text-[#0F172A] truncate"
                        >
                          {tpl.title}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-indigo-100 text-xs">
                  <p className="font-semibold text-[#0F172A]">
                    {user ? user.displayName || 'Workspace Member' : 'Free Guest Studio'}
                  </p>
                  <p className="text-[11px] text-[#6C7893] truncate">
                    {user ? user.email || 'Private email account' : 'No sign-up required to start'}
                  </p>
                </div>
              </div>

              {/* Preview Main Canvas */}
              <div className="lg:col-span-9 p-6 sm:p-10 flex flex-col items-center justify-center bg-gradient-to-b from-white/70 via-[#FAF8FF]/85 to-[#F3F0FF]/80">
                <AssistantOrb size="md" className="mb-5" />

                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] text-center">
                  Hello, <span className="pc-gradient-text">{user?.displayName?.split(' ')[0] || 'Creator'}</span>
                </h2>
                <p className="font-display text-lg sm:text-xl font-semibold text-[#0F172A] text-center mt-0.5">
                  What prompt can we craft today?
                </p>
                <p className="text-sm text-[#6C7893] text-center mt-2 max-w-lg">
                  Describe your core idea below to jump directly into the structured Prompt Studio with tailored category parameters.
                </p>

                {/* Interactive Mini Composer */}
                <form
                  onSubmit={handleLaunchFromPreview}
                  className="w-full max-w-2xl mt-6 bg-white rounded-2xl border border-indigo-200/80 shadow-sm p-3"
                >
                  <input
                    type="text"
                    value={previewInput}
                    onChange={(e) => setPreviewInput(e.target.value)}
                    placeholder="Describe your image scene, video shot, app feature, or article topic..."
                    className="w-full px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#6C7893] focus:outline-none"
                  />
                  <div className="mt-2 pt-2 border-t border-indigo-50 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'image', label: 'Image' },
                          { id: 'video', label: 'Video' },
                          { id: 'coding', label: 'Coding' },
                          { id: 'writing', label: 'Writing' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPreviewCategory(tab.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            previewCategory === tab.id
                              ? 'bg-[#EFE9FF] text-[#5B21B6] font-semibold'
                              : 'bg-[#F8F7FF] text-[#4E5A74] hover:bg-[#EFE9FF]/60'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer"
                    >
                      Open Studio
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>

                {/* 4 Action Cards mirroring Reference Grid */}
                <div className="w-full max-w-2xl mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {[
                    {
                      title: 'Write & Create',
                      desc: 'YouTube scripts, SEO articles, storytelling, and marketing copy.',
                      icon: 'PenTool',
                      accent: 'purple',
                      to: '/studio/writing',
                    },
                    {
                      title: 'Image Prompts',
                      desc: 'Photorealism, cinema stills, product heroes, and brand logos.',
                      icon: 'Image',
                      accent: 'violet',
                      to: '/studio/image',
                    },
                    {
                      title: 'Video Prompts',
                      desc: 'Camera trajectories, lighting grades, audio cues, and continuity.',
                      icon: 'Film',
                      accent: 'blue',
                      to: '/studio/video',
                    },
                    {
                      title: 'Coding & Systems',
                      desc: 'Full-stack architecture, REST APIs, code reviews, and databases.',
                      icon: 'Code2',
                      accent: 'indigo',
                      to: '/studio/coding',
                    },
                  ].map((card) => (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => {
                        if (!user) continueAsGuest();
                        navigate(card.to);
                      }}
                      className="group bg-white/95 hover:bg-white rounded-2xl p-4 border border-indigo-100/90 hover:border-indigo-200 shadow-xs flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <CategoryIcon icon={card.icon} accent={card.accent} />
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-bold text-[#0F172A]">{card.title}</h3>
                          <p className="text-xs text-[#6C7893] mt-0.5 line-clamp-2">{card.desc}</p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#6C7893] group-hover:text-[#6D28D9] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 4-Card Core Value Row — Echoing Reference Bottom Strip */}
          <div id="features" className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
            {[
              {
                title: 'Smart Prompt Creation',
                desc: 'Dynamic forms with category-specific composition rules and section reordering.',
                icon: SlidersHorizontal,
                grad: 'from-[#7C3AED] to-[#6366F1]',
              },
              {
                title: 'Boost Productivity',
                desc: 'Reusable templates, instant variations, negative prompt presets, and TXT/Markdown export.',
                icon: Zap,
                grad: 'from-[#6366F1] to-[#3B82F6]',
              },
              {
                title: 'Better Results',
                desc: 'Built-in contradiction detection and deterministic quality checklists before you copy.',
                icon: CheckCircle2,
                grad: 'from-[#3B82F6] to-[#06B6D4]',
              },
              {
                title: "Build What's Next",
                desc: 'Organize saved prompts into cloud folders, track history, and manage libraries.',
                icon: Layers,
                grad: 'from-[#5B21B6] to-[#3B82F6]',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="pc-surface rounded-2xl p-5 flex items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-br ${item.grad} text-white flex items-center justify-center shrink-0 shadow-sm`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">{item.title}</h3>
                    <p className="text-xs text-[#4E5A74] mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 border-t border-indigo-100/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              How PromptCraft works
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#4E5A74]">
              A disciplined three-stage workflow that replaces guesswork with structured, repeatable prompt architecture.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01. Choose Category & Subcategory',
                body: 'Pick from 10 specialized domains — Image, Video, Coding, Writing, Business, Game Design, Audio, Education, AI Agents, or Custom — and narrow down to 75+ subcategories.',
              },
              {
                step: '02. Configure Structured Fields',
                body: 'Fill only the fields relevant to your goal. PromptCraft intelligently composes natural prose or Markdown sections while filtering out contradictions.',
              },
              {
                step: '03. Verify Quality, Export, or Sync',
                body: 'Review the deterministic quality checklist, generate 3 structural variations, copy or export TXT/Markdown, or save to Google-synced cloud folders.',
              },
            ].map((item) => (
              <div key={item.step} className="pc-surface rounded-2xl p-6">
                <h3 className="font-display text-base font-bold text-[#0F172A] mb-2">{item.step}</h3>
                <p className="text-sm text-[#4E5A74] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
                Popular prompt categories
              </h2>
              <p className="mt-1.5 text-sm text-[#4E5A74]">
                Every studio workspace comes with tailored parameters, presets, and negative prompt guidance.
              </p>
            </div>
            <Link to="/explore" className="text-sm font-semibold text-[#6D28D9] hover:underline whitespace-nowrap">
              Explore all categories
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                to={`/studio/${cat.slug}`}
                className="group pc-surface rounded-2xl p-5 hover:border-[#6D28D9]/35 transition-all flex items-start gap-4"
              >
                <CategoryIcon icon={cat.icon} accent={cat.accent} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#0F172A] group-hover:text-[#6D28D9] transition-colors">
                      {cat.name}
                    </h3>
                    <ArrowRight className="w-4 h-4 text-[#6C7893] group-hover:text-[#6D28D9] shrink-0" />
                  </div>
                  <p className="mt-1 text-xs text-[#4E5A74] leading-relaxed line-clamp-2">
                    {cat.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Templates */}
      <section className="py-16 border-t border-indigo-100/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
                Featured starter templates
              </h2>
              <p className="mt-1.5 text-sm text-[#4E5A74]">
                Open any blueprint directly in the Studio and customize every parameter in seconds.
              </p>
            </div>
            <Link to="/templates" className="text-sm font-semibold text-[#6D28D9] hover:underline whitespace-nowrap">
              Browse full library
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredTemplates.map((tpl) => {
              const cat = categories.find((c) => c.id === tpl.categoryId);
              return (
                <div key={tpl.id} className="pc-surface rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#6C7893] mb-2">
                      <span className="font-semibold text-[#6D28D9]">{cat?.name || tpl.categoryId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{tpl.usageCount} uses</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A] mb-1.5">
                      {tpl.title}
                    </h3>
                    <p className="text-xs text-[#4E5A74] leading-relaxed line-clamp-3">
                      {tpl.summary}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-indigo-50 flex items-center justify-between gap-3">
                    <Link
                      to={`/templates/${tpl.slug}`}
                      className="text-xs font-medium text-[#4E5A74] hover:text-[#0F172A]"
                    >
                      View details
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) continueAsGuest();
                        navigate(`/studio/${tpl.categoryId}?template=${tpl.slug}`);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#EFE9FF] hover:bg-[#6D28D9] text-[#5B21B6] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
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

      {/* Why PromptCraft + FAQ */}
      <section className="py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 pc-surface rounded-3xl p-7">
            <div className="w-11 h-11 rounded-xl bg-[#EFE9FF] text-[#6D28D9] flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0F172A] mb-3">
              Why PromptCraft?
            </h2>
            <p className="text-sm text-[#4E5A74] leading-relaxed mb-5">
              Built for transparency and reliability — no paywalls, no credit timers, and no black-box rewriting that alters your intent.
            </p>
            <ul className="space-y-3 text-sm text-[#0F172A]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                <span>Free for everyone with Guest Mode and optional Google Sign-In.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                <span>Deterministic template composition with side-by-side variations.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                <span>Private cloud folders, history, and JSON/Markdown/TXT export.</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-[#0F172A] mb-5">
              Frequently asked questions
            </h2>
            <div className="space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q} className="pc-surface rounded-2xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                      aria-expanded={open}
                    >
                      <span className="font-display text-sm sm:text-base font-semibold text-[#0F172A]">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#6D28D9] shrink-0 transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="px-5 pb-4 text-sm text-[#4E5A74] leading-relaxed border-t border-indigo-50 pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
