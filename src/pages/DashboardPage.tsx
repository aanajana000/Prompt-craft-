import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Clock,
  HardDrive,
  Send,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { AssistantOrb } from '../components/AssistantOrb';
import { CategoryIcon } from '../components/CategoryIcon';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import { formatRelativeTime, listSavedPrompts } from '../lib/firestoreService';
import { getGuestPrompts } from '../lib/guestStorage';
import type { SavedPrompt } from '../types/promptcraft';

export function DashboardPage() {
  const { user, profile, openLoginPrompt } = useAuth();
  const { templates, categories } = useCatalog();
  const navigate = useNavigate();

  const [quickIdea, setQuickIdea] = useState('');
  const [quickCat, setQuickCat] = useState('image');
  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  const guestDrafts = getGuestPrompts();

  useEffect(() => {
    let active = true;
    if (!user) {
      setSavedPrompts([]);
      return;
    }
    setLoadingSaved(true);
    listSavedPrompts(user.uid)
      .then((list) => {
        if (active) setSavedPrompts(list.slice(0, 6));
      })
      .catch(() => {
        // Handled cleanly
      })
      .finally(() => {
        if (active) setLoadingSaved(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const idea = quickIdea.trim();
    navigate(idea ? `/studio/${quickCat}?idea=${encodeURIComponent(idea)}` : `/studio/${quickCat}`);
  };

  const firstName = profile?.displayName?.split(' ')[0] || user?.displayName?.split(' ')[0] || 'Creator';
  const featuredTemplates = templates.filter((t) => t.featured).slice(0, 6);

  const shortcutCards = [
    {
      title: 'Write & Create',
      desc: 'Scripts, articles, marketing copy, and structured storytelling.',
      icon: 'PenTool',
      accent: 'purple',
      to: '/studio/writing',
    },
    {
      title: 'Image Prompts',
      desc: 'Photography, cinema frames, 3D rendering, and logo direction.',
      icon: 'Image',
      accent: 'violet',
      to: '/studio/image',
    },
    {
      title: 'Video Prompts',
      desc: 'Camera movement, subject choreography, lighting, and audio cues.',
      icon: 'Film',
      accent: 'blue',
      to: '/studio/video',
    },
    {
      title: 'Coding Prompts',
      desc: 'Full-stack architecture, API specs, bug fixes, and code reviews.',
      icon: 'Code2',
      accent: 'indigo',
      to: '/studio/coding',
    },
    {
      title: 'Analyze & Plan',
      desc: 'Business plans, market research, KPI decks, and automation.',
      icon: 'Briefcase',
      accent: 'cyan',
      to: '/studio/business',
    },
    {
      title: 'Build Ideas',
      desc: 'Custom persona briefs, AI agent instructions, and game loops.',
      icon: 'SlidersHorizontal',
      accent: 'violet',
      to: '/studio/custom',
    },
  ];

  return (
    <AppShell
      title="Dashboard"
      subtitle={user ? 'Cloud-synced prompt engineering workspace' : 'Guest Mode workspace (local browser drafts)'}
    >
      <div className="space-y-8">
        {/* Guest Notice Banner */}
        {!user && (
          <div className="pc-surface rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-indigo-200/80">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#EFE9FF] text-[#6D28D9] flex items-center justify-center shrink-0">
                <HardDrive className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-[#0F172A]">
                  You are exploring in Guest Mode
                </h2>
                <p className="text-xs text-[#4E5A74] mt-0.5 leading-relaxed">
                  All public prompt generators, templates, and TXT/Markdown exports work freely. Sign in with Google anytime to unlock Cloud Saved Prompts, Folders, History, and Favorites — and import your local drafts automatically.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openLoginPrompt()}
              className="px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Continue with Google
            </button>
          </div>
        )}

        {/* Centerpiece Hero Panel — Reference Dashboard Aesthetic */}
        <section className="pc-surface-elevated rounded-3xl px-5 py-9 sm:px-10 sm:py-12 flex flex-col items-center text-center">
          <AssistantOrb size="md" className="mb-5" />

          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A]">
            Hello, <span className="pc-gradient-text">{firstName}</span>
          </h2>
          <p className="font-display text-xl sm:text-2xl font-semibold text-[#0F172A] mt-1">
            What can we create today?
          </p>
          <p className="text-sm text-[#6C7893] mt-2 max-w-lg">
            Start with a quick idea below or select a structured studio category to build clear, high-precision prompts.
          </p>

          {/* Prompt Creation Input */}
          <form
            onSubmit={handleQuickSubmit}
            className="w-full max-w-2xl mt-7 bg-white rounded-2xl border border-indigo-200/90 shadow-sm p-3 text-left"
          >
            <input
              type="text"
              value={quickIdea}
              onChange={(e) => setQuickIdea(e.target.value)}
              placeholder="Enter your core subject, scene, coding task, or article topic..."
              className="w-full px-3 py-2.5 text-sm text-[#0F172A] placeholder:text-[#6C7893] focus:outline-none"
            />
            <div className="mt-2 pt-2.5 border-t border-indigo-50 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {['image', 'video', 'coding', 'writing', 'business', 'custom'].map((slug) => {
                  const cat = categories.find((c) => c.slug === slug);
                  return (
                    <button
                      key={slug}
                      type="button"
                      onClick={() => setQuickCat(slug)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        quickCat === slug
                          ? 'bg-[#EFE9FF] text-[#5B21B6] font-semibold'
                          : 'bg-[#F8F7FF] text-[#4E5A74] hover:bg-[#EFE9FF]/60'
                      }`}
                    >
                      {cat?.name.replace('AI ', '').replace(' Prompts', '') || slug}
                    </button>
                  );
                })}
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Build Prompt
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>

          {/* 6 Feature Shortcut Cards */}
          <div className="w-full max-w-4xl mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-left">
            {shortcutCards.map((card) => (
              <Link
                key={card.title}
                to={card.to}
                className="group bg-white/95 hover:bg-white rounded-2xl p-4 border border-indigo-100/90 hover:border-indigo-200 shadow-xs flex items-center justify-between gap-3 transition-all"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <CategoryIcon icon={card.icon} accent={card.accent} />
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-bold text-[#0F172A] group-hover:text-[#6D28D9] transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-xs text-[#6C7893] mt-0.5 line-clamp-2">{card.desc}</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#6C7893] group-hover:text-[#6D28D9] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>

        {/* Recent Saved / Local Prompts */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                {user ? 'Recent Saved Prompts' : 'Local Browser Drafts'}
              </h2>
              <p className="text-xs text-[#6C7893]">
                {user
                  ? 'Synced securely to your Google account in Cloud Firestore.'
                  : 'Stored temporarily in this browser.'}
              </p>
            </div>
            {user ? (
              <Link to="/my-prompts" className="text-xs font-semibold text-[#6D28D9] hover:underline">
                View all saved
              </Link>
            ) : (
              <Link to="/files" className="text-xs font-semibold text-[#6D28D9] hover:underline">
                Manage drafts
              </Link>
            )}
          </div>

          {user ? (
            loadingSaved ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="pc-surface rounded-2xl p-5 h-32 animate-pulse bg-white/60" />
                ))}
              </div>
            ) : savedPrompts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedPrompts.map((p) => (
                  <div key={p.id} className="pc-surface rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6C7893] mb-1.5">
                        <span className="font-semibold text-[#6D28D9] capitalize">{p.categoryId}</span>
                        <span className="flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          {formatRelativeTime(p.updatedAt)}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-[#0F172A] truncate">{p.title}</h3>
                      <p className="mt-1.5 text-xs text-[#4E5A74] line-clamp-2">{p.promptText}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-indigo-50 flex items-center justify-between text-xs">
                      <span className="text-[#6C7893] tabular-nums">{p.wordCount || 0} words</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/studio/${p.categoryId}`, { state: { preloadPrompt: p } })}
                        className="font-semibold text-[#6D28D9] hover:underline cursor-pointer"
                      >
                        Open in Studio
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="pc-surface rounded-2xl p-8 text-center">
                <Bookmark className="w-7 h-7 text-[#6D28D9] mx-auto mb-2 opacity-80" />
                <p className="font-display text-sm font-bold text-[#0F172A]">No saved prompts yet</p>
                <p className="text-xs text-[#6C7893] mt-1 mb-4">
                  Generate your first structured prompt in the Studio and click Save to build your cloud library.
                </p>
                <Link
                  to="/studio/image"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold"
                >
                  Create First Prompt
                </Link>
              </div>
            )
          ) : guestDrafts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {guestDrafts.slice(0, 3).map((d) => (
                <div key={d.id} className="pc-surface rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#6D28D9] capitalize mb-1">{d.categoryId}</div>
                    <h3 className="font-display text-sm font-bold text-[#0F172A] truncate">{d.title}</h3>
                    <p className="mt-1.5 text-xs text-[#4E5A74] line-clamp-2">{d.promptText}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-indigo-50 flex items-center justify-between text-xs">
                    <span className="text-[#6C7893]">Local storage</span>
                    <button
                      type="button"
                      onClick={() => navigate(`/studio/${d.categoryId}`, { state: { preloadPrompt: d } })}
                      className="font-semibold text-[#6D28D9] hover:underline cursor-pointer"
                    >
                      Edit draft
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="pc-surface rounded-2xl p-7 text-center">
              <p className="text-sm font-semibold text-[#0F172A]">No local drafts saved yet</p>
              <p className="text-xs text-[#6C7893] mt-1">
                Start creating in any Studio category to automatically keep local drafts here.
              </p>
            </div>
          )}
        </section>

        {/* Featured Templates */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">Featured Templates</h2>
            <Link to="/templates" className="text-xs font-semibold text-[#6D28D9] hover:underline">
              Browse all templates
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredTemplates.map((tpl) => (
              <div key={tpl.id} className="pc-surface rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-[#6C7893] mb-1.5">
                    <span className="font-semibold text-[#6D28D9] capitalize">{tpl.categoryId}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="tabular-nums">{tpl.usageCount} uses</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">{tpl.title}</h3>
                  <p className="mt-1 text-xs text-[#4E5A74] line-clamp-2">{tpl.summary}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-indigo-50 flex items-center justify-between">
                  <Link
                    to={`/templates/${tpl.slug}`}
                    className="text-xs font-medium text-[#4E5A74] hover:text-[#0F172A]"
                  >
                    Preview
                  </Link>
                  <button
                    type="button"
                    onClick={() => navigate(`/studio/${tpl.categoryId}?template=${tpl.slug}`)}
                    className="px-3 py-1.5 rounded-lg bg-[#EFE9FF] hover:bg-[#6D28D9] text-[#5B21B6] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Use Template
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
