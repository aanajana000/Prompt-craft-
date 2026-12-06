import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Database,
  Edit3,
  FileCode2,
  FolderTree,
  History,
  LayoutGrid,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Shield,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import {
  adminDeleteCategory,
  adminDeleteField,
  adminDeleteSubcategory,
  adminDeleteTemplate,
  adminGetAnalyticsSummary,
  adminGrantRole,
  adminListAuditLogs,
  adminListRoles,
  adminListUsers,
  adminRevokeRole,
  adminSaveSiteSettings,
  adminSeedStarterCatalog,
  adminUpdateUserStatus,
  adminUpsertCategory,
  adminUpsertField,
  adminUpsertSubcategory,
  adminUpsertTemplate,
  formatTimestamp,
  slugify,
} from '../lib/firestoreService';
import { getGuestGenerationMetrics } from '../lib/guestStorage';
import type {
  AdminRole,
  AuditLog,
  FieldType,
  PromptCategory,
  PromptSubcategory,
  PromptTemplate,
  TemplateFieldConfig,
  UserProfile,
} from '../types/promptcraft';

const ADMIN_TABS = [
  { label: 'Overview', to: '/admin', icon: LayoutGrid },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Categories', to: '/admin/categories', icon: FolderTree },
  { label: 'Subcategories', to: '/admin/subcategories', icon: FolderTree },
  { label: 'Templates', to: '/admin/templates', icon: FileCode2 },
  { label: 'Template Fields', to: '/admin/template-fields', icon: SlidersHorizontal },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'Roles', to: '/admin/roles', icon: Shield },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
  { label: 'Audit Logs', to: '/admin/audit-logs', icon: Activity },
];

function AdminLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { user, isAdmin, authReady, openLoginPrompt } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return (
      <AppShell title="Admin Panel">
        <div className="pc-surface rounded-3xl p-10 text-center text-sm text-[#6C7893]">
          Verifying administrator authorization...
        </div>
      </AppShell>
    );
  }

  if (!user || !isAdmin) {
    return (
      <AppShell title="Restricted Admin Area">
        <div className="pc-surface-elevated rounded-3xl p-8 sm:p-10 max-w-lg mx-auto text-center mt-8">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">
            Administrator Authorization Required
          </h2>
          <p className="text-sm text-[#4E5A74] leading-relaxed mb-6">
            This route is protected by server-enforced Firestore Security Rules and trusted administrator role verification. Only authorized administrators can view or modify platform records.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!user && (
              <button
                type="button"
                onClick={() => openLoginPrompt('Sign in with an authorized administrator Google account.')}
                className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold cursor-pointer"
              >
                Sign in with Google
              </button>
            )}
            <Link
              to="/dashboard"
              className="px-5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm font-semibold text-[#0F172A]"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={`Admin · ${title}`} subtitle={subtitle}>
      <div className="space-y-6">
        <nav
          aria-label="Admin sections"
          className="pc-surface rounded-2xl p-2 flex items-center gap-1.5 overflow-x-auto"
        >
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = location.pathname === tab.to;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'pc-gradient-cta text-white shadow-xs'
                    : 'text-[#4E5A74] hover:bg-[#F3EEFF] hover:text-[#5B21B6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {children}
      </div>
    </AppShell>
  );
}

