import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BadgeCheck,
  Bookmark,
  ChevronDown,
  ChevronRight,
  Clock,
  Crown,
  FileCheck2,
  FolderOpen,
  Heart,
  HelpCircle,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  PenSquare,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  User as UserIcon,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import { BrandMark } from './BrandMark';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  showTopSearch?: boolean;
}

const TOOL_LINKS = [
  { label: 'Image Prompt Generator', to: '/image-prompts' },
  { label: 'Video Prompt Generator', to: '/video-prompts' },
  { label: 'Coding Prompt Generator', to: '/coding-prompts' },
  { label: 'Writing Prompt Generator', to: '/writing-prompts' },
  { label: 'Business Prompt Generator', to: '/business-prompts' },
  { label: 'Education Prompt Generator', to: '/education-prompts' },
  { label: 'Research Prompt Generator', to: '/research-prompts' },
  { label: 'Music Prompt Generator', to: '/music-prompts' },
  { label: 'Game Dev Prompt Generator', to: '/game-prompts' },
];

export function AppShell({
  children,
  title,
  subtitle,
  breadcrumbs,
  actions,
  showTopSearch = false,
}: AppShellProps) {
  const { user, profile, isAdmin, openLoginPrompt, logout } = useAuth();
  const { templates, categories } = useCatalog();
  const location = useLocation();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toolsExpanded, setToolsExpanded] = useState(
    location.pathname === '/tools' || location.pathname.endsWith('-prompts')
  );
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global keyboard shortcut Cmd/Ctrl + K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setDrawerOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        tools: TOOL_LINKS.slice(0, 4),
        templates: templates.slice(0, 4),
        categories: categories.slice(0, 4),
      };
    }
    return {
      tools: TOOL_LINKS.filter((t) => t.label.toLowerCase().includes(q)).slice(0, 5),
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

  const primaryNavItems = [
    { label: 'Dashboard', to: '/dashboard', icon: Home, requiresAuth: false },
    { label: 'Prompt Studio', to: '/studio', icon: PenSquare, requiresAuth: false },
    { label: 'Templates', to: '/templates', icon: LayoutGrid, requiresAuth: false },
    { label: 'My Prompts', to: '/my-prompts', icon: FileCheck2, requiresAuth: true },
    { label: 'Saved', to: '/saved', icon: Bookmark, requiresAuth: true },
    { label: 'Favorites', to: '/favorites', icon: Heart, requiresAuth: true },
    { label: 'History', to: '/history', icon: Clock, requiresAuth: true },
    { label: 'Folders', to: '/folders', icon: FolderOpen, requiresAuth: true },
  ];

  const accountNavItems = [
    { label: 'Profile', to: '/profile', icon: UserIcon, requiresAuth: true },
    { label: 'Settings', to: '/settings', icon: Settings, requiresAuth: true },
  ];

  const handleNav = (to: string, label: string, requiresAuth: boolean) => {
    setDrawerOpen(false);
    if (requiresAuth && !user) {
      openLoginPrompt(
        `Sign in with Google or GitHub to access ${label} and sync your prompts securely in the cloud.`
      );
      return;
    }
    navigate(to);
  };

  const isRouteActive = (to: string) => {
    if (to === '/studio') {
      return location.pathname === '/studio' || location.pathname.startsWith('/studio/');
    }
    if (to === '/saved') {
      return location.pathname === '/saved' || location.pathname === '/saved-prompts';
    }
    return location.pathname === to;
  };

  const displayName = profile?.displayName || user?.displayName || 'Guest Creator';
  const accountBadgeLabel = user
    ? isAdmin
      ? 'Administrator'
      : 'Free Account'
    : 'Guest Mode';

  const SidebarContent = (
    <div className="flex flex-col h-full pc-sidebar-bg text-white border-r border-indigo-400/10 select-none">
      {/* Brand Logo */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between">
        <Link
          to="/"
          onClick={() => setDrawerOpen(false)}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] rounded-xl"
        >
          <BrandMark size="md" theme="dark" />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#B8BFE4] hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Close navigation sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1" aria-label="Workspace navigation">
        {primaryNavItems.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item.to);
          return (
            <button
              key={item.to}
              type="button"
              onClick={() => handleNav(item.to, item.label, item.requiresAuth)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#5B52F0] text-white font-semibold shadow-[0_6px_18px_rgba(124,58,237,0.42)]'
                  : 'text-[#C6CBEB] hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-white' : 'text-[#8F98CA]'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.requiresAuth && !user && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white/10 text-[#C6CBEB]">
                  Sign in
                </span>
              )}
            </button>
          );
        })}

        <div className="my-2.5 border-t border-white/[0.08]" />

        {/* Collapsible Tools Dropdown */}
        <div>
          <button
            type="button"
            onClick={() => setToolsExpanded((v) => !v)}
            aria-expanded={toolsExpanded}
            className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
              location.pathname === '/tools' || location.pathname.endsWith('-prompts')
                ? 'bg-white/[0.09] text-white font-semibold'
                : 'text-[#C6CBEB] hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Wrench className="w-[18px] h-[18px] shrink-0 text-[#8F98CA]" />
              <span className="truncate">Tools</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#8F98CA] transition-transform duration-200 ${
                toolsExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {toolsExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="overflow-hidden"
              >
                <div className="mt-1 ml-4 pl-3 border-l border-indigo-400/20 space-y-0.5 py-1">
                  <Link
                    to="/tools"
                    onClick={() => setDrawerOpen(false)}
                    className={`block px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      location.pathname === '/tools'
                        ? 'text-white bg-white/10 font-semibold'
                        : 'text-[#AEB5DC] hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    All Generators
                  </Link>
                  {TOOL_LINKS.map((tool) => {
                    const active = location.pathname === tool.to;
                    return (
                      <Link
                        key={tool.to}
                        to={tool.to}
                        onClick={() => setDrawerOpen(false)}
                        className={`block px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors truncate ${
                          active
                            ? 'text-white bg-[#7C3AED]/40 font-semibold'
                            : 'text-[#AEB5DC] hover:text-white hover:bg-white/[0.05]'
                        }`}
                      >
                        {tool.label.replace(' Prompt Generator', '')}
                      </Link>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Account Links */}
        {accountNavItems.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item.to);
          return (
            <button
              key={item.to}
              type="button"
              onClick={() => handleNav(item.to, item.label, item.requiresAuth)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#5B52F0] text-white font-semibold shadow-[0_6px_18px_rgba(124,58,237,0.42)]'
                  : 'text-[#C6CBEB] hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-white' : 'text-[#8F98CA]'}`} />
                <span className="truncate">{item.label}</span>
              </span>
            </button>
          );
        })}

        {/* Local Drafts Shortcut */}
        <Link
          to="/files"
          onClick={() => setDrawerOpen(false)}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
            location.pathname === '/files'
              ? 'bg-gradient-to-r from-[#7C3AED] to-[#5B52F0] text-white font-semibold shadow-[0_6px_18px_rgba(124,58,237,0.42)]'
              : 'text-[#C6CBEB] hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <SlidersHorizontal className="w-[18px] h-[18px] shrink-0 text-[#8F98CA]" />
          <span className="truncate">Drafts & Exports</span>
        </Link>
      </nav>

      {/* Sidebar Footer: Admin Panel (Admins Only) + Guest / Logout */}
      <div className="p-3.5 border-t border-white/[0.08] space-y-2.5">
        {isAdmin && (
          <Link
            to="/admin"
            onClick={() => setDrawerOpen(false)}
            className={`w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
              location.pathname.startsWith('/admin')
                ? 'border-amber-300 bg-amber-400/20 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.22)]'
                : 'border-amber-400/55 bg-amber-400/[0.08] text-amber-200 hover:bg-amber-400/[0.15]'
            }`}
          >
            <Crown className="w-4 h-4 text-amber-300 shrink-0" />
            <span>Admin Panel</span>
          </Link>
        )}

        {user ? (
          <button
            type="button"
            onClick={() => void logout().then(() => navigate('/'))}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium text-[#B8BFE4] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        ) : (
          <div className="p-3 rounded-2xl bg-white/[0.05] border border-indigo-300/15">
            <p className="text-xs font-semibold text-white mb-1">Guest Mode</p>
            <p className="text-[11px] text-[#B8BFE4] leading-relaxed mb-2.5">
              Sign in with Google or GitHub to sync prompts across devices.
            </p>
            <button
              type="button"
              onClick={() => openLoginPrompt()}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In Free
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen pc-ambient-bg flex">
      {/* Desktop Dark Vertical Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Animated Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation drawer"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-[#07071A]/60 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl"
            >
              {SidebarContent}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Light Top Workspace Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/88 backdrop-blur-xl border-b border-indigo-100/90 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-[#0F172A] hover:bg-indigo-50 cursor-pointer shrink-0"
              aria-label="Open sidebar navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            {showTopSearch ? (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex-1 max-w-md flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-[#F7F6FF] border border-indigo-100/90 hover:border-indigo-200 text-sm text-[#6C7893] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Search className="w-4 h-4 text-[#7C3AED] shrink-0" />
                  <span className="truncate text-xs sm:text-sm">Search prompts, templates, or tools...</span>
                </span>
                <kbd className="hidden sm:inline-block font-mono text-[11px] font-medium px-2 py-0.5 rounded-md bg-white border border-indigo-100 text-[#4E5A74] shrink-0">
                  Ctrl + K
                </kbd>
              </button>
            ) : breadcrumbs && breadcrumbs.length > 0 ? (
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0 overflow-hidden">
                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={`${crumb.label}-${idx}`}>
                      {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />}
                      {crumb.to && !isLast ? (
                        <Link
                          to={crumb.to}
                          className="text-[#4E5A74] hover:text-[#6D28D9] font-medium truncate transition-colors"
                        >
                          {crumb.label}
                        </Link>
                      ) : (
                        <span className="font-display font-bold text-[#0F172A] truncate">
                          {crumb.label}
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
            ) : (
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
            )}
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            {!showTopSearch && (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="p-2 rounded-xl text-[#4E5A74] hover:bg-indigo-50 hover:text-[#6D28D9] transition-colors cursor-pointer"
                aria-label="Global search"
                title="Search (Ctrl+K)"
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            {actions}

            <Link
              to="/help"
              className="hidden sm:inline-flex p-2 rounded-xl text-[#4E5A74] hover:bg-indigo-50 hover:text-[#6D28D9] transition-colors"
              aria-label="Help and guide"
              title="Help & Guide"
            >
              <HelpCircle className="w-4 h-4" />
            </Link>

            {/* User Profile Pill / Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-2xl bg-[#F8F7FF] hover:bg-[#F1EEFF] border border-indigo-100/90 transition-colors cursor-pointer"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
              >
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-indigo-200 shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#4F46E5] text-white flex items-center justify-center shrink-0">
                    <UserIcon className="w-4 h-4" />
                  </div>
                )}
                <div className="hidden sm:block text-left min-w-0 max-w-[140px]">
                  <p className="text-xs font-bold text-[#0F172A] truncate flex items-center gap-1">
                    <span className="truncate">{displayName}</span>
                    {user && <BadgeCheck className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />}
                  </p>
                  <p className="text-[11px] font-medium text-[#6C7893] truncate">
                    {accountBadgeLabel}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#6C7893] hidden sm:block shrink-0" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    role="menu"
                    className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-indigo-100 shadow-xl py-2 z-50"
                  >
                    <div className="px-3.5 py-2 border-b border-indigo-50">
                      <p className="text-xs font-bold text-[#0F172A] truncate">{displayName}</p>
                      <p className="text-[11px] text-[#6C7893] truncate">
                        {user ? profile?.email || user.email || 'Private email account' : 'Local browser session'}
                      </p>
                    </div>
                    {user ? (
                      <>
                        <Link
                          to="/profile"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F5F2FF]"
                        >
                          <UserIcon className="w-3.5 h-3.5 text-[#6D28D9]" />
                          Profile
                        </Link>
                        <Link
                          to="/settings"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F5F2FF]"
                        >
                          <Settings className="w-3.5 h-3.5 text-[#6D28D9]" />
                          Settings
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setProfileMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F5F2FF]"
                          >
                            <Shield className="w-3.5 h-3.5 text-amber-500" />
                            Admin Panel
                          </Link>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          openLoginPrompt();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-[#6D28D9] hover:bg-[#F5F2FF] cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        Sign in with Google / GitHub
                      </button>
                    )}
                    <div className="my-1 border-t border-indigo-50" />
                    <Link
                      to="/privacy"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block px-3.5 py-1.5 text-xs text-[#6C7893] hover:text-[#6D28D9] hover:bg-[#F5F2FF]"
                    >
                      Privacy Policy
                    </Link>
                    <Link
                      to="/terms"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block px-3.5 py-1.5 text-xs text-[#6C7893] hover:text-[#6D28D9] hover:bg-[#F5F2FF]"
                    >
                      Terms & Conditions
                    </Link>
                    {user && (
                      <>
                        <div className="my-1 border-t border-indigo-50" />
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            void logout().then(() => navigate('/'));
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pc-page-enter">
          {children}
        </main>
      </div>

      {/* Global Search Modal */}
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
                  placeholder="Search templates, generators, or categories..."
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
                {searchResults.tools.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-[#6C7893] px-2 mb-2">Prompt Generators</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {searchResults.tools.map((tool) => (
                        <button
                          key={tool.to}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            navigate(tool.to);
                          }}
                          className="text-left p-2.5 rounded-xl hover:bg-[#F5F2FF] border border-transparent hover:border-indigo-100 transition-colors cursor-pointer"
                        >
                          <p className="text-sm font-semibold text-[#0F172A]">{tool.label}</p>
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

                {searchResults.tools.length === 0 &&
                  searchResults.categories.length === 0 &&
                  searchResults.templates.length === 0 && (
                    <p className="text-center text-sm text-[#6C7893] py-8">
                      No matching templates, categories, or tools found for &ldquo;{searchQuery}&rdquo;.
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
