export type CategorySlug =
  | 'image'
  | 'video'
  | 'coding'
  | 'writing'
  | 'business'
  | 'game'
  | 'audio'
  | 'education'
  | 'agents'
  | 'custom';

export type FieldType = 'text' | 'textarea' | 'select' | 'multiselect' | 'number' | 'toggle';

export interface PromptCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  accent?: string;
  enabled: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PromptSubcategory {
  id: string;
  categoryId: string;
  slug: string;
  name: string;
  description?: string;
  enabled: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TemplateFieldConfig {
  id: string;
  categoryId: string;
  key: string;
  label: string;
  fieldType: FieldType;
  placeholder?: string;
  helpText?: string;
  required: boolean;
  options?: string[];
  visibleWhenField?: string;
  visibleWhenValue?: string;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TemplateVersionSnapshot {
  version: number;
  title: string;
  summary: string;
  templateBody: string;
  savedAt: string;
  savedBy?: string;
}

export interface PromptTemplate {
  id: string;
  slug: string;
  title: string;
  summary: string;
  categoryId: string;
  subcategoryId?: string;
  templateBody: string;
  defaultValues?: Record<string, string>;
  tags?: string[];
  featured: boolean;
  published: boolean;
  usageCount: number;
  version: number;
  versions?: TemplateVersionSnapshot[];
  createdBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: 'user' | 'admin' | 'moderator';
  status: 'active' | 'suspended';
  preferences?: {
    defaultCategory?: string;
    autoSaveDrafts?: boolean;
    compactOutput?: boolean;
    outputStyle?: 'structured' | 'prose';
  };
  createdAt?: unknown;
  lastLoginAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedPrompt {
  id: string;
  ownerId: string;
  title: string;
  categoryId: string;
  subcategoryId?: string;
  templateId?: string;
  folderId?: string;
  promptText: string;
  negativePrompt?: string;
  formValues?: Record<string, string>;
  tags?: string[];
  isFavorite: boolean;
  wordCount?: number;
  charCount?: number;
  sourceHash?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PromptHistoryEntry {
  id: string;
  ownerId: string;
  title: string;
  categoryId: string;
  subcategoryId?: string;
  promptText: string;
  negativePrompt?: string;
  formValues?: Record<string, string>;
  qualityScore?: number;
  createdAt?: unknown;
}

export interface FavoriteItem {
  id: string;
  ownerId: string;
  itemType: 'template' | 'prompt';
  itemId: string;
  title: string;
  categoryId?: string;
  createdAt?: unknown;
}

export interface PromptFolder {
  id: string;
  ownerId: string;
  name: string;
  description?: string;
  color: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminRole {
  id: string;
  uid: string;
  email: string;
  role: 'super_admin' | 'admin' | 'moderator';
  permissions: string[];
  grantedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSetting {
  key: string;
  siteName: string;
  tagline?: string;
  guestModeEnabled: boolean;
  maintenanceMode: boolean;
  announcement?: string;
  updatedBy?: string;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetCollection: string;
  targetId?: string;
  details?: string;
  createdAt?: unknown;
}

export interface UserReport {
  id: string;
  reporterUid: string;
  targetType: 'template' | 'prompt' | 'bug' | 'other';
  targetId?: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GuestLocalPrompt {
  id: string;
  title: string;
  categoryId: string;
  subcategoryId?: string;
  promptText: string;
  negativePrompt?: string;
  formValues?: Record<string, string>;
  sourceHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface PromptSection {
  id: string;
  label: string;
  content: string;
}

export interface QualityCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'missing';
  detail: string;
}

export interface PromptGenerationResult {
  promptText: string;
  negativePrompt: string;
  sections: PromptSection[];
  wordCount: number;
  charCount: number;
  estimatedTokens: number;
  checklist: QualityCheckItem[];
  readinessScore: number;
  warnings: string[];
  suggestions: string[];
}

export interface PromptVariation {
  id: string;
  name: string;
  description: string;
  promptText: string;
  negativePrompt: string;
  wordCount: number;
}
