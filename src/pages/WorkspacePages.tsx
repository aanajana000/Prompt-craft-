import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Check,
  Clock,
  Copy,
  CopyPlus,
  Download,
  Edit3,
  FileDown,
  FileJson,
  FolderOpen,
  FolderPlus,
  Heart,
  LogIn,
  Search,
  Shield,
  Trash2,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import {
  createFolder,
  createSavedPrompt,
  deleteAllUserAccountData,
  deleteFolder,
  deleteHistoryEntry,
  deleteSavedPrompt,
  exportUserAccountData,
  formatRelativeTime,
  formatTimestamp,
  listFavorites,
  listFolders,
  listHistory,
  listSavedPrompts,
  toggleFavoriteItem,
  updateFolder,
  updateSavedPrompt,
  updateUserProfile,
} from '../lib/firestoreService';
import {
  clearGuestPrompts,
  deleteGuestPrompt,
  downloadTextFile,
  formatPromptAsMarkdown,
  getGuestPrompts,
  saveGuestPrompt,
} from '../lib/guestStorage';
import type {
  FavoriteItem,
  GuestLocalPrompt,
  PromptFolder,
  PromptHistoryEntry,
  SavedPrompt,
} from '../types/promptcraft';

function AuthRequiredGate({ title, description }: { title: string; description: string }) {
  const { openLoginPrompt } = useAuth();
  return (
    <AppShell title={title}>
      <div className="pc-surface-elevated rounded-3xl p-8 sm:p-10 max-w-lg mx-auto text-center mt-8">
        <div className="w-12 h-12 rounded-2xl bg-[#EFE9FF] text-[#6D28D9] flex items-center justify-center mx-auto mb-4">
          <LogIn className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#121633] mb-2">{title} requires Sign-In</h2>
        <p className="text-sm text-[#4E5A74] leading-relaxed mb-6">{description}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => openLoginPrompt(description)}
            className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold cursor-pointer"
          >
            Sign In Free
          </button>
          <Link
            to="/studio"
            className="px-5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm font-semibold text-[#0F172A]"
          >
            Back to Prompt Studio
          </Link>
        </div>
      </div>
    </AppShell>
  );
}

