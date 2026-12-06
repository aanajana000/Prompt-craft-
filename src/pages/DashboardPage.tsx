import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Calendar,
  Clock,
  FileCheck2,
  FolderOpen,
  HardDrive,
  Heart,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { CategoryIcon } from '../components/CategoryIcon';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import {
  formatRelativeTime,
  listFavorites,
  listFolders,
  listHistory,
  listSavedPrompts,
} from '../lib/firestoreService';
import { getGuestGenerationMetrics, getGuestPrompts } from '../lib/guestStorage';
import type {
  FavoriteItem,
  PromptFolder,
  PromptHistoryEntry,
  SavedPrompt,
} from '../types/promptcraft';

const QUICK_CREATE_TOOLS = [
  { label: 'Image', icon: 'Image', accent: 'blue', to: '/image-prompts' },
  { label: 'Video', icon: 'Film', accent: 'pink', to: '/video-prompts' },
  { label: 'Coding', icon: 'Code2', accent: 'cyan', to: '/coding-prompts' },
  { label: 'Writing', icon: 'PenTool', accent: 'purple', to: '/writing-prompts' },
  { label: 'Business', icon: 'Briefcase', accent: 'amber', to: '/business-prompts' },
  { label: 'Education', icon: 'GraduationCap', accent: 'indigo', to: '/education-prompts' },
  { label: 'Research', icon: 'Search', accent: 'violet', to: '/research-prompts' },
  { label: 'Music', icon: 'Music', accent: 'orange', to: '/music-prompts' },
  { label: 'Game Dev', icon: 'Gamepad2', accent: 'emerald', to: '/game-prompts' },
];

