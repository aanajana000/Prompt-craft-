import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { GlobalAuthModals } from './components/AuthModals';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/LoadingScreen';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CatalogProvider } from './contexts/CatalogContext';
import {
  AdminAnalyticsPage,
  AdminAuditLogsPage,
  AdminCategoriesPage,
  AdminOverviewPage,
  AdminRolesPage,
  AdminSettingsPage,
  AdminSubcategoriesPage,
  AdminTemplateFieldsPage,
  AdminTemplatesPage,
  AdminUsersPage,
} from './pages/AdminPages';
import { DashboardPage } from './pages/DashboardPage';
import { ExplorePage } from './pages/ExplorePage';
import { AboutPage, HelpPage } from './pages/InfoPages';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { StudioPage } from './pages/StudioPage';
import { TemplateDetailPage, TemplatesPage } from './pages/TemplatesPage';
import { TermsConditionsPage } from './pages/TermsConditionsPage';
import { ToolsPage } from './pages/ToolsPage';
import {
  FavoritesPage,
  FilesPage,
  FoldersPage,
  HistoryPage,
  MyPromptsPage,
  ProfilePage,
  SettingsPage,
} from './pages/WorkspacePages';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function AppRoutes() {
  const { redirectLoading, activeAuthProvider } = useAuth();

  if (redirectLoading) {
    return (
      <LoadingScreen
        message={
          activeAuthProvider === 'github'
            ? 'Completing GitHub sign-in...'
            : 'Loading your workspace...'
        }
      />
    );
  }

  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/tools" element={<ToolsPage />} />
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/templates/:slug" element={<TemplateDetailPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsConditionsPage />} />
        <Route path="/terms-and-conditions" element={<TermsConditionsPage />} />

        {/* Dedicated Prompt Generator Pages */}
        <Route path="/image-prompts" element={<StudioPage presetCategory="image" />} />
        <Route path="/video-prompts" element={<StudioPage presetCategory="video" />} />
        <Route path="/coding-prompts" element={<StudioPage presetCategory="coding" />} />
        <Route path="/writing-prompts" element={<StudioPage presetCategory="writing" />} />
        <Route path="/business-prompts" element={<StudioPage presetCategory="business" />} />
        <Route path="/education-prompts" element={<StudioPage presetCategory="education" />} />
        <Route path="/research-prompts" element={<StudioPage presetCategory="research" />} />
        <Route path="/music-prompts" element={<StudioPage presetCategory="audio" />} />
        <Route path="/game-prompts" element={<StudioPage presetCategory="game" />} />

        {/* User & Studio Routes */}
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/studio" element={<StudioPage />} />
        <Route path="/studio/:category" element={<StudioPage />} />
        <Route path="/my-prompts" element={<MyPromptsPage mode="my-prompts" />} />
        <Route path="/saved" element={<MyPromptsPage mode="saved" />} />
        <Route path="/saved-prompts" element={<MyPromptsPage mode="saved" />} />
        <Route path="/folders" element={<FoldersPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/files" element={<FilesPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminOverviewPage />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/categories" element={<AdminCategoriesPage />} />
        <Route path="/admin/subcategories" element={<AdminSubcategoriesPage />} />
        <Route path="/admin/templates" element={<AdminTemplatesPage />} />
        <Route path="/admin/template-fields" element={<AdminTemplateFieldsPage />} />
        <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
        <Route path="/admin/roles" element={<AdminRolesPage />} />
        <Route path="/admin/settings" element={<AdminSettingsPage />} />
        <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <GlobalAuthModals />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CatalogProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </CatalogProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
