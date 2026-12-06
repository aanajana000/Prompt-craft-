import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ChevronRight,
  Clock,
  Compass,
  FileText,
  FolderOpen,
  Heart,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import { formatRelativeTime, listHistory } from '../lib/firestoreService';
import { getGuestPrompts } from '../lib/guestStorage';
import type { PromptHistoryEntry } from '../types/promptcraft';
import { BrandMark } from './BrandMark';

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function AppShell({ children, title, subtitle, actions }: AppShellProps) {
  const { user, profile, isAdmin, openLoginPrompt, logout } = useAuth();
  const { templates, categories } = useCatalog();
  const location = useLocation();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentHistory, setRecentHistory] = useState<PromptHistoryEntry[]>([]);

  useEffect(() => {
    let active = true;
    if (!user) {
      setRecentHistory([]);
      return;
    }
    listHistory(user.uid)
      .then((items) => {
        if (active) setRecentHistory(items.slice(0, 5));
      })
      .catch(() => {
        // Non-blocking sidebar recent activity
      });
    return () => {
      active = false;
    };
  }, [user, location.pathname]);

  // Global keyboard shortcut Cmd/Ctrl + K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const guestRecent = useMemo(() => getGuestPrompts().slice(0, 4), [location.pathname]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        templates: templates.slice(0, 4),
        categories: categories.slice(0, 4),
      };
    }
    return {
      templates: templates
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.summary.toLowerCase().includes(q) ||
            (t.tags || []).some((tag) => tag.toLowerCase().includes(q))
        )
        .slice(0, 6),
      categories: categories
        .filter((c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
        .slice(0, 4),
    };
  }, [searchQuery, templates, categories]);

  const navItems = [
    { label: 'Dashboard', to: '/dashboard', icon: Home, requiresAuth: false },
    { label: 'Prompt Studio', to: '/studio', icon: SlidersHorizontal, requiresAuth: false },
    { label: 'Explore', to: '/explore', icon: Compass, requiresAuth: false },
    { label: 'Library', to: '/templates', icon: LayoutGrid, requiresAuth: false },
    { label: 'My Prompts', to: '/my-prompts', icon: Bookmark, requiresAuth: true },
    { label: 'Folders', to: '/folders', icon: FolderOpen, requiresAuth: true },
    { label: 'Files & Drafts', to: '/files', icon: FileText, requiresAuth: false },
    { label: 'History', to: '/history', icon: Clock, requiresAuth: true },
    { label: 'Favorites', to: '/favorites', icon: Heart, requiresAuth: true },
  ];

  const handleNav = (item: (typeof navItems)[number]) => {
    setDrawerOpen(false);
    if (item.requiresAuth && !user) {
      openLoginPrompt(`Sign in with Google to access ${item.label} and sync your prompts securely in the cloud.`);
      return;
    }
    navigate(item.to);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white/82 backdrop-blur-xl border-r border-indigo-100/90">
      <div className="p-4 flex items-center justify-between">
        <Link to="/" onClick={() => setDrawerOpen(false)}>
          <BrandMark size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-indigo-50 cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-4 pb-3 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            setDrawerOpen(false);
            navigate('/studio');
          }}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl pc-deep-btn text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Prompt
        </button>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F6F4FF] border border-indigo-100 text-xs text-[#6C7893] hover:border-indigo-200 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 shrink-0" />
            Search prompts & templates...
          </span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-indigo-100 text-[#4E5A74]">
            ⌘K
          </kbd>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-1 space-y-0.5" aria-label="Workspace navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            location.pathname === item.to ||
            (item.to === '/studio' && location.pathname.startsWith('/studio'));
          return (
            <button
              key={item.to}
              type="button"
              onClick={() => handleNav(item)}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#EFE9FF] text-[#4C1D95] font-semibold'
                  : 'text-[#4E5A74] hover:bg-[#F7F5FF] hover:text-[#0F172A]'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#6D28D9]' : 'text-[#6C7893]'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.requiresAuth && !user && (
                <span className="text-[11px] text-[#6C7893]">Google</span>
              )}
            </button>
          );
        })}

        {isAdmin && (
          <div className="pt-2 mt-2 border-t border-indigo-100/80">
            <Link
              to="/admin"
              onClick={() => setDrawerOpen(false)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                location.pathname.startsWith('/admin')
                  ? 'bg-[#EFE9FF] text-[#4C1D95] font-semibold'
                  : 'text-[#4E5A74] hover:bg-[#F7F5FF] hover:text-[#0F172A]'
              }`}
            >
              <Shield className="w-4 h-4 text-[#6D28D9]" />
              Admin Panel
            </Link>
          </div>
        )}

        {/* Recent Activity */}
        <div className="pt-4 mt-3 border-t border-indigo-100/80 px-1">
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-xs font-semibold text-[#6C7893]">Recent Activity</span>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                if (user) navigate('/history');
                else navigate('/files');
              }}
              className="text-xs font-medium text-[#6D28D9] hover:underline cursor-pointer"
            >
              See all
            </button>
          </div>

          {user ? (
            recentHistory.length > 0 ? (
              <ul className="space-y-1">
                {recentHistory.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        navigate(`/studio/${item.categoryId}`, { state: { preloadPrompt: item } });
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F6F4FF] transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-medium text-[#0F172A] truncate">{item.title}</p>
                      <p className="text-[11px] text-[#6C7893] tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-2 text-xs text-[#6C7893]">No recent generations yet.</p>
            )
          ) : guestRecent.length > 0 ? (
            <ul className="space-y-1">
              {guestRecent.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate(`/studio/${item.categoryId}`, { state: { preloadPrompt: item } });
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F6F4FF] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-medium text-[#0F172A] truncate">{item.title}</p>
                    <p className="text-[11px] text-[#6C7893]">Local draft</p>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-2 text-xs text-[#6C7893]">Drafts saved locally appear here.</p>
          )}
        </div>
      </nav>

      {/* Bottom Profile / Guest Card */}
      <div className="p-3 border-t border-indigo-100/90">
        {user ? (
          <div className="space-y-1.5">
            <Link
              to="/profile"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-[#F8F7FF] border border-indigo-100 hover:border-indigo-200 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={profile?.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover shrink-0 border border-indigo-200"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#EFE9FF] text-[#6D28D9] flex items-center justify-center shrink-0">
                    <UserIcon className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A] truncate">
                    {profile?.displayName || user.displayName || 'User'}
                  </p>
                  <p className="text-[11px] text-[#6C7893] truncate">
                    {profile?.email || user.email || 'Private email'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#6C7893] shrink-0" />
            </Link>
            <div className="flex items-center gap-1.5">
              <Link
                to="/settings"
                onClick={() => setDrawerOpen(false)}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-medium text-[#4E5A74] hover:bg-[#F3EEFF] hover:text-[#6D28D9] transition-colors"
              >
                <Settings className="w-3.5 h-3.5" />
                Settings
              </Link>
              <button
                type="button"
                onClick={() => void logout().then(() => navigate('/'))}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-medium text-[#4E5A74] hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-[#F6F3FF] border border-indigo-100">
            <p className="text-xs font-semibold text-[#0F172A] mb-1">Guest Mode Active</p>
            <p className="text-[11px] text-[#4E5A74] leading-relaxed mb-2.5">
              Drafts live in this browser only and may clear if browser storage is reset.
            </p>
            <button
              type="button"
              onClick={() => openLoginPrompt()}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Continue with Google
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen pc-ambient-bg flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
        >
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">{SidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white/75 backdrop-blur-md border-b border-indigo-100/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-[#0F172A] hover:bg-indigo-50 cursor-pointer"
              aria-label="Open sidebar navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {title ? (
                <h1 className="font-display text-base sm:text-lg font-bold text-[#0F172A] truncate">
                  {title}
                </h1>
              ) : (
                <Link to="/dashboard" className="lg:hidden">
                  <BrandMark size="sm" />
                </Link>
              )}
              {subtitle && (
                <p className="hidden sm:block text-xs text-[#6C7893] truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 rounded-xl text-[#4E5A74] hover:bg-indigo-50 hover:text-[#6D28D9] transition-colors cursor-pointer"
              aria-label="Global search"
              title="Search (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
            </button>
            {actions}
            {!user && (
              <button
                type="button"
                onClick={() => openLoginPrompt()}
                className="px-3.5 py-1.5 rounded-xl pc-gradient-cta text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in with Google
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] bg-[#0F172A]/40 backdrop-blur-sm p-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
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
                placeholder="Search templates, categories, or workflows..."
                className="flex-1 text-sm text-[#0F172A] placeholder:text-[#6C7893] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
              {searchResults.categories.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#6C7893] px-2 mb-2">Categories</p>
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
                        <span className="text-xs text-[#6D28D9] font-medium shrink-0">Open</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.categories.length === 0 && searchResults.templates.length === 0 && (
                <p className="text-center text-sm text-[#6C7893] py-8">
                  No matching templates or categories found for &ldquo;{searchQuery}&rdquo;.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