export function DashboardPage() {
  const { user, profile, openLoginPrompt } = useAuth();
  const { templates } = useCatalog();
  const navigate = useNavigate();

  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>([]);
  const [folders, setFolders] = useState<PromptFolder[]>([]);
  const [history, setHistory] = useState<PromptHistoryEntry[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loadingStats, setLoadingStats] = useState(false);

  const guestDrafts = getGuestPrompts();
  const guestMetrics = getGuestGenerationMetrics();

  useEffect(() => {
    let active = true;
    if (!user) {
      setSavedPrompts([]);
      setFolders([]);
      setHistory([]);
      setFavorites([]);
      setLoadingStats(false);
      return;
    }

    setLoadingStats(true);
    Promise.all([
      listSavedPrompts(user.uid).catch(() => [] as SavedPrompt[]),
      listFolders(user.uid).catch(() => [] as PromptFolder[]),
      listHistory(user.uid).catch(() => [] as PromptHistoryEntry[]),
      listFavorites(user.uid).catch(() => [] as FavoriteItem[]),
    ])
      .then(([savedList, folderList, historyList, favoriteList]) => {
        if (!active) return;
        setSavedPrompts(savedList);
        setFolders(folderList);
        setHistory(historyList);
        setFavorites(favoriteList);
      })
      .finally(() => {
        if (active) setLoadingStats(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const displayName =
    profile?.displayName || user?.displayName || 'Creator';
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  // Strictly real data counts — never fabricated
  const statCards = [
    {
      label: 'My Prompts',
      value: user ? savedPrompts.length : guestDrafts.length,
      icon: FileCheck2,
      iconBg: 'bg-[#EEF2FF] text-[#4F46E5]',
      to: user ? '/my-prompts' : '/files',
    },
    {
      label: 'Saved',
      value: user ? savedPrompts.length : guestDrafts.length,
      icon: Bookmark,
      iconBg: 'bg-[#FEF3C7] text-[#D97706]',
      to: user ? '/saved' : '/files',
    },
    {
      label: 'Folders',
      value: user ? folders.length : 0,
      icon: FolderOpen,
      iconBg: 'bg-[#E0F2FE] text-[#2563EB]',
      to: '/folders',
    },
    {
      label: 'Generations',
      value: user ? history.length : guestMetrics.total,
      icon: Zap,
      iconBg: 'bg-[#F3EEFF] text-[#7C3AED]',
      to: user ? '/history' : '/studio',
    },
  ];

  const featuredTemplates = templates.filter((t) => t.featured).slice(0, 6);

  return (
    <AppShell showTopSearch>
      <div className="space-y-6">
        {/* Welcome Header + Today Date Card */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121633] flex items-center gap-2 flex-wrap">
              <span>Welcome back, {displayName}</span>
              {user && (
                <BadgeCheck
                  className="w-6 h-6 text-[#4F46E5] shrink-0"
                  aria-label="Authenticated account"
                />
              )}
            </h1>
            <p className="mt-1 text-sm text-[#54607E]">
              Turn your ideas into powerful AI prompts.
            </p>
          </div>

          <div className="inline-flex items-center gap-3 self-start sm:self-center px-4 py-2.5 rounded-2xl bg-white border border-indigo-100/90 shadow-xs">
            <div className="w-9 h-9 rounded-xl bg-[#F3EEFF] text-[#6D28D9] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#6C7893] leading-none">Today</p>
              <p className="text-sm font-bold text-[#121633] mt-1 tabular-nums leading-none">
                {todayFormatted}
              </p>
            </div>
          </div>
        </div>

        {/* Guest Mode Notice Banner */}
        {!user && (
          <div className="bg-white/95 rounded-2xl p-4 sm:p-5 border border-indigo-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F3EEFF] text-[#6D28D9] flex items-center justify-center shrink-0">
                <HardDrive className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-[#121633]">
                  Guest Mode Active
                </h2>
                <p className="text-xs text-[#54607E] mt-0.5 leading-relaxed">
                  All prompt generators, templates, and exports work freely. Sign in with Google or GitHub anytime to sync prompts, folders, favorites, and history to the cloud.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openLoginPrompt()}
              className="px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In Free
            </button>
          </div>
        )}

        {/* 4 Real KPI Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.button
                key={stat.label}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.04 }}
                onClick={() => navigate(stat.to)}
                className="pc-card-interactive bg-white rounded-2xl p-4 sm:p-5 border border-indigo-100/90 flex items-center gap-3.5 text-left cursor-pointer"
              >
                <div className={`w-11 h-11 rounded-2xl ${stat.iconBg} flex items-center justify-center shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#6C7893] truncate">{stat.label}</p>
                  {loadingStats ? (
                    <div className="mt-1.5 h-6 w-12 rounded-md bg-indigo-100/70 animate-pulse" />
                  ) : (
                    <p className="font-display text-2xl font-extrabold text-[#121633] tabular-nums leading-tight mt-0.5">
                      {stat.value}
                    </p>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Glowing Purple-Indigo Prompt Studio Focal Banner */}
        <section className="pc-banner-gradient rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-16 w-72 h-72 rounded-full bg-cyan-300/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/3 -bottom-20 w-80 h-60 rounded-full bg-fuchsia-400/25 blur-3xl"
          />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-2.5">
              <div className="inline-flex items-center gap-2 text-lg sm:text-2xl font-display font-extrabold tracking-tight">
                <Sparkles className="w-5 h-5 text-cyan-200 shrink-0" />
                <span>Prompt Studio</span>
              </div>
              <p className="text-sm sm:text-base text-indigo-100/95 max-w-md leading-relaxed">
                Create professional prompts with advanced options, styles and AI platform support.
              </p>
            </div>

            {/* Stylized Glowing Laptop Visual + CTA */}
            <div className="lg:col-span-6 flex flex-col sm:flex-row items-center justify-end gap-5">
              <div
                aria-hidden="true"
                className="hidden sm:flex flex-col items-center select-none"
              >
                <div
                  className="w-36 h-24 rounded-xl border-2 border-indigo-200/60 bg-gradient-to-br from-[#312E81] via-[#5B21B6] to-[#4F46E5] shadow-[0_14px_34px_rgba(15,10,55,0.45)] flex items-center justify-center relative overflow-hidden"
                  style={{ transform: 'perspective(500px) rotateY(-12deg) rotateX(4deg)' }}
                >
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#A78BFA] to-[#6366F1] border border-white/50 shadow-lg flex items-center justify-center">
                    <span className="font-display font-extrabold text-xl text-white">P.</span>
                  </div>
                </div>
                <div className="w-44 h-2.5 rounded-b-xl bg-gradient-to-r from-indigo-200/80 via-white/90 to-indigo-200/80 shadow-md -mt-0.5" />
              </div>

              <button
                type="button"
                onClick={() => navigate('/studio')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:from-[#8B5CF6] hover:to-[#4F46E5] border border-white/35 text-white text-sm font-bold shadow-[0_10px_28px_rgba(18,12,68,0.45)] transition-all cursor-pointer whitespace-nowrap"
              >
                Create New Prompt
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Quick Create 9-Category Strip */}
        <section className="bg-white/95 rounded-3xl p-5 sm:p-6 border border-indigo-100/90 shadow-xs">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[#121633] flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#7C3AED]" />
              <span>Quick Create</span>
            </h2>
            <Link
              to="/tools"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#6D28D9] hover:text-[#4F46E5] transition-colors"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
            {QUICK_CREATE_TOOLS.map((tool) => (
              <Link
                key={tool.label}
                to={tool.to}
                className="group pc-card-interactive bg-[#FAF9FF] hover:bg-white rounded-2xl p-3 border border-indigo-100/80 flex flex-col items-center justify-center gap-2 text-center"
              >
                <CategoryIcon icon={tool.icon} accent={tool.accent} size="md" />
                <span className="text-xs font-semibold text-[#121633] group-hover:text-[#6D28D9] transition-colors truncate w-full">
                  {tool.label}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent Prompts & Favorite Prompts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recent Prompts */}
          <section className="lg:col-span-7 bg-white/95 rounded-3xl p-5 sm:p-6 border border-indigo-100/90 shadow-xs">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[#121633]">
                  {user ? 'Recent Prompts' : 'Local Browser Drafts'}
                </h2>
                <p className="text-xs text-[#6C7893]">
                  {user
                    ? 'Your latest prompts saved in your cloud workspace.'
                    : 'Drafts stored locally in this browser.'}
                </p>
              </div>
              <Link
                to={user ? '/my-prompts' : '/files'}
                className="text-xs font-semibold text-[#6D28D9] hover:underline whitespace-nowrap"
              >
                View all
              </Link>
            </div>

            {user ? (
              loadingStats ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-20 rounded-2xl bg-indigo-50/70 animate-pulse" />
                  ))}
                </div>
              ) : savedPrompts.length > 0 ? (
                <div className="space-y-3">
                  {savedPrompts.slice(0, 4).map((p) => (
                    <div
                      key={p.id}
                      className="p-4 rounded-2xl bg-[#FAF9FF] hover:bg-[#F4F1FF] border border-indigo-100/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-[#6C7893] mb-1">
                          <span className="font-semibold text-[#6D28D9] capitalize">{p.categoryId}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3 h-3" />
                            {formatRelativeTime(p.updatedAt)}
                          </span>
                        </div>
                        <h3 className="font-display text-sm font-bold text-[#121633] truncate">{p.title}</h3>
                        <p className="text-xs text-[#54607E] line-clamp-1 mt-0.5">{p.promptText}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/studio/${p.categoryId}`, { state: { preloadPrompt: p } })}
                        className="px-3.5 py-1.5 rounded-xl bg-white border border-indigo-200 hover:border-[#6D28D9] text-xs font-semibold text-[#5B21B6] shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        Open
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl bg-[#FAF9FF] border border-dashed border-indigo-200 p-8 text-center">
                  <Bookmark className="w-7 h-7 text-[#6D28D9] mx-auto mb-2 opacity-80" />
                  <p className="font-display text-sm font-bold text-[#121633]">No saved prompts yet</p>
                  <p className="text-xs text-[#6C7893] mt-1 mb-4">
                    Create a prompt in Prompt Studio and click Save to build your library.
                  </p>
                  <Link
                    to="/studio"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold"
                  >
                    Create First Prompt
                  </Link>
                </div>
              )
            ) : guestDrafts.length > 0 ? (
              <div className="space-y-3">
                {guestDrafts.slice(0, 4).map((d) => (
                  <div
                    key={d.id}
                    className="p-4 rounded-2xl bg-[#FAF9FF] border border-indigo-100/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-[#6D28D9] capitalize">{d.categoryId}</span>
                      <h3 className="font-display text-sm font-bold text-[#121633] truncate">{d.title}</h3>
                      <p className="text-xs text-[#54607E] line-clamp-1 mt-0.5">{d.promptText}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/studio/${d.categoryId}`, { state: { preloadPrompt: d } })}
                      className="px-3.5 py-1.5 rounded-xl bg-white border border-indigo-200 text-xs font-semibold text-[#5B21B6] shrink-0 cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-[#FAF9FF] border border-dashed border-indigo-200 p-8 text-center">
                <p className="font-display text-sm font-bold text-[#121633]">No local drafts yet</p>
                <p className="text-xs text-[#6C7893] mt-1 mb-4">
                  Pick any Quick Create category above to start drafting immediately.
                </p>
                <Link
                  to="/studio"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold"
                >
                  Open Prompt Studio
                </Link>
              </div>
            )}
          </section>

          {/* Favorite Prompts */}
          <section className="lg:col-span-5 bg-white/95 rounded-3xl p-5 sm:p-6 border border-indigo-100/90 shadow-xs">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[#121633]">
                  Favorite Prompts
                </h2>
                <p className="text-xs text-[#6C7893]">Pinned prompts and templates for quick reuse.</p>
              </div>
              {user && (
                <Link to="/favorites" className="text-xs font-semibold text-[#6D28D9] hover:underline">
                  Manage
                </Link>
              )}
            </div>

            {user ? (
              loadingStats ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-16 rounded-2xl bg-indigo-50/70 animate-pulse" />
                  ))}
                </div>
              ) : favorites.length > 0 ? (
                <div className="space-y-2.5">
                  {favorites.slice(0, 5).map((fav) => {
                    const matchedTpl =
                      fav.itemType === 'template' ? templates.find((t) => t.id === fav.itemId) : null;
                    return (
                      <div
                        key={fav.id}
                        className="p-3.5 rounded-2xl bg-[#FAF9FF] border border-indigo-100/80 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                            <Heart className="w-4 h-4 fill-current" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#121633] truncate">{fav.title}</p>
                            <p className="text-[11px] text-[#6C7893] capitalize">
                              {fav.itemType}
                              {fav.categoryId ? ` · ${fav.categoryId}` : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (matchedTpl) {
                              navigate(`/studio/${matchedTpl.categoryId}?template=${matchedTpl.slug}`);
                            } else {
                              navigate('/my-prompts');
                            }
                          }}
                          className="text-xs font-semibold text-[#6D28D9] hover:underline shrink-0 cursor-pointer"
                        >
                          Open
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl bg-[#FAF9FF] border border-dashed border-indigo-200 p-7 text-center">
                  <Heart className="w-7 h-7 text-rose-400 mx-auto mb-2" />
                  <p className="font-display text-sm font-bold text-[#121633]">No favorites pinned</p>
                  <p className="text-xs text-[#6C7893] mt-1">
                    Tap the heart icon on any saved prompt or template to pin it here.
                  </p>
                </div>
              )
            ) : (
              <div className="rounded-2xl bg-[#FAF9FF] border border-dashed border-indigo-200 p-7 text-center">
                <Heart className="w-7 h-7 text-[#6D28D9] mx-auto mb-2 opacity-75" />
                <p className="font-display text-sm font-bold text-[#121633]">Sync favorites across devices</p>
                <p className="text-xs text-[#6C7893] mt-1 mb-4">
                  Sign in with Google or GitHub to bookmark your most-used prompts and templates.
                </p>
                <button
                  type="button"
                  onClick={() => openLoginPrompt()}
                  className="px-4 py-2 rounded-xl bg-[#EFE9FF] hover:bg-[#6D28D9] text-[#5B21B6] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Sign In Free
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Recently Used / Featured Templates */}
        <section className="bg-white/95 rounded-3xl p-5 sm:p-6 border border-indigo-100/90 shadow-xs">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#121633]">
                Recommended Templates
              </h2>
              <p className="text-xs text-[#6C7893]">
                Jump straight into Prompt Studio with pre-structured parameters.
              </p>
            </div>
            <Link to="/templates" className="text-xs font-semibold text-[#6D28D9] hover:underline">
              Browse all templates
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="pc-card-interactive bg-[#FAF9FF] hover:bg-white rounded-2xl p-4 border border-indigo-100/80 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6C7893] mb-1.5">
                    <span className="font-semibold text-[#6D28D9] capitalize">{tpl.categoryId}</span>
                    <span className="tabular-nums">{tpl.usageCount} uses</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#121633]">{tpl.title}</h3>
                  <p className="mt-1 text-xs text-[#54607E] line-clamp-2">{tpl.summary}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-indigo-100/60 flex items-center justify-between">
                  <Link
                    to={`/templates/${tpl.slug}`}
                    className="text-xs font-medium text-[#54607E] hover:text-[#121633]"
                  >
                    Preview
                  </Link>
                  <button
                    type="button"
                    onClick={() => navigate(`/studio/${tpl.categoryId}?template=${tpl.slug}`)}
                    className="px-3 py-1.5 rounded-xl bg-[#EFE9FF] hover:bg-[#6D28D9] text-[#5B21B6] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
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
