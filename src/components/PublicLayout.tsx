import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Search, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import { BrandMark } from './BrandMark';

interface PublicLayoutProps {
  children: React.ReactNode;
  headerVariant?: 'dark-hero' | 'light';
}

export function PublicLayout({ children, headerVariant = 'light' }: PublicLayoutProps) {
  const { user, isAdmin } = useAuth();
  const { siteSettings, categories, templates } = useCatalog();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isDarkHero = headerVariant === 'dark-hero';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Templates', to: '/templates' },
    { label: 'Tools', to: '/tools' },
    { label: 'Explore', to: '/explore' },
    { label: 'About', to: '/about' },
  ];

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        categories: categories.slice(0, 4),
        templates: templates.slice(0, 4),
      };
    }
    return {
      categories: categories
        .filter((c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
        .slice(0, 4),
      templates: templates
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.summary.toLowerCase().includes(q) ||
            (t.tags || []).some((tag) => tag.toLowerCase().includes(q))
        )
        .slice(0, 5),
    };
  }, [searchQuery, categories, templates]);

  const headerClasses = isDarkHero
    ? scrolled
      ? 'fixed top-0 inset-x-0 z-40 bg-[#0B0B26]/92 backdrop-blur-xl border-b border-indigo-400/15 shadow-lg shadow-[#060618]/40 transition-all duration-200'
      : 'fixed top-0 inset-x-0 z-40 bg-transparent border-b border-white/[0.06] transition-all duration-200'
    : 'sticky top-0 z-40 bg-white/88 backdrop-blur-xl border-b border-indigo-100/90 shadow-[0_2px_16px_rgba(67,56,202,0.04)]';

  return (
    <div className="min-h-screen pc-ambient-bg flex flex-col">
      {siteSettings.announcement && (
        <div className="relative z-50 bg-gradient-to-r from-[#2E1065] via-[#4C1D95] to-[#312E81] text-white text-xs text-center py-2 px-4">
          {siteSettings.announcement}
        </div>
      )}

      <header className={headerClasses}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[70px] flex items-center justify-between gap-4">
          <Link
            to="/"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] rounded-xl shrink-0"
          >
            <BrandMark size="md" theme={isDarkHero ? 'dark' : 'light'} />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Main navigation">
            {navLinks.map((item) => {
              const active =
                location.pathname === item.to ||
                (item.to === '/tools' && location.pathname.endsWith('-prompts'));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 transition-colors ${
                    isDarkHero
                      ? active
                        ? 'text-white font-semibold'
                        : 'text-[#CBD0EE] hover:text-white'
                      : active
                      ? 'text-[#6D28D9] font-semibold'
                      : 'text-[#4E5A74] hover:text-[#6D28D9]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search prompts and templates"
              title="Search (Ctrl+K)"
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isDarkHero
                  ? 'text-[#CBD0EE] hover:text-white hover:bg-white/10'
                  : 'text-[#4E5A74] hover:text-[#6D28D9] hover:bg-indigo-50'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            {user ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className={`px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isDarkHero
                        ? 'text-amber-200 border border-amber-400/35 bg-amber-400/10 hover:bg-amber-400/20'
                        : 'text-[#4E5A74] hover:text-[#6D28D9]'
                    }`}
                  >
                    Admin
                  </Link>
                )}
                <Link
                  to="/dashboard"
                  className="px-4 py-2 rounded-xl pc-gradient-cta text-white text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-all ${
                    isDarkHero
                      ? 'border border-indigo-300/30 bg-white/[0.06] text-white hover:bg-white/[0.12]'
                      : 'border border-indigo-200 text-[#0F172A] hover:bg-indigo-50/70'
                  }`}
                >
                  Login
                </Link>
                <Link
                  to="/studio"
                  className="px-4 py-2 rounded-xl pc-gradient-cta text-white text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isDarkHero
                  ? 'text-white hover:bg-white/10'
                  : 'text-[#0F172A] hover:bg-indigo-50'
              }`}
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isDarkHero
                  ? 'text-white hover:bg-white/10'
                  : 'text-[#0F172A] hover:bg-indigo-50'
              }`}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Animated Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className={`md:hidden border-t px-4 py-4 space-y-1.5 shadow-xl ${
                isDarkHero
                  ? 'border-indigo-400/15 bg-[#0D0D2B]/98 backdrop-blur-xl text-white'
                  : 'border-indigo-100 bg-white/98 backdrop-blur-xl text-[#0F172A]'
              }`}
            >
              {navLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isDarkHero
                      ? 'text-[#D6DBF5] hover:bg-white/10 hover:text-white'
                      : 'text-[#0F172A] hover:bg-[#F3EEFF] hover:text-[#6D28D9]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <div
                className={`pt-3 mt-2 border-t flex flex-col gap-2 ${
                  isDarkHero ? 'border-white/10' : 'border-indigo-100'
                }`}
              >
                {user ? (
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold"
                  >
                    Open Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className={`w-full text-center px-4 py-2.5 rounded-xl border text-sm font-semibold ${
                        isDarkHero
                          ? 'border-indigo-300/30 text-white hover:bg-white/10'
                          : 'border-indigo-200 text-[#0F172A]'
                      }`}
                    >
                      Login
                    </Link>
                    <Link
                      to="/studio"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full text-center px-4 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold"
                    >
                      Get Started Free
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-indigo-100/90 bg-white/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 pb-8 border-b border-indigo-100/80">
            <div className="sm:col-span-2">
              <BrandMark size="md" />
              <p className="mt-3.5 text-sm text-[#4E5A74] max-w-sm leading-relaxed">
                PromptCraft is a free AI Prompt Studio built to help creators, engineers, researchers, and teams build structured prompts across every platform.
              </p>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A] mb-3">Generators</h3>
              <ul className="space-y-2 text-sm text-[#4E5A74]">
                <li><Link to="/image-prompts" className="hover:text-[#6D28D9] transition-colors">Image Prompts</Link></li>
                <li><Link to="/video-prompts" className="hover:text-[#6D28D9] transition-colors">Video Prompts</Link></li>
                <li><Link to="/coding-prompts" className="hover:text-[#6D28D9] transition-colors">Coding Prompts</Link></li>
                <li><Link to="/writing-prompts" className="hover:text-[#6D28D9] transition-colors">Writing Prompts</Link></li>
                <li><Link to="/tools" className="hover:text-[#6D28D9] transition-colors">All Prompt Tools</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A] mb-3">Workspace</h3>
              <ul className="space-y-2 text-sm text-[#4E5A74]">
                <li><Link to="/dashboard" className="hover:text-[#6D28D9] transition-colors">Dashboard</Link></li>
                <li><Link to="/studio" className="hover:text-[#6D28D9] transition-colors">Prompt Studio</Link></li>
                <li><Link to="/templates" className="hover:text-[#6D28D9] transition-colors">Templates</Link></li>
                <li><Link to="/explore" className="hover:text-[#6D28D9] transition-colors">Explore</Link></li>
                <li><Link to="/login" className="hover:text-[#6D28D9] transition-colors">Sign In</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A] mb-3">Legal & Help</h3>
              <ul className="space-y-2 text-sm text-[#4E5A74]">
                <li><Link to="/about" className="hover:text-[#6D28D9] transition-colors">About PromptCraft</Link></li>
                <li><Link to="/help" className="hover:text-[#6D28D9] transition-colors">Help & Guide</Link></li>
                <li><Link to="/privacy" className="hover:text-[#6D28D9] transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-[#6D28D9] transition-colors">Terms & Conditions</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6C7893]">
            <span>© {new Date().getFullYear()} PromptCraft. Free for everyone.</span>
            <span>Structured Template-Based Prompt Generation Engine</span>
          </div>
        </div>
      </footer>

      {/* Public Quick Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] bg-[#0B0B24]/55 backdrop-blur-sm p-4"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -8 }}
              transition={{ duration: 0.16 }}
              className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-xl w-full overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 px-5 py-4 border-b border-indigo-100">
                <Search className="w-5 h-5 text-[#6D28D9] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search prompt categories, templates, or tools..."
                  className="flex-1 text-sm text-[#0F172A] placeholder:text-[#6C7893] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  aria-label="Close search"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
                {searchResults.categories.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-[#6C7893] px-2 mb-2">Prompt Categories</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {searchResults.categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            navigate(`/studio/${cat.slug}`);
                          }}
                          className="text-left p-3 rounded-xl hover:bg-[#F5F2FF] border border-transparent hover:border-indigo-100 transition-colors cursor-pointer"
                        >
                          <p className="text-sm font-semibold text-[#0F172A]">{cat.name}</p>
                          <p className="text-xs text-[#6C7893] line-clamp-1">{cat.description}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.templates.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-[#6C7893] px-2 mb-2">Templates</p>
                    <div className="space-y-1">
                      {searchResults.templates.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            navigate(`/templates/${tpl.slug}`);
                          }}
                          className="w-full text-left p-3 rounded-xl hover:bg-[#F5F2FF] transition-colors cursor-pointer flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0F172A] truncate">{tpl.title}</p>
                            <p className="text-xs text-[#6C7893] truncate">{tpl.summary}</p>
                          </div>
                          <span className="text-xs text-[#6D28D9] font-semibold shrink-0">Open</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.categories.length === 0 && searchResults.templates.length === 0 && (
                  <p className="text-center text-sm text-[#6C7893] py-8">
                    No matching results for &ldquo;{searchQuery}&rdquo;.
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