// ---------------------------------------------------------------------------
// /my-prompts
// ---------------------------------------------------------------------------
export function MyPromptsPage({ mode = 'my-prompts' }: { mode?: 'my-prompts' | 'saved' }) {
  const { user } = useAuth();
  const { categories } = useCatalog();
  const navigate = useNavigate();
  const pageTitle = mode === 'saved' ? 'Saved Prompts' : 'My Prompts';

  const [prompts, setPrompts] = useState<SavedPrompt[]>([]);
  const [folders, setFolders] = useState<PromptFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [folderFilter, setFolderFilter] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [editing, setEditing] = useState<SavedPrompt | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editText, setEditText] = useState('');
  const [editFolder, setEditFolder] = useState('');
  const [editBusy, setEditBusy] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SavedPrompt | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [pList, fList] = await Promise.all([listSavedPrompts(user.uid), listFolders(user.uid)]);
      setPrompts(pList);
      setFolders(fList);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3000);
  };

  if (!user) {
    return (
      <AuthRequiredGate
        title={pageTitle}
        description="Sign in with Google or GitHub to save, edit, organize, duplicate, and sync your prompts in your private cloud library."
      />
    );
  }

  const filtered = prompts.filter((p) => {
    if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
    if (folderFilter !== 'all') {
      if (folderFilter === 'unfiled' && p.folderId) return false;
      if (folderFilter !== 'unfiled' && p.folderId !== folderFilter) return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.promptText.toLowerCase().includes(q) ||
      (p.tags || []).some((t) => t.toLowerCase().includes(q))
    );
  });

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setEditBusy(true);
    try {
      await updateSavedPrompt(user.uid, editing.id, {
        title: editTitle,
        promptText: editText,
        folderId: editFolder,
      });
      setEditing(null);
      await loadData();
      showToast('Prompt updated.');
    } finally {
      setEditBusy(false);
    }
  };

  const handleDuplicate = async (p: SavedPrompt) => {
    await createSavedPrompt(user.uid, {
      title: `${p.title} (Copy)`,
      categoryId: p.categoryId,
      subcategoryId: p.subcategoryId,
      folderId: p.folderId,
      promptText: p.promptText,
      negativePrompt: p.negativePrompt,
      formValues: p.formValues,
      tags: p.tags,
      isFavorite: false,
    });
    await loadData();
    showToast('Duplicated prompt.');
  };

  const handleToggleFavorite = async (p: SavedPrompt) => {
    const next = !p.isFavorite;
    await updateSavedPrompt(user.uid, p.id, { isFavorite: next });
    await toggleFavoriteItem(
      user.uid,
      { itemType: 'prompt', itemId: p.id, title: p.title, categoryId: p.categoryId },
      p.isFavorite
    );
    setPrompts((prev) => prev.map((item) => (item.id === p.id ? { ...item, isFavorite: next } : item)));
  };

  const handleExportJson = () => {
    downloadTextFile(
      `promptcraft-saved-prompts-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify({ exportedAt: new Date().toISOString(), prompts }, null, 2),
      'application/json'
    );
    showToast('Exported prompts as JSON.');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.prompts) ? parsed.prompts : [];
      let count = 0;
      for (const item of list.slice(0, 50)) {
        if (typeof item?.promptText === 'string' && item.promptText.trim()) {
          await createSavedPrompt(user.uid, {
            title: String(item.title || 'Imported Prompt').slice(0, 180),
            categoryId: String(item.categoryId || 'custom').slice(0, 64),
            promptText: item.promptText.trim().slice(0, 25000),
            negativePrompt: typeof item.negativePrompt === 'string' ? item.negativePrompt : '',
          });
          count += 1;
        }
      }
      await loadData();
      showToast(`Imported ${count} prompt${count === 1 ? '' : 's'} from JSON.`);
    } catch {
      showToast('Invalid JSON file. Expected an array or { prompts: [...] }.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <AppShell
      title={pageTitle}
      subtitle={`${prompts.length} prompt${prompts.length === 1 ? '' : 's'} stored in Cloud Firestore`}
      actions={
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleImportJson(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8F7FF] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={prompts.length === 0}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8F7FF] cursor-pointer disabled:opacity-50"
          >
            <FileJson className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {toast && (
          <div className="rounded-xl bg-[#EFE9FF] border border-indigo-200 px-4 py-2.5 text-xs font-semibold text-[#4C1D95]">
            {toast}
          </div>
        )}

        {/* Filter Bar */}
        <div className="pc-surface rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#6C7893] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search saved prompts..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-indigo-200 text-sm text-[#0F172A]"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-xl bg-white border border-indigo-200 px-3 py-2 text-sm text-[#0F172A]"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
              className="w-full rounded-xl bg-white border border-indigo-200 px-3 py-2 text-sm text-[#0F172A]"
            >
              <option value="all">All Folders</option>
              <option value="unfiled">Unfiled</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="pc-surface rounded-2xl p-6 h-40 animate-pulse bg-white/60" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((p) => {
              const folderName = folders.find((f) => f.id === p.folderId)?.name;
              return (
                <div key={p.id} className="pc-surface rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="text-xs text-[#6C7893] truncate">
                        <span className="font-semibold text-[#6D28D9] capitalize">{p.categoryId}</span>
                        {folderName && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{folderName}</span>
                          </>
                        )}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatRelativeTime(p.updatedAt)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleToggleFavorite(p)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          p.isFavorite ? 'text-rose-600 bg-rose-50' : 'text-[#6C7893] hover:text-rose-600'
                        }`}
                        aria-label="Toggle favorite"
                      >
                        <Heart className={`w-4 h-4 ${p.isFavorite ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A] mb-1.5">{p.title}</h3>
                    <p className="text-xs text-[#4E5A74] line-clamp-3 font-mono bg-[#FAF8FF] p-3 rounded-xl border border-indigo-50">
                      {p.promptText}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-50">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(p.promptText);
                          setCopiedId(p.id);
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="p-2 rounded-lg text-[#4E5A74] hover:bg-[#F3EEFF] hover:text-[#6D28D9] cursor-pointer"
                        title="Copy"
                      >
                        {copiedId === p.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(p);
                          setEditTitle(p.title);
                          setEditText(p.promptText);
                          setEditFolder(p.folderId || '');
                        }}
                        className="p-2 rounded-lg text-[#4E5A74] hover:bg-[#F3EEFF] hover:text-[#6D28D9] cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDuplicate(p)}
                        className="p-2 rounded-lg text-[#4E5A74] hover:bg-[#F3EEFF] hover:text-[#6D28D9] cursor-pointer"
                        title="Duplicate"
                      >
                        <CopyPlus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            `${p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`,
                            formatPromptAsMarkdown({
                              title: p.title,
                              category: p.categoryId,
                              promptText: p.promptText,
                              negativePrompt: p.negativePrompt,
                            }),
                            'text/markdown'
                          )
                        }
                        className="p-2 rounded-lg text-[#4E5A74] hover:bg-[#F3EEFF] hover:text-[#6D28D9] cursor-pointer"
                        title="Download Markdown"
                      >
                        <FileDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="p-2 rounded-lg text-[#4E5A74] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/studio/${p.categoryId}`, { state: { preloadPrompt: p } })}
                      className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
                    >
                      Open in Studio
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="pc-surface rounded-3xl p-10 text-center">
            <Bookmark className="w-8 h-8 text-[#6D28D9] mx-auto mb-3 opacity-80" />
            <h2 className="font-display text-base font-bold text-[#0F172A]">No saved prompts found</h2>
            <p className="text-xs text-[#6C7893] mt-1 mb-5">
              Create prompts in the Studio and click &ldquo;Save to Cloud&rdquo; to manage them here.
            </p>
            <Link to="/studio" className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-xs font-semibold">
              Open Prompt Studio
            </Link>
          </div>
        )}
      </div>

      {/* Edit Saved Prompt Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-xl w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">Edit Saved Prompt</h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Title</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Folder</label>
              <select
                value={editFolder}
                onChange={(e) => setEditFolder(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 px-3.5 py-2 text-sm bg-white"
              >
                <option value="">No folder</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Prompt Text</label>
              <textarea
                rows={8}
                required
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 p-3 text-xs font-mono"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={editBusy} className="px-5 py-2 rounded-xl pc-gradient-cta text-white text-sm font-semibold cursor-pointer">
                {editBusy ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Saved Prompt"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Prompt"
        busy={deleteBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleteBusy(true);
          try {
            await deleteSavedPrompt(user.uid, deleteTarget.id);
            setPrompts((prev) => prev.filter((item) => item.id !== deleteTarget.id));
            setDeleteTarget(null);
            showToast('Prompt deleted.');
          } finally {
            setDeleteBusy(false);
          }
        }}
      />
    </AppShell>
  );
}

// ---------------------------------------------------------------------------
// /folders
// ---------------------------------------------------------------------------
export function FoldersPage() {
  const { user } = useAuth();
  const [folders, setFolders] = useState<PromptFolder[]>([]);
  const [prompts, setPrompts] = useState<SavedPrompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('violet');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PromptFolder | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [f, p] = await Promise.all([listFolders(user.uid), listSavedPrompts(user.uid)]);
      setFolders(f);
      setPrompts(p);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!user) {
    return (
      <AuthRequiredGate
        title="Folders"
        description="Sign in with Google to organize your saved prompts into custom color-coded cloud folders."
      />
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingId) {
      await updateFolder(user.uid, editingId, { name, description, color });
    } else {
      await createFolder(user.uid, { name, description, color });
    }
    setName('');
    setDescription('');
    setColor('violet');
    setEditingId(null);
    await load();
  };

  return (
    <AppShell title="Folders" subtitle="Organize saved prompts into project workspaces">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-4 pc-surface rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-5 h-5 text-[#6D28D9]" />
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              {editingId ? 'Edit Folder' : 'Create Folder'}
            </h2>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">Folder Name</label>
            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Q4 Product Launch"
              className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">Description</label>
            <textarea
              rows={2}
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional workspace note"
              className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">Accent Color</label>
            <div className="flex items-center gap-2">
              {['violet', 'blue', 'cyan', 'indigo', 'purple'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                    color === c
                      ? 'bg-[#EFE9FF] border-[#6D28D9] text-[#5B21B6]'
                      : 'bg-white border-indigo-100 text-[#4E5A74]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="submit" className="px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer">
              {editingId ? 'Update Folder' : 'Create Folder'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setName('');
                  setDescription('');
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2].map((n) => (
                <div key={n} className="pc-surface rounded-2xl h-32 animate-pulse bg-white/60" />
              ))}
            </div>
          ) : folders.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {folders.map((f) => {
                const count = prompts.filter((p) => p.folderId === f.id).length;
                return (
                  <div key={f.id} className="pc-surface rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-[#EFE9FF] text-[#6D28D9] flex items-center justify-center">
                            <FolderOpen className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-display text-sm font-bold text-[#0F172A]">{f.name}</h3>
                            <p className="text-xs text-[#6C7893] tabular-nums">
                              {count} prompt{count === 1 ? '' : 's'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(f.id);
                              setName(f.name);
                              setDescription(f.description || '');
                              setColor(f.color || 'violet');
                            }}
                            className="p-1.5 rounded-lg text-[#4E5A74] hover:bg-[#F3EEFF] hover:text-[#6D28D9] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(f)}
                            className="p-1.5 rounded-lg text-[#4E5A74] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      {f.description && (
                        <p className="mt-2.5 text-xs text-[#4E5A74] leading-relaxed">{f.description}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="pc-surface rounded-3xl p-10 text-center">
              <FolderOpen className="w-8 h-8 text-[#6D28D9] mx-auto mb-2 opacity-80" />
              <p className="font-display text-base font-bold text-[#0F172A]">No folders yet</p>
              <p className="text-xs text-[#6C7893] mt-1">
                Create your first folder on the left to group prompts by client, campaign, or product.
              </p>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Folder"
        description={`Delete folder "${deleteTarget?.name}"? Prompts inside remain safely in My Prompts.`}
        confirmLabel="Delete Folder"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteFolder(user.uid, deleteTarget.id);
          setDeleteTarget(null);
          await load();
        }}
      />
    </AppShell>
  );
}

// ---------------------------------------------------------------------------
// /history
// ---------------------------------------------------------------------------
export function HistoryPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [entries, setEntries] = useState<PromptHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<PromptHistoryEntry | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    listHistory(user.uid)
      .then(setEntries)
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <AuthRequiredGate
        title="Prompt History"
        description="Sign in with Google to track your generated prompts chronologically across sessions."
      />
    );
  }

  return (
    <AppShell title="Prompt History" subtitle="Chronological log of generated prompts">
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="pc-surface rounded-2xl h-24 animate-pulse bg-white/60" />
          ))}
        </div>
      ) : entries.length > 0 ? (
        <div className="space-y-3">
          {entries.map((entry) => (
            <div key={entry.id} className="pc-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-[#6C7893] mb-1">
                  <span className="font-semibold text-[#6D28D9] capitalize">{entry.categoryId}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatRelativeTime(entry.createdAt)}</span>
                  {typeof entry.qualityScore === 'number' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Checklist {entry.qualityScore}%</span>
                    </>
                  )}
                </div>
                <h3 className="font-display text-sm font-bold text-[#0F172A]">{entry.title}</h3>
                <p className="mt-1.5 text-xs text-[#4E5A74] line-clamp-2 font-mono">{entry.promptText}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate(`/studio/${entry.categoryId}`, { state: { preloadPrompt: entry } })}
                  className="px-3 py-1.5 rounded-xl bg-[#EFE9FF] text-[#5B21B6] text-xs font-semibold cursor-pointer"
                >
                  Reload
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(entry)}
                  className="p-2 rounded-xl text-[#4E5A74] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  aria-label="Delete history entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="pc-surface rounded-3xl p-10 text-center">
          <Clock className="w-8 h-8 text-[#6D28D9] mx-auto mb-2 opacity-80" />
          <p className="font-display text-base font-bold text-[#0F172A]">No prompt history yet</p>
          <p className="text-xs text-[#6C7893] mt-1 mb-4">
            Click &ldquo;Regenerate&rdquo; inside the Prompt Studio to log versions to your cloud history.
          </p>
          <Link to="/studio" className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-xs font-semibold">
            Go to Studio
          </Link>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove History Entry"
        description={`Delete "${deleteTarget?.title}" from your generation history?`}
        confirmLabel="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteHistoryEntry(user.uid, deleteTarget.id);
          setEntries((prev) => prev.filter((e) => e.id !== deleteTarget.id));
          setDeleteTarget(null);
        }}
      />
    </AppShell>
  );
}

// ---------------------------------------------------------------------------
// /favorites
// ---------------------------------------------------------------------------
export function FavoritesPage() {
  const { user } = useAuth();
  const { templates } = useCatalog();
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    listFavorites(user.uid)
      .then(setFavorites)
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <AuthRequiredGate
        title="Favorites"
        description="Sign in with Google to bookmark favorite templates and saved prompts for quick access."
      />
    );
  }

  return (
    <AppShell title="Favorites" subtitle="Pinned templates and prompts">
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="pc-surface rounded-2xl h-28 animate-pulse bg-white/60" />
          ))}
        </div>
      ) : favorites.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {favorites.map((fav) => {
            const matchedTpl =
              fav.itemType === 'template' ? templates.find((t) => t.id === fav.itemId) : null;
            return (
              <div key={fav.id} className="pc-surface rounded-2xl p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-[#6C7893] capitalize">
                    <span className="font-semibold text-[#6D28D9]">{fav.itemType}</span>
                    {fav.categoryId ? ` · ${fav.categoryId}` : ''}
                  </p>
                  <h3 className="font-display text-sm font-bold text-[#0F172A] truncate mt-0.5">
                    {fav.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (matchedTpl) {
                        navigate(`/studio/${matchedTpl.categoryId}?template=${matchedTpl.slug}`);
                      } else {
                        navigate('/my-prompts');
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#EFE9FF] text-[#5B21B6] text-xs font-semibold cursor-pointer"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await toggleFavoriteItem(
                        user.uid,
                        { itemType: fav.itemType, itemId: fav.itemId, title: fav.title, categoryId: fav.categoryId },
                        true
                      );
                      setFavorites((prev) => prev.filter((item) => item.id !== fav.id));
                    }}
                    className="p-2 rounded-xl text-rose-600 bg-rose-50 hover:bg-rose-100 cursor-pointer"
                    aria-label="Remove favorite"
                  >
                    <Heart className="w-4 h-4 fill-current" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="pc-surface rounded-3xl p-10 text-center">
          <Heart className="w-8 h-8 text-[#6D28D9] mx-auto mb-2 opacity-80" />
          <p className="font-display text-base font-bold text-[#0F172A]">No favorites yet</p>
          <p className="text-xs text-[#6C7893] mt-1 mb-4">
            Click the heart icon on any template or saved prompt to pin it here.
          </p>
          <Link to="/templates" className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-xs font-semibold">
            Explore Templates
          </Link>
        </div>
      )}
    </AppShell>
  );
}

// ---------------------------------------------------------------------------
// /files (Local Drafts, Guest Prompts & JSON Import/Export)
// ---------------------------------------------------------------------------
export function FilesPage() {
  const { user, openLoginPrompt } = useAuth();
  const navigate = useNavigate();
  const [localDrafts, setLocalDrafts] = useState<GuestLocalPrompt[]>(() => getGuestPrompts());
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const reloadLocal = () => setLocalDrafts(getGuestPrompts());

  const handleImportGuestJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.prompts) ? parsed.prompts : [];
      let count = 0;
      for (const item of list.slice(0, 40)) {
        if (typeof item?.promptText === 'string' && item.promptText.trim()) {
          saveGuestPrompt({
            title: String(item.title || 'Imported Draft'),
            categoryId: String(item.categoryId || 'custom'),
            promptText: item.promptText.trim(),
            negativePrompt: typeof item.negativePrompt === 'string' ? item.negativePrompt : undefined,
          });
          count += 1;
        }
      }
      reloadLocal();
      setFeedback(`Imported ${count} prompt(s) into local drafts.`);
    } catch {
      setFeedback('Could not parse JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <AppShell
      title="Files & Local Drafts"
      subtitle="Export TXT, Markdown, or JSON backups and manage local browser drafts"
    >
      <div className="space-y-6">
        {feedback && (
          <div className="rounded-xl bg-[#EFE9FF] border border-indigo-200 px-4 py-2.5 text-xs font-semibold text-[#4C1D95]">
            {feedback}
          </div>
        )}

        <div className="pc-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">Browser Storage Drafts</h2>
            <p className="text-xs text-[#4E5A74] mt-0.5">
              Stored locally in this browser only — no personal data is written here. Clearing browser site data deletes local drafts permanently.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImportGuestJson(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-semibold text-[#0F172A] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import JSON
            </button>
            <button
              type="button"
              disabled={localDrafts.length === 0}
              onClick={() => {
                downloadTextFile(
                  `promptcraft-local-drafts-${new Date().toISOString().slice(0, 10)}.json`,
                  JSON.stringify({ exportedAt: new Date().toISOString(), prompts: localDrafts }, null, 2),
                  'application/json'
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-semibold text-[#0F172A] cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            {localDrafts.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Local
              </button>
            )}
          </div>
        </div>

        {localDrafts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {localDrafts.map((draft) => (
              <div key={draft.id} className="pc-surface rounded-2xl p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#6C7893] mb-1">
                    <span className="font-semibold text-[#6D28D9] capitalize">{draft.categoryId}</span>
                    <span className="tabular-nums">{formatTimestamp(draft.updatedAt)}</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">{draft.title}</h3>
                  <p className="mt-1.5 text-xs text-[#4E5A74] line-clamp-3 font-mono bg-[#FAF8FF] p-3 rounded-xl border border-indigo-50">
                    {draft.promptText}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-indigo-50">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          `${draft.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`,
                          draft.promptText
                        )
                      }
                      className="px-2.5 py-1 rounded-lg border border-indigo-100 text-xs font-medium text-[#4E5A74] hover:text-[#0F172A] cursor-pointer"
                    >
                      TXT
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          `${draft.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`,
                          formatPromptAsMarkdown({
                            title: draft.title,
                            category: draft.categoryId,
                            promptText: draft.promptText,
                            negativePrompt: draft.negativePrompt,
                          }),
                          'text/markdown'
                        )
                      }
                      className="px-2.5 py-1 rounded-lg border border-indigo-100 text-xs font-medium text-[#4E5A74] hover:text-[#0F172A] cursor-pointer"
                    >
                      MD
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteGuestPrompt(draft.id);
                        reloadLocal();
                      }}
                      className="p-1.5 rounded-lg text-[#4E5A74] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      aria-label="Delete draft"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/studio/${draft.categoryId}`, { state: { preloadPrompt: draft } })}
                    className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
                  >
                    Open in Studio
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="pc-surface rounded-3xl p-10 text-center">
            <p className="font-display text-base font-bold text-[#0F172A]">No local browser drafts</p>
            <p className="text-xs text-[#6C7893] mt-1 mb-4">
              {user
                ? 'Your cloud prompts live under My Prompts. Local drafts appear here when saved in Guest Mode.'
                : 'Generate prompts in the Studio to save local drafts or import JSON prompt packs.'}
            </p>
            {!user && (
              <button
                type="button"
                onClick={() => openLoginPrompt()}
                className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer"
              >
                Sign in with Google for Cloud Sync
              </button>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmClearAll}
        title="Clear All Local Drafts"
        description="This removes all locally stored Guest prompts from this browser. Export a JSON backup first if you want to keep them."
        confirmLabel="Clear Local Drafts"
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={() => {
          clearGuestPrompts();
          reloadLocal();
          setConfirmClearAll(false);
          setFeedback('Cleared all local browser drafts.');
        }}
      />
    </AppShell>
  );
}

// ---------------------------------------------------------------------------
// /profile
// ---------------------------------------------------------------------------
export function ProfilePage() {
  const { user, profile, isAdmin, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
  }, [profile, user]);

  if (!user) {
    return (
      <AuthRequiredGate
        title="Profile"
        description="Sign in with Google to view your account details and customize your PromptCraft profile."
      />
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserProfile(user.uid, { displayName });
      await refreshProfile();
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="Profile" subtitle="Your authenticated PromptCraft identity">
      <div className="max-w-2xl space-y-6">
        <div className="pc-surface-elevated rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-4 pb-6 border-b border-indigo-100">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border border-indigo-200"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#EFE9FF] text-[#6D28D9] flex items-center justify-center">
                <UserIcon className="w-8 h-8" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-[#0F172A] truncate">
                {profile?.displayName || user.displayName || 'PromptCraft User'}
              </h2>
              <p className="text-sm text-[#4E5A74] truncate">
                {profile?.email || user.email || 'Private email (not shared by provider)'}
              </p>
              <div className="mt-1 flex items-center gap-2 text-xs text-[#6C7893]">
                <span className="font-semibold text-[#6D28D9] capitalize">
                  {isAdmin ? 'Administrator' : profile?.role || 'User'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">Status: {profile?.status || 'active'}</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Display Name</label>
              <input
                type="text"
                required
                maxLength={120}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
              <div className="p-3.5 rounded-2xl bg-[#F8F7FF] border border-indigo-100">
                <p className="text-[#6C7893]">Firebase UID</p>
                <p className="font-mono text-[#0F172A] mt-1 break-all">{user.uid}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F8F7FF] border border-indigo-100">
                <p className="text-[#6C7893]">Account Dates</p>
                <p className="text-[#0F172A] mt-1 tabular-nums">
                  Created: {formatTimestamp(profile?.createdAt)}
                </p>
                <p className="text-[#6C7893] tabular-nums">
                  Last login: {formatTimestamp(profile?.lastLoginAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Updating...' : 'Save Profile'}
              </button>
              {savedNotice && <span className="text-xs font-semibold text-emerald-700">Profile updated.</span>}
              {isAdmin && (
                <Link
                  to="/admin"
                  className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:underline"
                >
                  <Shield className="w-3.5 h-3.5" />
                  Open Admin Panel
                </Link>
              )}
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}

// ---------------------------------------------------------------------------
// /settings (Preferences, Data Export & Permanent Account Deletion)
// ---------------------------------------------------------------------------
export function SettingsPage() {
  const { user, profile, refreshProfile, logout } = useAuth();
  const { categories } = useCatalog();
  const navigate = useNavigate();

  const [defaultCategory, setDefaultCategory] = useState(profile?.preferences?.defaultCategory || 'image');
  const [outputStyle, setOutputStyle] = useState<'structured' | 'prose'>(
    profile?.preferences?.outputStyle || 'structured'
  );
  const [autoSaveDrafts, setAutoSaveDrafts] = useState(profile?.preferences?.autoSaveDrafts ?? true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!user) {
    return (
      <AuthRequiredGate
        title="Account Settings"
        description="Sign in with Google to configure workspace defaults, export your personal data, or manage account deletion."
      />
    );
  }

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await updateUserProfile(user.uid, {
        preferences: { defaultCategory, outputStyle, autoSaveDrafts },
      });
      await refreshProfile();
      setNotice('Preferences saved.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleExportAccountData = async () => {
    setExporting(true);
    try {
      const data = await exportUserAccountData(user.uid);
      // Also validate bundle through authenticated Express API
      try {
        const idToken = await user.getIdToken();
        await fetch('/api/export/bundle', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            prompts: data.savedPrompts.map((p) => ({
              title: p.title,
              categoryId: p.categoryId,
              subcategoryId: p.subcategoryId,
              promptText: p.promptText,
              negativePrompt: p.negativePrompt,
            })),
            folders: data.folders.map((f) => ({ name: f.name, color: f.color })),
          }),
        });
      } catch {
        // Fallback directly to Firestore payload
      }
      downloadTextFile(
        `promptcraft-account-export-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(data, null, 2),
        'application/json'
      );
      setNotice('Personal data export downloaded as JSON.');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccountData = async () => {
    setDeletingAccount(true);
    try {
      await deleteAllUserAccountData(user.uid);
      clearGuestPrompts();
      await logout();
      navigate('/');
    } finally {
      setDeletingAccount(false);
      setDeleteDialogOpen(false);
    }
  };

  return (
    <AppShell title="Settings" subtitle="Preferences, data portability, and privacy controls">
      <div className="max-w-2xl space-y-6">
        {notice && (
          <div className="rounded-xl bg-[#EFE9FF] border border-indigo-200 px-4 py-2.5 text-xs font-semibold text-[#4C1D95]">
            {notice}
          </div>
        )}

        <form onSubmit={handleSavePrefs} className="pc-surface rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">Studio Preferences</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Default Studio Category</label>
              <select
                value={defaultCategory}
                onChange={(e) => setDefaultCategory(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Preferred Output Style</label>
              <select
                value={outputStyle}
                onChange={(e) => setOutputStyle(e.target.value as 'structured' | 'prose')}
                className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="structured">Structured Markdown Sections</option>
                <option value="prose">Fluid Director Prose</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-3 text-sm text-[#0F172A] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={autoSaveDrafts}
              onChange={(e) => setAutoSaveDrafts(e.target.checked)}
              className="w-4 h-4 rounded accent-[#6D28D9]"
            />
            Auto-save active Studio forms to local draft buffer
          </label>

          <button
            type="submit"
            disabled={savingPrefs}
            className="px-5 py-2.5 rounded-xl pc-gradient-cta text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {savingPrefs ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>

        {/* Personal Data Export */}
        <div className="pc-surface rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">Export Personal Data</h2>
            <p className="text-xs text-[#4E5A74] mt-1">
              Download your complete profile, saved prompts, folders, favorites, and generation history as portable JSON.
            </p>
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportAccountData()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-indigo-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8F7FF] shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#6D28D9]" />
            {exporting ? 'Preparing JSON...' : 'Download Data Export'}
          </button>
        </div>

        {/* Account Deletion */}
        <div className="rounded-3xl bg-rose-50/70 border border-rose-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-rose-900">Delete Account Data</h2>
            <p className="text-xs text-rose-700 mt-1">
              Permanently remove your profile, saved prompts, folders, favorites, and history from Firestore and sign out.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDeleteDialogOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            Delete Account Data
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Permanently Delete Account Data"
        description="This immediately deletes your user profile, saved prompts, folders, favorites, and history from Cloud Firestore. This cannot be undone."
        confirmLabel="Yes, Delete Everything"
        busy={deletingAccount}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteAccountData}
      />
    </AppShell>
  );
}
