import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Check,
  Heart,
  Search,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import { generatePrompt } from '../engine/promptEngine';
import { listFavorites, toggleFavoriteItem } from '../lib/firestoreService';

export function TemplatesPage() {
  const { user, isGuest, openLoginPrompt } = useAuth();
  const { categories, subcategories, templates } = useCatalog();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'featured' | 'newest'>('popular');
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) {
      setFavoriteIds(new Set());
      return;
    }
    listFavorites(user.uid)
      .then((favs) => {
        setFavoriteIds(new Set(favs.filter((f) => f.itemType === 'template').map((f) => f.itemId)));
      })
      .catch(() => {});
  }, [user]);

  const availableSubs = useMemo(() => {
    if (selectedCategory === 'all') return [];
    return subcategories.filter((s) => s.categoryId === selectedCategory && s.enabled);
  }, [subcategories, selectedCategory]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = templates
      .filter((t) => t.published)
      .filter((t) => selectedCategory === 'all' || t.categoryId === selectedCategory)
      .filter((t) => selectedSubcategory === 'all' || t.subcategoryId === selectedSubcategory)
      .filter((t) => {
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.summary.toLowerCase().includes(q) ||
          (t.tags || []).some((tag) => tag.toLowerCase().includes(q))
        );
      });

    if (sortBy === 'featured') {
      return [...list].sort((a, b) => Number(b.featured) - Number(a.featured) || b.usageCount - a.usageCount);
    }
    if (sortBy === 'newest') {
      return [...list].reverse();
    }
    return [...list].sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0));
  }, [templates, selectedCategory, selectedSubcategory, search, sortBy]);

  const handleFavorite = async (tplId: string, title: string, categoryId: string) => {
    if (!user) {
      openLoginPrompt('Sign in with Google to favorite templates and access them across devices.');
      return;
    }
    const isFav = favoriteIds.has(tplId);
    const nextState = await toggleFavoriteItem(
      user.uid,
      { itemType: 'template', itemId: tplId, title, categoryId },
      isFav
    );
    setFavoriteIds((prev) => {
      const copy = new Set(prev);
      if (nextState) copy.add(tplId);
      else copy.delete(tplId);
      return copy;
    });
  };

  const content = (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
            Template Library
          </h1>
          <p className="mt-1 text-sm text-[#4E5A74]">
            Browse {filtered.length} professionally structured starter prompts ready to load into the Studio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['popular', 'featured', 'newest'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSortBy(mode)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer ${
                sortBy === mode
                  ? 'bg-[#EFE9FF] text-[#5B21B6]'
                  : 'bg-white border border-indigo-100 text-[#4E5A74] hover:text-[#0F172A]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="pc-surface rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#6C7893] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates by title, topic, or tag..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-indigo-200/80 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setSelectedSubcategory('all');
            }}
            className="w-full rounded-xl bg-white border border-indigo-200/80 px-3.5 py-2.5 text-sm text-[#0F172A]"
          >
            <option value="all">All Categories</option>
            {categories
              .filter((c) => c.enabled)
              .map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={selectedSubcategory}
            onChange={(e) => setSelectedSubcategory(e.target.value)}
            disabled={availableSubs.length === 0}
            className="w-full rounded-xl bg-white border border-indigo-200/80 px-3.5 py-2.5 text-sm text-[#0F172A] disabled:opacity-50"
          >
            <option value="all">All Subcategories</option>
            {availableSubs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Template Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((tpl) => {
            const cat = categories.find((c) => c.slug === tpl.categoryId);
            const isFav = favoriteIds.has(tpl.id);
            return (
              <div key={tpl.id} className="pc-surface rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="text-xs text-[#6C7893] truncate">
                      <span className="font-semibold text-[#6D28D9]">{cat?.name || tpl.categoryId}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="tabular-nums">{tpl.usageCount} uses</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleFavorite(tpl.id, tpl.title, tpl.categoryId)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isFav
                          ? 'text-rose-600 bg-rose-50'
                          : 'text-[#6C7893] hover:text-rose-600 hover:bg-rose-50'
                      }`}
                      aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <h2 className="font-display text-base font-bold text-[#0F172A] mb-1.5">
                    <Link to={`/templates/${tpl.slug}`} className="hover:text-[#6D28D9] transition-colors">
                      {tpl.title}
                    </Link>
                  </h2>
                  <p className="text-xs text-[#4E5A74] leading-relaxed line-clamp-3">
                    {tpl.summary}
                  </p>
                  {tpl.tags && tpl.tags.length > 0 && (
                    <p className="mt-3 text-[11px] text-[#6C7893] truncate">
                      {tpl.tags.join(' · ')}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-3.5 border-t border-indigo-50 flex items-center justify-between gap-3">
                  <Link
                    to={`/templates/${tpl.slug}`}
                    className="text-xs font-medium text-[#4E5A74] hover:text-[#0F172A]"
                  >
                    Inspect details
                  </Link>
                  <button
                    type="button"
                    onClick={() => navigate(`/studio/${tpl.categoryId}?template=${tpl.slug}`)}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#EFE9FF] hover:bg-[#6D28D9] text-[#5B21B6] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Use Template
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="pc-surface rounded-3xl p-10 text-center">
          <p className="font-display text-base font-bold text-[#0F172A]">No templates matched your filter</p>
          <p className="text-xs text-[#6C7893] mt-1 mb-4">Try clearing your search query or switching categories.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
              setSelectedSubcategory('all');
            }}
            className="px-4 py-2 rounded-xl bg-[#EFE9FF] text-[#5B21B6] text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );

  if (user || isGuest) {
    return (
      <AppShell title="Template Library" subtitle="Starter blueprints managed through PromptCraft">
        {content}
      </AppShell>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">{content}</div>
    </PublicLayout>
  );
}

export function TemplateDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, isGuest } = useAuth();
  const { templates, categories } = useCatalog();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const template = useMemo(
    () => templates.find((t) => t.slug === slug || t.id === slug),
    [templates, slug]
  );

  const previewResult = useMemo(() => {
    if (!template) return null;
    return generatePrompt({
      categoryId: template.categoryId,
      subcategoryId: template.subcategoryId,
      values: template.defaultValues || {},
    });
  }, [template]);

  const content = !template ? (
    <div className="pc-surface rounded-3xl p-10 text-center max-w-xl mx-auto">
      <h1 className="font-display text-xl font-bold text-[#0F172A] mb-2">Template not found</h1>
      <p className="text-sm text-[#4E5A74] mb-5">
        This template may have been unpublished or moved.
      </p>
      <Link to="/templates" className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold">
        Back to Template Library
      </Link>
    </div>
  ) : (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/templates"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Template Library
      </Link>

      <div className="pc-surface-elevated rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="text-xs text-[#6C7893] mb-2">
              <span className="font-semibold text-[#6D28D9]">
                {categories.find((c) => c.slug === template.categoryId)?.name || template.categoryId}
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">v{template.version || 1}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">{template.usageCount} uses</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              {template.title}
            </h1>
            <p className="mt-2 text-sm text-[#4E5A74] leading-relaxed">{template.summary}</p>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/studio/${template.categoryId}?template=${template.slug}`)}
            className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Use in Studio
          </button>
        </div>

        {/* Rendered Preview */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-sm font-bold text-[#0F172A]">
              Rendered Prompt Preview
            </h2>
            <button
              type="button"
              onClick={() => {
                if (!previewResult?.promptText) return;
                void navigator.clipboard.writeText(previewResult.promptText);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy preview'}
            </button>
          </div>
          <pre className="whitespace-pre-wrap rounded-2xl bg-[#FAF8FF] border border-indigo-100 p-4 text-xs sm:text-sm font-mono leading-relaxed text-[#0F172A]">
            {previewResult?.promptText || template.templateBody}
          </pre>
        </div>

        {/* Included Default Parameters */}
        {template.defaultValues && Object.keys(template.defaultValues).length > 0 && (
          <div>
            <h2 className="font-display text-sm font-bold text-[#0F172A] mb-3">
              Pre-Configured Field Values
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.entries(template.defaultValues).map(([key, val]) => (
                <div key={key} className="p-3.5 rounded-2xl bg-[#F8F7FF] border border-indigo-100/80">
                  <p className="text-[11px] font-semibold text-[#6D28D9] capitalize">
                    {key.replace(/([A-Z])/g, ' $1')}
                  </p>
                  <p className="text-xs text-[#0F172A] mt-1 leading-relaxed">{val}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (user || isGuest) {
    return (
      <AppShell title="Template Details" subtitle={template?.title}>
        {content}
      </AppShell>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">{content}</div>
    </PublicLayout>
  );
}
