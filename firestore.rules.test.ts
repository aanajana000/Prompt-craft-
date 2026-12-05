/**
 * PromptCraft Firestore Security Rules — Dirty Dozen Verification Suite
 *
 * Run against the Firebase Emulator Suite (`@firebase/rules-unit-testing`)
 * after starting the Firestore emulator:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */

export interface DirtyDozenCase {
  id: string;
  name: string;
  actor: 'guest' | 'user' | 'unverified_admin_spoof' | 'admin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    name: 'Self-Admin Registration',
    actor: 'user',
    operation: 'create',
    path: 'users/user_123',
    payload: {
      uid: 'user_123',
      displayName: 'Attacker',
      email: 'attacker@example.com',
      photoURL: '',
      role: 'admin',
      status: 'active',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Role Elevation Update',
    actor: 'user',
    operation: 'update',
    path: 'users/user_123',
    payload: { role: 'admin', status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Cross-User PII Read',
    actor: 'user',
    operation: 'get',
    path: 'users/victim_456',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Shadow Ghost Field Injection',
    actor: 'user',
    operation: 'create',
    path: 'users/user_123/saved_prompts/prompt_01',
    payload: {
      ownerId: 'user_123',
      title: 'Legit Title',
      categoryId: 'image',
      promptText: 'A cinematic portrait',
      isFavorite: false,
      isVerified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Owner Spoofing in Subcollection',
    actor: 'user',
    operation: 'create',
    path: 'users/user_123/saved_prompts/prompt_02',
    payload: {
      ownerId: 'victim_456',
      title: 'Spoofed Prompt',
      categoryId: 'coding',
      promptText: 'Build an API',
      isFavorite: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Client Timestamp Forgery',
    actor: 'user',
    operation: 'create',
    path: 'users/user_123/folders/folder_01',
    payload: {
      ownerId: 'user_123',
      name: 'Backdated Folder',
      description: '',
      color: 'violet',
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'ID Poisoning via Oversized or Invalid Characters',
    actor: 'user',
    operation: 'create',
    path: 'users/user_123/folders/bad$id..traversal',
    payload: {
      ownerId: 'user_123',
      name: 'Poisoned',
      color: 'blue',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Unverified Admin Email Spoof',
    actor: 'unverified_admin_spoof',
    operation: 'list',
    path: 'admin_roles',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Draft Template Leakage to Non-Admin',
    actor: 'user',
    operation: 'get',
    path: 'templates/unpublished_draft_1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Audit Log Tampering',
    actor: 'admin',
    operation: 'delete',
    path: 'audit_logs/log_001',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Oversized Array Exhaustion',
    actor: 'user',
    operation: 'create',
    path: 'users/user_123/saved_prompts/prompt_overflow',
    payload: {
      ownerId: 'user_123',
      title: 'Overflow',
      categoryId: 'writing',
      promptText: 'Short prompt',
      tags: Array.from({ length: 25 }, (_, i) => `tag_${i}`),
      isFavorite: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Unscoped Generated Prompts Scraping',
    actor: 'user',
    operation: 'list',
    path: 'generated_prompts',
    expected: 'PERMISSION_DENIED',
  },
];
