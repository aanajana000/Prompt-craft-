import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GlobalAuthModals } from './components/AuthModals';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './contexts/AuthContext';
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
import { AboutPage, HelpPage, PrivacyPage, TermsPage } from './pages/InfoPages';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { StudioPage } from './pages/StudioPage';
import { TemplateDetailPage, TemplatesPage } from './pages/TemplatesPage';
import {
  FavoritesPage,
  FilesPage,
  FoldersPage,
  HistoryPage,
  MyPromptsPage,
  ProfilePage,
  SettingsPage,
} from './pages/WorkspacePages';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CatalogProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/templates" element={<TemplatesPage />} />
              <Route path="/templates/:slug" element={<TemplateDetailPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />

              {/* User & Studio Routes */}
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/studio" element={<StudioPage />} />
              <Route path="/studio/:category" element={<StudioPage />} />
              <Route path="/my-prompts" element={<MyPromptsPage />} />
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
          </BrowserRouter>
        </CatalogProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