// ---------------------------------------------------------------------------
// /admin (Overview Dashboard + Starter Catalog Seeding)
// ---------------------------------------------------------------------------
export function AdminOverviewPage() {
  const { user } = useAuth();
  const { fromFirestore, refreshCatalog, templates, categories } = useCatalog();
  const [summary, setSummary] = useState<{
    totalUsers: number;
    totalGeneratedLogs: number;
    totalTemplatesInDb: number;
    openReports: number;
    categoryUsage: Record<string, number>;
    topTemplates: PromptTemplate[];
  } | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [seedNotice, setSeedNotice] = useState<string | null>(null);

  const guestMetrics = getGuestGenerationMetrics();

  const load = useCallback(async () => {
    try {
      const [s, l] = await Promise.all([adminGetAnalyticsSummary(), adminListAuditLogs()]);
      setSummary(s);
      setLogs(l.slice(0, 6));
    } catch {
      // Ignore on unauthorized
    }
  }, []);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  const handleSeed = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const counts = await adminSeedStarterCatalog(user);
      await refreshCatalog();
      await load();
      setSeedNotice(
        `Seeded Firestore with ${counts.categories} categories, ${counts.subcategories} subcategories, ${counts.templates} templates, and ${counts.fields} dynamic fields.`
      );
    } finally {
      setSeeding(false);
    }
  };

  return (
    <AdminLayout title="Overview" subtitle="Platform metrics, catalog sync status, and recent admin activity">
      <div className="space-y-6">
        {seedNotice && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">
            {seedNotice}
          </div>
        )}

        {/* Firestore Starter Catalog Sync Banner */}
        <div className="pc-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFE9FF] text-[#6D28D9] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-[#0F172A]">
                Firestore Catalog Sync ({fromFirestore ? 'Connected to Live Firestore' : 'Using Built-in Defaults'})
              </h2>
              <p className="text-xs text-[#4E5A74] mt-0.5">
                Populate or refresh all 10 categories, 75+ subcategories, 16 starter templates, and dynamic form fields directly into Cloud Firestore.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeed()}
            className="px-4 py-2.5 rounded-xl pc-gradient-cta text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {seeding ? 'Syncing to Firestore...' : 'Seed / Sync Starter Catalog'}
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Registered Users', value: summary?.totalUsers ?? 0 },
            { label: 'Cloud Generations', value: summary?.totalGeneratedLogs ?? 0 },
            { label: 'Local Guest Runs', value: guestMetrics.total },
            { label: 'Active Templates', value: summary?.totalTemplatesInDb || templates.length },
          ].map((stat) => (
            <div key={stat.label} className="pc-surface rounded-2xl p-5">
              <p className="text-xs text-[#6C7893]">{stat.label}</p>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1 tabular-nums">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Popular Categories */}
          <div className="pc-surface rounded-3xl p-6">
            <h3 className="font-display text-base font-bold text-[#0F172A] mb-4">
              Category Activity Breakdown
            </h3>
            <div className="space-y-2.5">
              {categories.slice(0, 7).map((cat) => {
                const count =
                  (summary?.categoryUsage[cat.slug] || 0) + (guestMetrics.byCategory[cat.slug] || 0);
                return (
                  <div key={cat.id} className="flex items-center justify-between text-xs py-1.5 border-b border-indigo-50 last:border-0">
                    <span className="font-medium text-[#0F172A]">{cat.name}</span>
                    <span className="font-mono text-[#6D28D9] font-semibold tabular-nums">{count} runs</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Audit Logs */}
          <div className="pc-surface rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-[#0F172A]">Recent Admin Activity</h3>
              <Link to="/admin/audit-logs" className="text-xs font-semibold text-[#6D28D9] hover:underline">
                View all logs
              </Link>
            </div>
            {logs.length > 0 ? (
              <ul className="space-y-2.5 text-xs">
                {logs.map((log) => (
                  <li key={log.id} className="py-1.5 border-b border-indigo-50 last:border-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A]">{log.action}</span>
                      <span className="text-[#6C7893] tabular-nums">{formatTimestamp(log.createdAt)}</span>
                    </div>
                    <p className="text-[#4E5A74] truncate mt-0.5">
                      {log.actorEmail || log.actorUid} · {log.targetCollection}
                      {log.details ? ` — ${log.details}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#6C7893]">No administrative actions logged yet.</p>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

// ---------------------------------------------------------------------------
// /admin/users
// ---------------------------------------------------------------------------
export function AdminUsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await adminListUsers());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.displayName || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q)
    );
  });

  return (
    <AdminLayout title="Users" subtitle="Manage registered accounts and permitted account statuses">
      <div className="space-y-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search users by name, email, or UID..."
          className="w-full sm:w-96 rounded-xl bg-white border border-indigo-200 px-4 py-2.5 text-sm"
        />

        <div className="pc-surface rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F3FF] text-[#4E5A74] border-b border-indigo-100">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">User</th>
                  <th className="py-3.5 px-4 font-semibold">UID</th>
                  <th className="py-3.5 px-4 font-semibold">Role</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold">Last Login</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-50">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#6C7893]">Loading users...</td>
                  </tr>
                ) : filtered.length > 0 ? (
                  filtered.map((u) => (
                    <tr key={u.uid} className="hover:bg-[#FAF8FF]">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0F172A]">{u.displayName || 'PromptCraft User'}</p>
                        <p className="text-[#6C7893]">{u.email || 'Private email'}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#6C7893]">{u.uid.slice(0, 14)}...</td>
                      <td className="py-3 px-4 capitalize font-medium text-[#0F172A]">{u.role}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-semibold capitalize ${
                            u.status === 'active' ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#6C7893] tabular-nums">{formatTimestamp(u.lastLoginAt)}</td>
                      <td className="py-3 px-4 text-right">
                        {u.uid !== user?.uid && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (!user) return;
                              const nextStatus = u.status === 'active' ? 'suspended' : 'active';
                              await adminUpdateUserStatus(user, u.uid, { status: nextStatus });
                              await load();
                            }}
                            className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-white hover:bg-[#F3EEFF] text-xs font-semibold text-[#0F172A] cursor-pointer"
                          >
                            {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#6C7893]">No matching users found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

// ---------------------------------------------------------------------------
// /admin/categories
// ---------------------------------------------------------------------------
export function AdminCategoriesPage() {
  const { user } = useAuth();
  const { categories, refreshCatalog } = useCatalog();

  const [editing, setEditing] = useState<PromptCategory | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('Layers');
  const [sortOrder, setSortOrder] = useState(11);
  const [enabled, setEnabled] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<PromptCategory | null>(null);

  const resetForm = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setIcon('Layers');
    setSortOrder(categories.length + 1);
    setEnabled(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    await adminUpsertCategory(
      user,
      {
        id: editing?.id || slugify(slug || name),
        slug: slugify(slug || name),
        name,
        description,
        icon,
        accent: 'violet',
        enabled,
        sortOrder,
      },
      !editing
    );
    await refreshCatalog();
    resetForm();
  };

  return (
    <AdminLayout title="Categories" subtitle="Create, edit, enable/disable, or remove Studio categories">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-4 pc-surface rounded-3xl p-6 space-y-3.5">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            {editing ? `Edit Category: ${editing.name}` : 'Add Category'}
          </h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editing) setSlug(slugify(e.target.value));
              }}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Slug</label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Icon</label>
              <select
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
              >
                {['Image', 'Film', 'Code2', 'PenTool', 'Briefcase', 'Gamepad2', 'Music', 'GraduationCap', 'Bot', 'SlidersHorizontal', 'Layers'].map((ic) => (
                  <option key={ic} value={ic}>{ic}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Sort Order</label>
              <input
                type="number"
                min={1}
                max={999}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="accent-[#6D28D9]" />
            Enabled publicly
          </label>
          <div className="flex gap-2 pt-1">
            <button type="submit" className="px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer">
              {editing ? 'Update Category' : 'Create Category'}
            </button>
            {editing && (
              <button type="button" onClick={resetForm} className="px-3 py-2 rounded-xl border border-slate-200 text-xs cursor-pointer">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 pc-surface rounded-3xl divide-y divide-indigo-50 overflow-hidden">
          {categories.map((cat) => (
            <div key={cat.id} className="p-4 flex items-center justify-between gap-4 hover:bg-[#FAF8FF]">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#6C7893]">
                  <span className="font-mono text-[#6D28D9]">/{cat.slug}</span>
                  <span>·</span>
                  <span>Order {cat.sortOrder}</span>
                  <span>·</span>
                  <span className={cat.enabled ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                    {cat.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                <p className="font-display text-sm font-bold text-[#0F172A] mt-0.5">{cat.name}</p>
                <p className="text-xs text-[#4E5A74] truncate">{cat.description}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(cat);
                    setName(cat.name);
                    setSlug(cat.slug);
                    setDescription(cat.description);
                    setIcon(cat.icon);
                    setSortOrder(cat.sortOrder);
                    setEnabled(cat.enabled);
                  }}
                  className="p-2 rounded-lg text-[#4E5A74] hover:bg-[#EFE9FF] hover:text-[#6D28D9] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(cat)}
                  className="p-2 rounded-lg text-[#4E5A74] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        description={`Delete category "${deleteTarget?.name}" from Firestore?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!user || !deleteTarget) return;
          await adminDeleteCategory(user, deleteTarget.id);
          await refreshCatalog();
          setDeleteTarget(null);
        }}
      />
    </AdminLayout>
  );
}

// ---------------------------------------------------------------------------
// /admin/subcategories
// ---------------------------------------------------------------------------
export function AdminSubcategoriesPage() {
  const { user } = useAuth();
  const { categories, subcategories, refreshCatalog } = useCatalog();
  const [filterCat, setFilterCat] = useState(categories[0]?.slug || 'image');
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<PromptSubcategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PromptSubcategory | null>(null);

  const visibleSubs = subcategories.filter((s) => s.categoryId === filterCat);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    await adminUpsertSubcategory(
      user,
      {
        id: editing?.id || `${filterCat}_${slugify(name)}`,
        categoryId: filterCat,
        slug: slugify(name),
        name: name.trim(),
        description: `Structured workflow for ${name.trim().toLowerCase()}.`,
        enabled: true,
        sortOrder: editing?.sortOrder || visibleSubs.length + 1,
      },
      !editing
    );
    setName('');
    setEditing(null);
    await refreshCatalog();
  };

  return (
    <AdminLayout title="Subcategories" subtitle="Manage specialized workflows inside each category">
      <div className="space-y-5">
        <div className="pc-surface rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <select
            value={filterCat}
            onChange={(e) => {
              setFilterCat(e.target.value);
              setEditing(null);
              setName('');
            }}
            className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm font-medium"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>

          <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={editing ? 'Rename subcategory...' : 'New subcategory name...'}
              className="flex-1 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm"
            />
            <button type="submit" className="px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer whitespace-nowrap">
              {editing ? 'Update' : 'Add Subcategory'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setName('');
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs cursor-pointer"
              >
                Cancel
              </button>
            )}
          </form>
        </div>

        <div className="pc-surface rounded-3xl divide-y divide-indigo-50">
          {visibleSubs.map((sub) => (
            <div key={sub.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">{sub.name}</p>
                <p className="text-xs font-mono text-[#6C7893]">{sub.slug}</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(sub);
                    setName(sub.name);
                  }}
                  className="p-2 rounded-lg text-[#4E5A74] hover:bg-[#EFE9FF] hover:text-[#6D28D9] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(sub)}
                  className="p-2 rounded-lg text-[#4E5A74] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Subcategory"
        description={`Remove subcategory "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!user || !deleteTarget) return;
          await adminDeleteSubcategory(user, deleteTarget.id);
          await refreshCatalog();
          setDeleteTarget(null);
        }}
      />
    </AdminLayout>
  );
}

// ---------------------------------------------------------------------------
// /admin/templates (CRUD + Publish/Unpublish + Version History & Rollback)
// ---------------------------------------------------------------------------
export function AdminTemplatesPage() {
  const { user } = useAuth();
  const { categories, subcategories, templates, refreshCatalog } = useCatalog();

  const [editing, setEditing] = useState<PromptTemplate | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [summary, setSummary] = useState('');
  const [categoryId, setCategoryId] = useState('image');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [templateBody, setTemplateBody] = useState('');
  const [tags, setTags] = useState('');
  const [featured, setFeatured] = useState(false);
  const [published, setPublished] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<PromptTemplate | null>(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setSummary('');
    setCategoryId('image');
    setSubcategoryId('');
    setTemplateBody('');
    setTags('');
    setFeatured(false);
    setPublished(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || !templateBody.trim()) return;
    setSaving(true);
    try {
      await adminUpsertTemplate(
        user,
        {
          id: editing?.id || '',
          slug: slugify(slug || title),
          title,
          summary: summary || title,
          categoryId,
          subcategoryId,
          templateBody,
          defaultValues: editing?.defaultValues || {},
          tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
          featured,
          published,
          usageCount: editing?.usageCount || 0,
          version: editing?.version || 1,
          versions: editing?.versions || [],
        },
        !editing
      );
      await refreshCatalog();
      reset();
    } finally {
      setSaving(false);
    }
  };

  const handleRollback = async (tpl: PromptTemplate, snapshotIndex: number) => {
    if (!user || !tpl.versions?.[snapshotIndex]) return;
    const snap = tpl.versions[snapshotIndex];
    await adminUpsertTemplate(
      user,
      {
        ...tpl,
        title: snap.title,
        summary: snap.summary,
        templateBody: snap.templateBody,
      },
      false
    );
    await refreshCatalog();
    reset();
  };

  return (
    <AdminLayout title="Templates" subtitle="Create, publish, version, and roll back prompt templates">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-5 pc-surface rounded-3xl p-6 space-y-3.5">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            {editing ? `Edit Template (v${editing.version})` : 'Create Template'}
          </h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!editing) setSlug(slugify(e.target.value));
              }}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subcategory</label>
              <select
                value={subcategoryId}
                onChange={(e) => setSubcategoryId(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">General</option>
                {subcategories
                  .filter((s) => s.categoryId === categoryId)
                  .map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Summary</label>
            <textarea
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Template Body (supports &#123;&#123;fieldKey&#125;&#125;)</label>
            <textarea
              rows={5}
              required
              value={templateBody}
              onChange={(e) => setTemplateBody(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Tags (comma-separated)</label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-5 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="accent-[#6D28D9]" />
              Published
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#6D28D9]" />
              Featured
            </label>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer">
              {saving ? 'Saving...' : editing ? 'Save New Version' : 'Create Template'}
            </button>
            {editing && (
              <button type="button" onClick={reset} className="px-3 py-2 rounded-xl border border-slate-200 text-xs cursor-pointer">
                Cancel
              </button>
            )}
          </div>

          {editing && editing.versions && editing.versions.length > 0 && (
            <div className="pt-4 mt-2 border-t border-indigo-100">
              <p className="text-xs font-semibold text-[#0F172A] mb-2 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-[#6D28D9]" />
                Previous Versions (Rollback)
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {editing.versions.map((ver, idx) => (
                  <div key={`${ver.version}-${idx}`} className="flex items-center justify-between gap-2 text-xs p-2 rounded-xl bg-[#F8F7FF]">
                    <span className="truncate">v{ver.version} · {ver.title}</span>
                    <button
                      type="button"
                      onClick={() => void handleRollback(editing, idx)}
                      className="inline-flex items-center gap-1 text-[#6D28D9] font-semibold hover:underline shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Roll back
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>

        <div className="lg:col-span-7 pc-surface rounded-3xl divide-y divide-indigo-50 overflow-hidden">
          {templates.map((tpl) => (
            <div key={tpl.id} className="p-4 flex items-start justify-between gap-3 hover:bg-[#FAF8FF]">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#6C7893]">
                  <span className="font-semibold text-[#6D28D9] capitalize">{tpl.categoryId}</span>
                  <span>·</span>
                  <span className="tabular-nums">v{tpl.version || 1}</span>
                  <span>·</span>
                  <span className={tpl.published ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                    {tpl.published ? 'Published' : 'Draft'}
                  </span>
                  {tpl.featured && (
                    <>
                      <span>·</span>
                      <span className="text-[#3B82F6] font-semibold">Featured</span>
                    </>
                  )}
                </div>
                <p className="font-display text-sm font-bold text-[#0F172A] mt-0.5">{tpl.title}</p>
                <p className="text-xs text-[#4E5A74] line-clamp-1">{tpl.summary}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(tpl);
                    setTitle(tpl.title);
                    setSlug(tpl.slug);
                    setSummary(tpl.summary);
                    setCategoryId(tpl.categoryId);
                    setSubcategoryId(tpl.subcategoryId || '');
                    setTemplateBody(tpl.templateBody);
                    setTags((tpl.tags || []).join(', '));
                    setFeatured(tpl.featured);
                    setPublished(tpl.published);
                  }}
                  className="p-2 rounded-lg text-[#4E5A74] hover:bg-[#EFE9FF] hover:text-[#6D28D9] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(tpl)}
                  className="p-2 rounded-lg text-[#4E5A74] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Template"
        description={`Permanently delete template "${deleteTarget?.title}"?`}
        confirmLabel="Delete Template"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!user || !deleteTarget) return;
          await adminDeleteTemplate(user, deleteTarget.id);
          await refreshCatalog();
          setDeleteTarget(null);
        }}
      />
    </AdminLayout>
  );
}

// ---------------------------------------------------------------------------
// /admin/template-fields (Dynamic Form Fields + Conditional Visibility)
// ---------------------------------------------------------------------------
export function AdminTemplateFieldsPage() {
  const { user } = useAuth();
  const { categories, fields, refreshCatalog } = useCatalog();
  const [catSlug, setCatSlug] = useState('image');
  const [editing, setEditing] = useState<TemplateFieldConfig | null>(null);
  const [keyName, setKeyName] = useState('');
  const [label, setLabel] = useState('');
  const [fieldType, setFieldType] = useState<FieldType>('text');
  const [placeholder, setPlaceholder] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [required, setRequired] = useState(false);
  const [visibleWhenField, setVisibleWhenField] = useState('');
  const [visibleWhenValue, setVisibleWhenValue] = useState('');
  const [sortOrder, setSortOrder] = useState(20);

  const catFields = fields.filter((f) => f.categoryId === catSlug).sort((a, b) => a.sortOrder - b.sortOrder);

  const reset = () => {
    setEditing(null);
    setKeyName('');
    setLabel('');
    setFieldType('text');
    setPlaceholder('');
    setOptionsText('');
    setRequired(false);
    setVisibleWhenField('');
    setVisibleWhenValue('');
    setSortOrder(catFields.length + 1);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !keyName.trim() || !label.trim()) return;
    await adminUpsertField(
      user,
      {
        id: editing?.id || `${catSlug}_${keyName}`,
        categoryId: catSlug,
        key: keyName.replace(/[^a-zA-Z0-9_]/g, ''),
        label,
        fieldType,
        placeholder,
        required,
        options:
          fieldType === 'select' || fieldType === 'multiselect'
            ? optionsText.split('\n').map((s) => s.trim()).filter(Boolean)
            : undefined,
        visibleWhenField: visibleWhenField.trim() || undefined,
        visibleWhenValue: visibleWhenValue.trim() || undefined,
        sortOrder,
      },
      !editing
    );
    await refreshCatalog();
    reset();
  };

  return (
    <AdminLayout title="Template Fields" subtitle="Configure dynamic studio fields, dropdown choices, validation, and conditional visibility">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-5 pc-surface rounded-3xl p-6 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Target Category</label>
            <select
              value={catSlug}
              onChange={(e) => {
                setCatSlug(e.target.value);
                reset();
              }}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Field Key</label>
              <input
                type="text"
                required
                value={keyName}
                onChange={(e) => setKeyName(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                placeholder="e.g., filmStock"
                className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Field Type</label>
              <select
                value={fieldType}
                onChange={(e) => setFieldType(e.target.value as FieldType)}
                className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
              >
                <option value="text">Text</option>
                <option value="textarea">Textarea</option>
                <option value="select">Select Dropdown</option>
                <option value="number">Number</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Display Label</label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Placeholder</label>
            <input
              type="text"
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          {fieldType === 'select' && (
            <div>
              <label className="block text-xs font-semibold mb-1">Dropdown Options (one per line)</label>
              <textarea
                rows={4}
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-mono"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Visible When Field (opt)</label>
              <input
                type="text"
                value={visibleWhenField}
                onChange={(e) => setVisibleWhenField(e.target.value)}
                placeholder="e.g., visualStyle"
                className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Equals Value (opt)</label>
              <input
                type="text"
                value={visibleWhenValue}
                onChange={(e) => setVisibleWhenValue(e.target.value)}
                placeholder="Exact match"
                className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} className="accent-[#6D28D9]" />
              Required field
            </label>
            <input
              type="number"
              min={1}
              max={999}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="w-20 rounded-xl border border-indigo-200 bg-white px-2.5 py-1.5 text-xs"
              aria-label="Sort order"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer">
              {editing ? 'Update Field' : 'Save Field'}
            </button>
            {editing && (
              <button type="button" onClick={reset} className="px-3 py-2 rounded-xl border border-slate-200 text-xs cursor-pointer">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 pc-surface rounded-3xl divide-y divide-indigo-50">
          {catFields.map((f) => (
            <div key={f.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {f.label} {f.required && <span className="text-[#6D28D9]">*</span>}
                </p>
                <p className="text-xs font-mono text-[#6C7893]">
                  {f.key} · {f.fieldType}
                  {f.visibleWhenField ? ` · shown when ${f.visibleWhenField}="${f.visibleWhenValue}"` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(f);
                    setKeyName(f.key);
                    setLabel(f.label);
                    setFieldType(f.fieldType);
                    setPlaceholder(f.placeholder || '');
                    setOptionsText((f.options || []).join('\n'));
                    setRequired(f.required);
                    setVisibleWhenField(f.visibleWhenField || '');
                    setVisibleWhenValue(f.visibleWhenValue || '');
                    setSortOrder(f.sortOrder);
                  }}
                  className="p-2 rounded-lg text-[#4E5A74] hover:bg-[#EFE9FF] hover:text-[#6D28D9] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!user) return;
                    await adminDeleteField(user, f.id);
                    await refreshCatalog();
                  }}
                  className="p-2 rounded-lg text-[#4E5A74] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}

// ---------------------------------------------------------------------------
// /admin/analytics
// ---------------------------------------------------------------------------
export function AdminAnalyticsPage() {
  const { user } = useAuth();
  const { categories, templates } = useCatalog();
  const [data, setData] = useState<Awaited<ReturnType<typeof adminGetAnalyticsSummary>> | null>(null);
  const guestMetrics = getGuestGenerationMetrics();

  useEffect(() => {
    if (!user) return;
    adminGetAnalyticsSummary().then(setData).catch(() => {});
  }, [user]);

  const maxUsage = Math.max(
    1,
    ...categories.map((c) => (data?.categoryUsage[c.slug] || 0) + (guestMetrics.byCategory[c.slug] || 0))
  );

  return (
    <AdminLayout title="Analytics" subtitle="Usage metrics across categories, templates, and user activity">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="pc-surface rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0F172A]">Category Generation Volume</h2>
          <div className="space-y-3">
            {categories.map((c) => {
              const val = (data?.categoryUsage[c.slug] || 0) + (guestMetrics.byCategory[c.slug] || 0);
              const pct = Math.round((val / maxUsage) * 100);
              return (
                <div key={c.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[#0F172A]">{c.name}</span>
                    <span className="font-mono text-[#6D28D9] tabular-nums">{val}</span>
                  </div>
                  <div className="h-2 rounded-full bg-indigo-100 overflow-hidden">
                    <div className="h-full pc-gradient-cta rounded-full" style={{ width: `${Math.max(val > 0 ? 6 : 0, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pc-surface rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0F172A]">Most Popular Templates</h2>
          <div className="divide-y divide-indigo-50">
            {(data?.topTemplates?.length ? data.topTemplates : [...templates].sort((a, b) => b.usageCount - a.usageCount).slice(0, 6)).map(
              (t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#0F172A]">{t.title}</p>
                    <p className="text-[#6C7893] capitalize">{t.categoryId}</p>
                  </div>
                  <span className="font-mono font-semibold text-[#6D28D9] tabular-nums">
                    {t.usageCount} uses
                  </span>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

// ---------------------------------------------------------------------------
// /admin/roles
// ---------------------------------------------------------------------------
export function AdminRolesPage() {
  const { user } = useAuth();
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole['role']>('admin');

  const load = useCallback(async () => {
    setRoles(await adminListRoles());
  }, []);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !uid.trim() || !email.trim()) return;
    await adminGrantRole(user, {
      uid: uid.trim(),
      email: email.trim(),
      role,
      permissions: role === 'super_admin' ? ['all'] : ['catalog', 'users', 'analytics'],
    });
    setUid('');
    setEmail('');
    await load();
  };

  return (
    <AdminLayout title="Admin Roles" subtitle="Server-enforced RBAC assignments stored in /admin_roles/{uid}">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleGrant} className="lg:col-span-5 pc-surface rounded-3xl p-6 space-y-3.5">
          <h2 className="font-display text-base font-bold text-[#0F172A]">Grant Administrator Role</h2>
          <p className="text-xs text-[#4E5A74]">
            Only trusted Firebase UIDs written here (or the bootstrapped admin account) pass Firestore rules. Users cannot elevate themselves.
          </p>
          <div>
            <label className="block text-xs font-semibold mb-1">Firebase User UID</label>
            <input
              type="text"
              required
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              placeholder="Paste user Firebase UID"
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Google Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Role Level</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole['role'])}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            >
              <option value="admin">Admin</option>
              <option value="moderator">Moderator</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            Grant Role
          </button>
        </form>

        <div className="lg:col-span-7 pc-surface rounded-3xl divide-y divide-indigo-50">
          {roles.length > 0 ? (
            roles.map((r) => (
              <div key={r.uid} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">{r.email}</p>
                  <p className="text-xs font-mono text-[#6C7893]">
                    {r.uid} · {r.role}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!user) return;
                    await adminRevokeRole(user, r.uid);
                    await load();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                >
                  Revoke
                </button>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-xs text-[#6C7893]">
              Only the bootstrapped super-admin is currently active. Grant additional trusted UIDs on the left.
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

// ---------------------------------------------------------------------------
// /admin/settings
// ---------------------------------------------------------------------------
export function AdminSettingsPage() {
  const { user } = useAuth();
  const { siteSettings, refreshCatalog } = useCatalog();
  const [siteName, setSiteName] = useState(siteSettings.siteName);
  const [tagline, setTagline] = useState(siteSettings.tagline || '');
  const [guestModeEnabled, setGuestModeEnabled] = useState(siteSettings.guestModeEnabled);
  const [maintenanceMode, setMaintenanceMode] = useState(siteSettings.maintenanceMode);
  const [announcement, setAnnouncement] = useState(siteSettings.announcement || '');
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await adminSaveSiteSettings(user, {
      key: 'public_config',
      siteName,
      tagline,
      guestModeEnabled,
      maintenanceMode,
      announcement,
    });
    await refreshCatalog();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <AdminLayout title="Site Settings" subtitle="Global PromptCraft configuration persisted in /site_settings/public_config">
      <form onSubmit={handleSave} className="pc-surface rounded-3xl p-6 max-w-2xl space-y-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Site Name</label>
          <input
            type="text"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Tagline</label>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Top Announcement Banner (leave empty to hide)</label>
          <input
            type="text"
            maxLength={400}
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            placeholder="Optional notice displayed at top of public pages"
            className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm"
          />
        </div>
        <div className="space-y-2 pt-1 text-sm">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input type="checkbox" checked={guestModeEnabled} onChange={(e) => setGuestModeEnabled(e.target.checked)} className="accent-[#6D28D9]" />
            Allow Guest Mode (recommended — PromptCraft is free for everyone)
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input type="checkbox" checked={maintenanceMode} onChange={(e) => setMaintenanceMode(e.target.checked)} className="accent-[#6D28D9]" />
            Maintenance Mode Flag
          </label>
        </div>
        <div className="flex items-center gap-3 pt-2">
          <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer">
            <Save className="w-4 h-4" />
            Save Settings
          </button>
          {saved && <span className="text-xs font-semibold text-emerald-700">Saved to Firestore.</span>}
        </div>
      </form>
    </AdminLayout>
  );
}

// ---------------------------------------------------------------------------
// /admin/audit-logs
// ---------------------------------------------------------------------------
export function AdminAuditLogsPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    adminListAuditLogs()
      .then(setLogs)
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <AdminLayout title="Audit Logs" subtitle="Immutable security log of administrative operations">
      <div className="pc-surface rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F3FF] text-[#4E5A74] border-b border-indigo-100">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Timestamp</th>
                <th className="py-3.5 px-4 font-semibold">Administrator</th>
                <th className="py-3.5 px-4 font-semibold">Action</th>
                <th className="py-3.5 px-4 font-semibold">Target</th>
                <th className="py-3.5 px-4 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-50">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#6C7893]">Loading audit trail...</td>
                </tr>
              ) : logs.length > 0 ? (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF8FF]">
                    <td className="py-3 px-4 tabular-nums text-[#6C7893]">{formatTimestamp(log.createdAt)}</td>
                    <td className="py-3 px-4 font-medium text-[#0F172A]">{log.actorEmail || log.actorUid}</td>
                    <td className="py-3 px-4 font-mono text-[#6D28D9]">{log.action}</td>
                    <td className="py-3 px-4 font-mono text-[#4E5A74]">
                      {log.targetCollection}
                      {log.targetId ? `/${log.targetId}` : ''}
                    </td>
                    <td className="py-3 px-4 text-[#4E5A74]">{log.details || '—'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#6C7893]">No audit events recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
