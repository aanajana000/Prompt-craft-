import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import { BrandMark } from './BrandMark';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { user, isAdmin } = useAuth();
  const { siteSettings } = useCatalog();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Explore', to: '/explore' },
    { label: 'Templates', to: '/templates' },
    { label: 'Features', to: '/#features' },
    { label: 'About', to: '/about' },
  ];

  const handleNavClick = (to: string) => {
    setMobileMenuOpen(false);
    if (to === '/#features') {
      if (location.pathname === '/') {
        const el = document.getElementById('features');
        el?.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate('/');
        setTimeout(() => {
          document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      }
      return;
    }
    navigate(to);
  };

  return (
    <div className="min-h-screen pc-ambient-bg flex flex-col">
      {siteSettings.announcement && (
        <div className="bg-[#2E1065] text-white text-xs text-center py-2 px-4">
          {siteSettings.announcement}
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-indigo-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <Link to="/" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] rounded-lg">
            <BrandMark />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4E5A74]" aria-label="Main navigation">
            {navLinks.map((item) => {
              const active = location.pathname === item.to;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNavClick(item.to)}
                  className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#6D28D9] ${
                    active ? 'text-[#6D28D9] font-semibold' : ''
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            {user ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="text-sm font-medium text-[#4E5A74] hover:text-[#6D28D9] whitespace-nowrap shrink-0 transition-colors"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  to="/dashboard"
                  className="px-4 py-2 rounded-xl pc-gradient-cta text-white text-sm font-semibold whitespace-nowrap shrink-0 shadow-sm transition-all"
                >
                  Open Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-[#4E5A74] hover:text-[#0F172A] whitespace-nowrap shrink-0 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/studio"
                  className="px-4 py-2 rounded-xl pc-gradient-cta text-white text-sm font-semibold whitespace-nowrap shrink-0 shadow-sm transition-all"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl text-[#0F172A] hover:bg-indigo-50 transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-indigo-100 bg-white/95 backdrop-blur-md px-4 py-4 space-y-2 shadow-lg">
            {navLinks.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.to)}
                className="block w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#0F172A] hover:bg-[#F3EEFF] hover:text-[#6D28D9] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <div className="pt-3 mt-2 border-t border-indigo-100 flex flex-col gap-2">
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
                    className="w-full text-center px-4 py-2.5 rounded-xl border border-indigo-200 text-sm font-semibold text-[#0F172A]"
                  >
                    Login with Google
                  </Link>
                  <Link
                    to="/studio"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold"
                  >
                    Start Free as Guest
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-indigo-100/90 bg-white/75 backdrop-blur-md mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-indigo-100/70">
            <div className="md:col-span-2">
              <BrandMark />
              <p className="mt-3 text-sm text-[#4E5A74] max-w-md leading-relaxed">
                PromptCraft is a free, template-driven AI Prompt Studio built to help creators, engineers, and teams write structured, unambiguous prompts across every workflow.
              </p>
            </div>
            <div>
              <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-3">Studio</h3>
              <ul className="space-y-2 text-sm text-[#4E5A74]">
                <li><Link to="/studio/image" className="hover:text-[#6D28D9]">Image Prompts</Link></li>
                <li><Link to="/studio/video" className="hover:text-[#6D28D9]">Video Prompts</Link></li>
                <li><Link to="/studio/coding" className="hover:text-[#6D28D9]">Coding Prompts</Link></li>
                <li><Link to="/studio/writing" className="hover:text-[#6D28D9]">Writing & Content</Link></li>
                <li><Link to="/templates" className="hover:text-[#6D28D9]">Template Library</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-3">Resources</h3>
              <ul className="space-y-2 text-sm text-[#4E5A74]">
                <li><Link to="/about" className="hover:text-[#6D28D9]">About PromptCraft</Link></li>
                <li><Link to="/help" className="hover:text-[#6D28D9]">Help & Guide</Link></li>
                <li><Link to="/privacy" className="hover:text-[#6D28D9]">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-[#6D28D9]">Terms of Use</Link></li>
                <li><Link to="/login" className="hover:text-[#6D28D9]">Google Sign-In</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6C7893]">
            <span>© {new Date().getFullYear()} PromptCraft. Free for everyone.</span>
            <span>Deterministic Template-Based Prompt Generation Engine</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
