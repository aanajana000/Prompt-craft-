import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SUBCATEGORIES,
  DEFAULT_TEMPLATE_FIELDS,
  DEFAULT_TEMPLATES,
} from '../data/catalog';
import { computeSourceHash, countWords } from '../engine/promptEngine';
import type {
  AdminRole,
  AuditLog,
  FavoriteItem,
  GuestLocalPrompt,
  PromptCategory,
  PromptFolder,
  PromptHistoryEntry,
  PromptSubcategory,
  PromptTemplate,
  SavedPrompt,
  SiteSetting,
  TemplateFieldConfig,
  UserProfile,
  UserReport,
} from '../types/promptcraft';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8);
  return `${prefix}_${Date.now()}_${rand || 'x'}`;
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || `item-${Date.now()}`
  );
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'string') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? ts : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  const maybeTs = ts as Timestamp;
  if (typeof maybeTs?.toDate === 'function') {
    return maybeTs.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return 'Recent';
}

export function formatRelativeTime(ts: unknown): string {
  let ms = Date.now();
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    if (!Number.isNaN(parsed)) ms = parsed;
  } else if (ts && typeof (ts as Timestamp).toMillis === 'function') {
    ms = (ts as Timestamp).toMillis();
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hours ago`;
  return `${Math.floor(diffSec / 86400)} days ago`;
}

// ---------------------------------------------------------------------------
// User Profiles & Admin Role Verification
// ---------------------------------------------------------------------------
export async function ensureUserProfile(firebaseUser: User): Promise<UserProfile> {
  const path = `users/${firebaseUser.uid}`;
  const ref = doc(db, 'users', firebaseUser.uid);
  const rawEmail = (firebaseUser.email || '').trim();
  const safeEmail = rawEmail.length >= 3 ? rawEmail.slice(0, 254) : '';
  const isGitHubProvider = firebaseUser.providerData?.some((p) => p.providerId === 'github.com');
  const safeDisplayName = (
    firebaseUser.displayName?.trim() ||
    (safeEmail ? safeEmail.split('@')[0] : '') ||
    (isGitHubProvider ? `GitHub User ${firebaseUser.uid.slice(0, 6)}` : 'PromptCraft User')
  ).slice(0, 120);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload = {
        uid: firebaseUser.uid,
        displayName: safeDisplayName,
        email: safeEmail,
        photoURL: (firebaseUser.photoURL || '').slice(0, 1000),
        role: 'user' as const,
        status: 'active' as const,
        preferences: {
          defaultCategory: 'image',
          autoSaveDrafts: true,
          compactOutput: false,
          outputStyle: 'structured' as const,
        },
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return {
        ...payload,
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    const existing = snap.data() as UserProfile;
    const nextDisplayName = (existing.displayName?.trim() || safeDisplayName).slice(0, 120);
    const nextPhotoURL = (firebaseUser.photoURL || existing.photoURL || '').slice(0, 1000);
    await updateDoc(ref, {
      displayName: nextDisplayName,
      photoURL: nextPhotoURL,
      lastLoginAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...existing,
      displayName: nextDisplayName,
      email: existing.email || '',
      photoURL: nextPhotoURL,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkIsAdminUser(firebaseUser: User): Promise<{ isAdmin: boolean; roleRecord: AdminRole | null }> {
  // Admin privileges always require a verified email token (enforced server-side in firestore.rules)
  if (!firebaseUser.emailVerified) {
    return { isAdmin: false, roleRecord: null };
  }

  if (
    firebaseUser.email &&
    firebaseUser.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
  ) {
    return {
      isAdmin: true,
      roleRecord: {
        id: firebaseUser.uid,
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        role: 'super_admin',
        permissions: ['all'],
      },
    };
  }

  try {
    const snap = await getDoc(doc(db, 'admin_roles', firebaseUser.uid));
    if (snap.exists()) {
      return {
        isAdmin: true,
        roleRecord: { id: snap.id, ...(snap.data() as Omit<AdminRole, 'id'>) },
      };
    }
    return { isAdmin: false, roleRecord: null };
  } catch {
    return { isAdmin: false, roleRecord: null };
  }
}

export async function updateUserProfile(
  uid: string,
  updates: {
    displayName?: string;
    preferences?: UserProfile['preferences'];
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.displayName !== undefined) {
      payload.displayName = updates.displayName.trim().slice(0, 120) || 'PromptCraft User';
    }
    if (updates.preferences !== undefined) {
      payload.preferences = updates.preferences;
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Saved Prompts (users/{uid}/saved_prompts)
// ---------------------------------------------------------------------------
export async function listSavedPrompts(uid: string): Promise<SavedPrompt[]> {
  const path = `users/${uid}/saved_prompts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'saved_prompts'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SavedPrompt, 'id'>),
    }));
    return items.sort((a, b) => {
      const ta = (a.updatedAt as Timestamp)?.toMillis?.() || 0;
      const tb = (b.updatedAt as Timestamp)?.toMillis?.() || 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSavedPrompt(
  uid: string,
  data: {
    title: string;
    categoryId: string;
    subcategoryId?: string;
    templateId?: string;
    folderId?: string;
    promptText: string;
    negativePrompt?: string;
    formValues?: Record<string, string>;
    tags?: string[];
    isFavorite?: boolean;
  }
): Promise<SavedPrompt> {
  const id = makeSafeId('sp');
  const path = `users/${uid}/saved_prompts/${id}`;
  const cleanText = data.promptText.trim().slice(0, 25000);
  const payload = {
    ownerId: uid,
    title: (data.title.trim() || 'Untitled Prompt').slice(0, 180),
    categoryId: data.categoryId.slice(0, 64),
    subcategoryId: (data.subcategoryId || '').slice(0, 64),
    templateId: (data.templateId || '').slice(0, 128),
    folderId: (data.folderId || '').slice(0, 128),
    promptText: cleanText,
    negativePrompt: (data.negativePrompt || '').slice(0, 4000),
    formValues: data.formValues || {},
    tags: (data.tags || []).slice(0, 15).map((t) => t.slice(0, 40)),
    isFavorite: Boolean(data.isFavorite),
    wordCount: countWords(cleanText),
    charCount: cleanText.length,
    sourceHash: computeSourceHash(data.categoryId, cleanText),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'saved_prompts', id), payload);
    return { id, ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSavedPrompt(
  uid: string,
  promptId: string,
  updates: Partial<{
    title: string;
    categoryId: string;
    subcategoryId: string;
    folderId: string;
    promptText: string;
    negativePrompt: string;
    tags: string[];
    isFavorite: boolean;
  }>
): Promise<void> {
  const path = `users/${uid}/saved_prompts/${promptId}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.title !== undefined) payload.title = updates.title.trim().slice(0, 180) || 'Untitled Prompt';
    if (updates.categoryId !== undefined) payload.categoryId = updates.categoryId.slice(0, 64);
    if (updates.subcategoryId !== undefined) payload.subcategoryId = updates.subcategoryId.slice(0, 64);
    if (updates.folderId !== undefined) payload.folderId = updates.folderId.slice(0, 128);
    if (updates.promptText !== undefined) {
      const text = updates.promptText.trim().slice(0, 25000);
      payload.promptText = text;
      payload.wordCount = countWords(text);
      payload.charCount = text.length;
    }
    if (updates.negativePrompt !== undefined) payload.negativePrompt = updates.negativePrompt.slice(0, 4000);
    if (updates.tags !== undefined) payload.tags = updates.tags.slice(0, 15);
    if (updates.isFavorite !== undefined) payload.isFavorite = Boolean(updates.isFavorite);

    await updateDoc(doc(db, 'users', uid, 'saved_prompts', promptId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSavedPrompt(uid: string, promptId: string): Promise<void> {
  const path = `users/${uid}/saved_prompts/${promptId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'saved_prompts', promptId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importGuestPromptsToCloud(
  uid: string,
  guestPrompts: GuestLocalPrompt[],
  onProgress?: (completed: number, total: number) => void
): Promise<{ imported: number; skippedDuplicates: number; invalid: number }> {
  const existing = await listSavedPrompts(uid);
  const existingHashes = new Set(
    existing.map((p) => p.sourceHash || computeSourceHash(p.categoryId, p.promptText))
  );

  let imported = 0;
  let skippedDuplicates = 0;
  let invalid = 0;

  for (let i = 0; i < guestPrompts.length; i++) {
    const item = guestPrompts[i];
    const text = (item.promptText || '').trim();
    const title = (item.title || '').trim();
    if (!text || text.length > 25000 || !item.categoryId) {
      invalid += 1;
      onProgress?.(i + 1, guestPrompts.length);
      continue;
    }

    const hash = item.sourceHash || computeSourceHash(item.categoryId, text);
    if (existingHashes.has(hash)) {
      skippedDuplicates += 1;
      onProgress?.(i + 1, guestPrompts.length);
      continue;
    }

    await createSavedPrompt(uid, {
      title: title || 'Imported Guest Prompt',
      categoryId: item.categoryId,
      subcategoryId: item.subcategoryId,
      promptText: text,
      negativePrompt: item.negativePrompt,
      formValues: item.formValues,
      tags: ['imported-guest'],
      isFavorite: false,
    });
    existingHashes.add(hash);
    imported += 1;
    onProgress?.(i + 1, guestPrompts.length);
  }

  return { imported, skippedDuplicates, invalid };
}

// ---------------------------------------------------------------------------
// History (users/{uid}/history) & Generated Prompts Analytics Log
// ---------------------------------------------------------------------------
export async function listHistory(uid: string): Promise<PromptHistoryEntry[]> {
  const path = `users/${uid}/history`;
  try {
    const q = query(
      collection(db, 'users', uid, 'history'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PromptHistoryEntry, 'id'>),
    }));
    return items.sort((a, b) => {
      const ta = (a.createdAt as Timestamp)?.toMillis?.() || 0;
      const tb = (b.createdAt as Timestamp)?.toMillis?.() || 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addHistoryEntry(
  uid: string,
  entry: {
    title: string;
    categoryId: string;
    subcategoryId?: string;
    promptText: string;
    negativePrompt?: string;
    formValues?: Record<string, string>;
    qualityScore?: number;
    templateId?: string;
  }
): Promise<PromptHistoryEntry> {
  const id = makeSafeId('hist');
  const path = `users/${uid}/history/${id}`;
  const cleanText = entry.promptText.trim().slice(0, 25000);
  const payload = {
    ownerId: uid,
    title: (entry.title.trim() || 'Generated Prompt').slice(0, 180),
    categoryId: entry.categoryId.slice(0, 64),
    subcategoryId: (entry.subcategoryId || '').slice(0, 64),
    promptText: cleanText,
    negativePrompt: (entry.negativePrompt || '').slice(0, 4000),
    formValues: entry.formValues || {},
    qualityScore: typeof entry.qualityScore === 'number' ? Math.max(0, Math.min(100, entry.qualityScore)) : 0,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'history', id), payload);
    // Also record aggregate metadata log in generated_prompts
    const genId = makeSafeId('gen');
    await setDoc(doc(db, 'generated_prompts', genId), {
      ownerId: uid,
      categoryId: entry.categoryId.slice(0, 64),
      subcategoryId: (entry.subcategoryId || '').slice(0, 64),
      templateId: (entry.templateId || '').slice(0, 128),
      wordCount: countWords(cleanText),
      createdAt: serverTimestamp(),
    });
    return { id, ...payload, createdAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteHistoryEntry(uid: string, historyId: string): Promise<void> {
  const path = `users/${uid}/history/${historyId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'history', historyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Favorites (users/{uid}/favorites)
// ---------------------------------------------------------------------------
export async function listFavorites(uid: string): Promise<FavoriteItem[]> {
  const path = `users/${uid}/favorites`;
  try {
    const q = query(
      collection(db, 'users', uid, 'favorites'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<FavoriteItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleFavoriteItem(
  uid: string,
  item: { itemType: 'template' | 'prompt'; itemId: string; title: string; categoryId?: string },
  currentlyFavorited: boolean
): Promise<boolean> {
  const favId = `${item.itemType}_${item.itemId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 100)}`;
  const path = `users/${uid}/favorites/${favId}`;
  try {
    if (currentlyFavorited) {
      await deleteDoc(doc(db, 'users', uid, 'favorites', favId));
      return false;
    }
    await setDoc(doc(db, 'users', uid, 'favorites', favId), {
      ownerId: uid,
      itemType: item.itemType,
      itemId: item.itemId.slice(0, 128),
      title: item.title.slice(0, 180),
      categoryId: (item.categoryId || '').slice(0, 64),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Folders (users/{uid}/folders)
// ---------------------------------------------------------------------------
export async function listFolders(uid: string): Promise<PromptFolder[]> {
  const path = `users/${uid}/folders`;
  try {
    const q = query(
      collection(db, 'users', uid, 'folders'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PromptFolder, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFolder(
  uid: string,
  data: { name: string; description?: string; color: string }
): Promise<PromptFolder> {
  const id = makeSafeId('fld');
  const path = `users/${uid}/folders/${id}`;
  const payload = {
    ownerId: uid,
    name: data.name.trim().slice(0, 80) || 'New Folder',
    description: (data.description || '').trim().slice(0, 300),
    color: data.color.slice(0, 32) || 'violet',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'folders', id), payload);
    return { id, ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFolder(
  uid: string,
  folderId: string,
  updates: { name?: string; description?: string; color?: string }
): Promise<void> {
  const path = `users/${uid}/folders/${folderId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 80);
    if (updates.description !== undefined) payload.description = updates.description.trim().slice(0, 300);
    if (updates.color !== undefined) payload.color = updates.color.slice(0, 32);
    await updateDoc(doc(db, 'users', uid, 'folders', folderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFolder(uid: string, folderId: string): Promise<void> {
  const path = `users/${uid}/folders/${folderId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'folders', folderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Data Export & Account Deletion (Privacy Compliance)
// ---------------------------------------------------------------------------
export async function exportUserAccountData(uid: string) {
  const [profileSnap, prompts, history, favorites, folders] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    listSavedPrompts(uid),
    listHistory(uid),
    listFavorites(uid),
    listFolders(uid),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    profile: profileSnap.exists() ? profileSnap.data() : null,
    savedPrompts: prompts,
    history,
    favorites,
    folders,
  };
}

export async function deleteAllUserAccountData(uid: string): Promise<void> {
  const [prompts, history, favorites, folders] = await Promise.all([
    listSavedPrompts(uid),
    listHistory(uid),
    listFavorites(uid),
    listFolders(uid),
  ]);

  const batch = writeBatch(db);
  prompts.forEach((p) => batch.delete(doc(db, 'users', uid, 'saved_prompts', p.id)));
  history.forEach((h) => batch.delete(doc(db, 'users', uid, 'history', h.id)));
  favorites.forEach((f) => batch.delete(doc(db, 'users', uid, 'favorites', f.id)));
  folders.forEach((f) => batch.delete(doc(db, 'users', uid, 'folders', f.id)));
  batch.delete(doc(db, 'users', uid));

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

// ---------------------------------------------------------------------------
// Public Catalog Loading & Template Usage
// ---------------------------------------------------------------------------
export async function loadPublicCatalog(includeUnpublished = false): Promise<{
  categories: PromptCategory[];
  subcategories: PromptSubcategory[];
  templates: PromptTemplate[];
  fields: TemplateFieldConfig[];
  fromFirestore: boolean;
}> {
  try {
    const catQuery = includeUnpublished
      ? query(collection(db, 'categories'), limit(100))
      : query(collection(db, 'categories'), where('enabled', '==', true), limit(100));

    const subQuery = includeUnpublished
      ? query(collection(db, 'subcategories'), limit(200))
      : query(collection(db, 'subcategories'), where('enabled', '==', true), limit(200));

    const tplQuery = includeUnpublished
      ? query(collection(db, 'templates'), limit(200))
      : query(collection(db, 'templates'), where('published', '==', true), limit(200));

    const fieldQuery = query(collection(db, 'template_fields'), limit(300));

    const [catSnap, subSnap, tplSnap, fieldSnap] = await Promise.all([
      getDocs(catQuery),
      getDocs(subQuery),
      getDocs(tplQuery),
      getDocs(fieldQuery),
    ]);

    const fsCats = catSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PromptCategory, 'id'>) }));
    const fsSubs = subSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PromptSubcategory, 'id'>) }));
    const fsTpls = tplSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PromptTemplate, 'id'>) }));
    const fsFields = fieldSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TemplateFieldConfig, 'id'>) }));

    const mergeById = <T extends { id: string }>(defaults: T[], remote: T[]): T[] => {
      if (remote.length === 0) return defaults;
      const map = new Map<string, T>();
      defaults.forEach((d) => map.set(d.id, d));
      remote.forEach((r) => map.set(r.id, r));
      return Array.from(map.values());
    };

    return {
      categories: (fsCats.length > 0 ? fsCats : DEFAULT_CATEGORIES).sort((a, b) => a.sortOrder - b.sortOrder),
      subcategories: (fsSubs.length > 0 ? fsSubs : DEFAULT_SUBCATEGORIES).sort((a, b) => a.sortOrder - b.sortOrder),
      templates: mergeById(DEFAULT_TEMPLATES, fsTpls).filter((t) => includeUnpublished || t.published),
      fields: mergeById(DEFAULT_TEMPLATE_FIELDS, fsFields).sort((a, b) => a.sortOrder - b.sortOrder),
      fromFirestore: fsCats.length > 0 || fsTpls.length > 0,
    };
  } catch {
    return {
      categories: DEFAULT_CATEGORIES,
      subcategories: DEFAULT_SUBCATEGORIES,
      templates: DEFAULT_TEMPLATES,
      fields: DEFAULT_TEMPLATE_FIELDS,
      fromFirestore: false,
    };
  }
}

export async function incrementTemplateUsage(templateId: string, currentCount: number): Promise<void> {
  try {
    const ref = doc(db, 'templates', templateId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, { usageCount: (snap.data().usageCount ?? currentCount) + 1 });
  } catch {
    // Non-blocking counter increment
  }
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------
export async function submitUserReport(
  uid: string,
  input: { targetType: UserReport['targetType']; targetId?: string; reason: string }
): Promise<void> {
  const id = makeSafeId('rep');
  const path = `reports/${id}`;
  try {
    await setDoc(doc(db, 'reports', id), {
      reporterUid: uid,
      targetType: input.targetType,
      targetId: (input.targetId || '').slice(0, 128),
      reason: input.reason.trim().slice(0, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------------------------------------------------------------------------
// Admin Panel Operations (Enforced Server-Side via Firestore Rules)
// ---------------------------------------------------------------------------
export async function adminWriteAuditLog(
  actor: { uid: string; email?: string | null },
  entry: { action: string; targetCollection: string; targetId?: string; details?: string }
): Promise<void> {
  const id = makeSafeId('aud');
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      actorUid: actor.uid,
      actorEmail: (actor.email || '').slice(0, 254),
      action: entry.action.slice(0, 120),
      targetCollection: entry.targetCollection.slice(0, 64),
      targetId: (entry.targetId || '').slice(0, 128),
      details: (entry.details || '').slice(0, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `audit_logs/${id}`);
  }
}

export async function adminSeedStarterCatalog(actor: { uid: string; email?: string | null }): Promise<{
  categories: number;
  subcategories: number;
  templates: number;
  fields: number;
}> {
  // Batch in chunks of <= 400 writes (Firestore batch limit is 500)
  const writeChunked = async (
    items: Array<{ col: string; id: string; data: Record<string, unknown> }>
  ) => {
    for (let i = 0; i < items.length; i += 350) {
      const batch = writeBatch(db);
      items.slice(i, i + 350).forEach((item) => {
        batch.set(doc(db, item.col, item.id), item.data);
      });
      await batch.commit();
    }
  };

  const ops: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];

  DEFAULT_CATEGORIES.forEach((cat) => {
    ops.push({
      col: 'categories',
      id: cat.id,
      data: {
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        accent: cat.accent || 'violet',
        enabled: cat.enabled,
        sortOrder: cat.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  });

  DEFAULT_SUBCATEGORIES.forEach((sub) => {
    ops.push({
      col: 'subcategories',
      id: sub.id,
      data: {
        categoryId: sub.categoryId,
        slug: sub.slug,
        name: sub.name,
        description: sub.description || '',
        enabled: sub.enabled,
        sortOrder: sub.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  });

  DEFAULT_TEMPLATES.forEach((tpl) => {
    ops.push({
      col: 'templates',
      id: tpl.id,
      data: {
        slug: tpl.slug,
        title: tpl.title,
        summary: tpl.summary,
        categoryId: tpl.categoryId,
        subcategoryId: tpl.subcategoryId || '',
        templateBody: tpl.templateBody,
        defaultValues: tpl.defaultValues || {},
        tags: tpl.tags || [],
        featured: tpl.featured,
        published: tpl.published,
        usageCount: tpl.usageCount,
        version: tpl.version,
        versions: tpl.versions || [],
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  });

  DEFAULT_TEMPLATE_FIELDS.forEach((field) => {
    const fieldPayload: Record<string, unknown> = {
      categoryId: field.categoryId,
      key: field.key,
      label: field.label,
      fieldType: field.fieldType,
      placeholder: field.placeholder || '',
      helpText: field.helpText || '',
      required: field.required,
      sortOrder: field.sortOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (field.options && field.options.length > 0) {
      fieldPayload.options = field.options;
    }
    ops.push({ col: 'template_fields', id: field.id, data: fieldPayload });
  });

  try {
    await writeChunked(ops);
    await adminWriteAuditLog(actor, {
      action: 'seed_starter_catalog',
      targetCollection: 'templates',
      details: `Seeded ${DEFAULT_CATEGORIES.length} categories, ${DEFAULT_SUBCATEGORIES.length} subcategories, ${DEFAULT_TEMPLATES.length} templates, and ${DEFAULT_TEMPLATE_FIELDS.length} fields.`,
    });
    return {
      categories: DEFAULT_CATEGORIES.length,
      subcategories: DEFAULT_SUBCATEGORIES.length,
      templates: DEFAULT_TEMPLATES.length,
      fields: DEFAULT_TEMPLATE_FIELDS.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'catalog_seed');
  }
}

export async function adminListUsers(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(150)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function adminUpdateUserStatus(
  actor: { uid: string; email?: string | null },
  targetUid: string,
  updates: { status?: 'active' | 'suspended'; role?: 'user' | 'admin' | 'moderator' }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    await adminWriteAuditLog(actor, {
      action: 'update_user_account',
      targetCollection: 'users',
      targetId: targetUid,
      details: `Updated user fields: ${Object.keys(updates).join(', ')}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function adminUpsertCategory(
  actor: { uid: string; email?: string | null },
  category: Omit<PromptCategory, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = isNew ? slugify(category.slug || category.name) : category.id;
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', id), {
        slug: slugify(category.slug || category.name),
        name: category.name.trim().slice(0, 80),
        description: category.description.trim().slice(0, 400),
        icon: category.icon.trim().slice(0, 48) || 'Layers',
        accent: category.accent || 'violet',
        enabled: Boolean(category.enabled),
        sortOrder: Number(category.sortOrder) || 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'categories', id), {
        slug: slugify(category.slug || category.name),
        name: category.name.trim().slice(0, 80),
        description: category.description.trim().slice(0, 400),
        icon: category.icon.trim().slice(0, 48) || 'Layers',
        accent: category.accent || 'violet',
        enabled: Boolean(category.enabled),
        sortOrder: Number(category.sortOrder) || 1,
        updatedAt: serverTimestamp(),
      });
    }
    await adminWriteAuditLog(actor, {
      action: isNew ? 'create_category' : 'update_category',
      targetCollection: 'categories',
      targetId: id,
      details: `Category "${category.name}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
  }
}

export async function adminDeleteCategory(
  actor: { uid: string; email?: string | null },
  categoryId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
    await adminWriteAuditLog(actor, {
      action: 'delete_category',
      targetCollection: 'categories',
      targetId: categoryId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function adminUpsertSubcategory(
  actor: { uid: string; email?: string | null },
  sub: Omit<PromptSubcategory, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const cleanSlug = slugify(sub.slug || sub.name);
  const id = isNew ? `${sub.categoryId}_${cleanSlug}` : sub.id;
  try {
    if (isNew) {
      await setDoc(doc(db, 'subcategories', id), {
        categoryId: sub.categoryId,
        slug: cleanSlug,
        name: sub.name.trim().slice(0, 80),
        description: (sub.description || '').trim().slice(0, 400),
        enabled: Boolean(sub.enabled),
        sortOrder: Number(sub.sortOrder) || 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'subcategories', id), {
        categoryId: sub.categoryId,
        slug: cleanSlug,
        name: sub.name.trim().slice(0, 80),
        description: (sub.description || '').trim().slice(0, 400),
        enabled: Boolean(sub.enabled),
        sortOrder: Number(sub.sortOrder) || 1,
        updatedAt: serverTimestamp(),
      });
    }
    await adminWriteAuditLog(actor, {
      action: isNew ? 'create_subcategory' : 'update_subcategory',
      targetCollection: 'subcategories',
      targetId: id,
      details: `Subcategory "${sub.name}" under ${sub.categoryId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `subcategories/${id}`);
  }
}

export async function adminDeleteSubcategory(
  actor: { uid: string; email?: string | null },
  subcategoryId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'subcategories', subcategoryId));
    await adminWriteAuditLog(actor, {
      action: 'delete_subcategory',
      targetCollection: 'subcategories',
      targetId: subcategoryId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `subcategories/${subcategoryId}`);
  }
}

export async function adminUpsertTemplate(
  actor: { uid: string; email?: string | null },
  template: PromptTemplate,
  isNew: boolean
): Promise<void> {
  const cleanSlug = slugify(template.slug || template.title);
  const id = isNew ? `tpl-${cleanSlug}-${Date.now().toString(36).slice(-4)}` : template.id;
  try {
    const ref = doc(db, 'templates', id);
    const existingSnap = isNew ? null : await getDoc(ref);

    if (isNew || !existingSnap?.exists()) {
      await setDoc(ref, {
        slug: cleanSlug,
        title: template.title.trim().slice(0, 140),
        summary: template.summary.trim().slice(0, 500),
        categoryId: template.categoryId,
        subcategoryId: template.subcategoryId || '',
        templateBody: template.templateBody.trim().slice(0, 15000),
        defaultValues: template.defaultValues || {},
        tags: (template.tags || []).slice(0, 12),
        featured: Boolean(template.featured),
        published: Boolean(template.published),
        usageCount: Number(template.usageCount) || 0,
        version: 1,
        versions: [],
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prev = existingSnap.data() as PromptTemplate;
      const nextVersion = (prev.version || 1) + 1;
      const prevVersions = Array.isArray(prev.versions) ? prev.versions : [];
      const snapshot = {
        version: prev.version || 1,
        title: prev.title,
        summary: prev.summary,
        templateBody: prev.templateBody,
        savedAt: new Date().toISOString(),
        savedBy: actor.email || actor.uid,
      };
      const updatedVersions = [snapshot, ...prevVersions].slice(0, 15);
      await updateDoc(ref, {
        slug: cleanSlug,
        title: template.title.trim().slice(0, 140),
        summary: template.summary.trim().slice(0, 500),
        categoryId: template.categoryId,
        subcategoryId: template.subcategoryId || '',
        templateBody: template.templateBody.trim().slice(0, 15000),
        defaultValues: template.defaultValues || {},
        tags: (template.tags || []).slice(0, 12),
        featured: Boolean(template.featured),
        published: Boolean(template.published),
        usageCount: Number(template.usageCount ?? prev.usageCount) || 0,
        version: nextVersion,
        versions: updatedVersions,
        updatedAt: serverTimestamp(),
      });
    }

    await adminWriteAuditLog(actor, {
      action: isNew ? 'create_template' : 'update_template',
      targetCollection: 'templates',
      targetId: id,
      details: `Template "${template.title}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `templates/${id}`);
  }
}

export async function adminDeleteTemplate(
  actor: { uid: string; email?: string | null },
  templateId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'templates', templateId));
    await adminWriteAuditLog(actor, {
      action: 'delete_template',
      targetCollection: 'templates',
      targetId: templateId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `templates/${templateId}`);
  }
}

export async function adminUpsertField(
  actor: { uid: string; email?: string | null },
  field: Omit<TemplateFieldConfig, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const safeKey = field.key.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 64) || 'customField';
  const id = isNew ? `${field.categoryId}_${safeKey}` : field.id;
  const payload: Record<string, unknown> = {
    categoryId: field.categoryId,
    key: safeKey,
    label: field.label.trim().slice(0, 100),
    fieldType: field.fieldType,
    placeholder: (field.placeholder || '').trim().slice(0, 300),
    helpText: (field.helpText || '').trim().slice(0, 300),
    required: Boolean(field.required),
    sortOrder: Number(field.sortOrder) || 1,
    updatedAt: serverTimestamp(),
  };
  if (field.options && field.options.length > 0) {
    payload.options = field.options.slice(0, 50);
  }
  if (field.visibleWhenField) {
    payload.visibleWhenField = field.visibleWhenField.slice(0, 64);
    payload.visibleWhenValue = (field.visibleWhenValue || '').slice(0, 120);
  }

  try {
    if (isNew) {
      await setDoc(doc(db, 'template_fields', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'template_fields', id), payload);
    }
    await adminWriteAuditLog(actor, {
      action: isNew ? 'create_template_field' : 'update_template_field',
      targetCollection: 'template_fields',
      targetId: id,
      details: `Field "${field.label}" (${field.categoryId})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `template_fields/${id}`);
  }
}

export async function adminDeleteField(
  actor: { uid: string; email?: string | null },
  fieldId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'template_fields', fieldId));
    await adminWriteAuditLog(actor, {
      action: 'delete_template_field',
      targetCollection: 'template_fields',
      targetId: fieldId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `template_fields/${fieldId}`);
  }
}

export async function adminListRoles(): Promise<AdminRole[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admin_roles'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminRole, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_roles');
  }
}

export async function adminGrantRole(
  actor: { uid: string; email?: string | null },
  roleData: { uid: string; email: string; role: AdminRole['role']; permissions: string[] }
): Promise<void> {
  const safeUid = roleData.uid.trim();
  try {
    const ref = doc(db, 'admin_roles', safeUid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        email: roleData.email.trim().slice(0, 254),
        role: roleData.role,
        permissions: roleData.permissions.slice(0, 20),
        grantedBy: actor.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: safeUid,
        email: roleData.email.trim().slice(0, 254),
        role: roleData.role,
        permissions: roleData.permissions.slice(0, 20),
        grantedBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await adminWriteAuditLog(actor, {
      action: 'grant_admin_role',
      targetCollection: 'admin_roles',
      targetId: safeUid,
      details: `Assigned ${roleData.role} to ${roleData.email}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admin_roles/${safeUid}`);
  }
}

export async function adminRevokeRole(
  actor: { uid: string; email?: string | null },
  targetUid: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admin_roles', targetUid));
    await adminWriteAuditLog(actor, {
      action: 'revoke_admin_role',
      targetCollection: 'admin_roles',
      targetId: targetUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admin_roles/${targetUid}`);
  }
}

export async function getPublicSiteSettings(): Promise<SiteSetting> {
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'public_config'));
    if (snap.exists()) {
      return snap.data() as SiteSetting;
    }
  } catch {
    // Fallback to defaults if not configured yet
  }
  return {
    key: 'public_config',
    siteName: 'PromptCraft',
    tagline: 'Create Better Prompts. Get Better Results.',
    guestModeEnabled: true,
    maintenanceMode: false,
    announcement: '',
  };
}

export async function adminSaveSiteSettings(
  actor: { uid: string; email?: string | null },
  settings: Omit<SiteSetting, 'updatedAt' | 'updatedBy'>
): Promise<void> {
  const ref = doc(db, 'site_settings', 'public_config');
  try {
    const snap = await getDoc(ref);
    const payload = {
      key: 'public_config',
      siteName: settings.siteName.trim().slice(0, 100) || 'PromptCraft',
      tagline: (settings.tagline || '').trim().slice(0, 240),
      guestModeEnabled: Boolean(settings.guestModeEnabled),
      maintenanceMode: Boolean(settings.maintenanceMode),
      announcement: (settings.announcement || '').trim().slice(0, 400),
      updatedBy: actor.uid,
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      const { key: _omitKey, ...updatePayload } = payload;
      await updateDoc(ref, updatePayload);
    } else {
      await setDoc(ref, payload);
    }
    await adminWriteAuditLog(actor, {
      action: 'update_site_settings',
      targetCollection: 'site_settings',
      targetId: 'public_config',
      details: `GuestMode=${payload.guestModeEnabled}, Maintenance=${payload.maintenanceMode}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_settings/public_config');
  }
}

export async function adminListAuditLogs(): Promise<AuditLog[]> {
  try {
    const q = query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) }));
  } catch {
    const snap = await getDocs(query(collection(db, 'audit_logs'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) }));
  }
}

export async function adminGetAnalyticsSummary() {
  try {
    const [usersSnap, genSnap, tplSnap, reportsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(200))),
      getDocs(query(collection(db, 'generated_prompts'), limit(300))),
      getDocs(query(collection(db, 'templates'), limit(200))),
      getDocs(query(collection(db, 'reports'), limit(100))),
    ]);

    const categoryUsage: Record<string, number> = {};
    genSnap.docs.forEach((d) => {
      const cat = String(d.data().categoryId || 'custom');
      categoryUsage[cat] = (categoryUsage[cat] || 0) + 1;
    });

    const templates = tplSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PromptTemplate, 'id'>),
    }));

    return {
      totalUsers: usersSnap.size,
      totalGeneratedLogs: genSnap.size,
      totalTemplatesInDb: tplSnap.size,
      openReports: reportsSnap.docs.filter((d) => d.data().status === 'open').length,
      categoryUsage,
      topTemplates: [...templates].sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0)).slice(0, 6),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'analytics_summary');
  }
}
