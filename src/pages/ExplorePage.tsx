import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { CategoryIcon } from '../components/CategoryIcon';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';

export function ExplorePage() {
  const { user, isGuest } = useAuth();
  const { categories, subcategories, templates } = useCatalog();
  const [queryText, setQueryText] = useState('');

  const filteredCategories = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return categories
      .filter((c) => c.enabled)
      .filter((c) => {
        if (!q) return true;
        const subs = subcategories.filter((s) => s.categoryId === c.slug);
        return (
          c.name.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          subs.some((s) => s.name.toLowerCase().includes(q))
        );
      });
  }, [categories, subcategories, queryText]);

  const content = (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
            Explore Prompt Categories
          </h1>
          <p className="mt-1.5 text-sm text-[#4E5A74]">
            Browse all {categories.filter((c) => c.enabled).length} domains and{' '}
            {subcategories.filter((s) => s.enabled).length} specialized workflows.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#6C7893] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Filter categories or subcategories..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-indigo-200/90 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredCategories.map((cat) => {
          const subs = subcategories.filter((s) => s.categoryId === cat.slug && s.enabled);
          const tplCount = templates.filter((t) => t.categoryId === cat.slug && t.published).length;

          return (
            <div key={cat.id} className="pc-surface rounded-3xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <CategoryIcon icon={cat.icon} accent={cat.accent} size="md" />
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0F172A]">{cat.name}</h2>
                      <p className="text-xs text-[#6C7893] tabular-nums">
                        {subs.length} subcategories · {tplCount} starter template{tplCount === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/studio/${cat.slug}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EFE9FF] text-[#5B21B6] hover:bg-[#6D28D9] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Open Studio
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <p className="text-xs sm:text-sm text-[#4E5A74] leading-relaxed mb-4">
                  {cat.description}
                </p>

                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[#4E5A74]">
                  {subs.slice(0, 8).map((sub) => (
                    <Link
                      key={sub.id}
                      to={`/studio/${cat.slug}`}
                      className="hover:text-[#6D28D9] underline-offset-2 hover:underline"
                    >
                      {sub.name}
                    </Link>
                  ))}
                  {subs.length > 8 && (
                    <span className="text-[#6C7893]">+{subs.length - 8} more</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredCategories.length === 0 && (
        <div className="pc-surface rounded-3xl p-10 text-center">
          <p className="font-display text-base font-bold text-[#0F172A]">No matching categories</p>
          <p className="text-xs text-[#6C7893] mt-1">Try searching for photography, coding, video, or scripts.</p>
        </div>
      )}
    </div>
  );

  if (user || isGuest) {
    return (
      <AppShell title="Explore" subtitle="Discover prompt domains and subcategories">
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
