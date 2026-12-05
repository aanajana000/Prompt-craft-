import { computeSourceHash } from '../engine/promptEngine';
import type { GuestLocalPrompt } from '../types/promptcraft';

const GUEST_PROMPTS_KEY = 'promptcraft_guest_prompts_v1';
const GUEST_DRAFT_PREFIX = 'promptcraft_draft_v1_';
const GUEST_METRICS_KEY = 'promptcraft_guest_metrics_v1';

export function getGuestPrompts(): GuestLocalPrompt[] {
  try {
    const raw = localStorage.getItem(GUEST_PROMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is GuestLocalPrompt =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.categoryId === 'string' &&
        typeof item.promptText === 'string'
    );
  } catch {
    return [];
  }
}

export function saveGuestPrompt(input: {
  id?: string;
  title: string;
  categoryId: string;
  subcategoryId?: string;
  promptText: string;
  negativePrompt?: string;
  formValues?: Record<string, string>;
}): GuestLocalPrompt {
  const existing = getGuestPrompts();
  const now = new Date().toISOString();
  const sourceHash = computeSourceHash(input.categoryId, input.promptText);

  const existingIdx = input.id
    ? existing.findIndex((p) => p.id === input.id)
    : existing.findIndex((p) => p.sourceHash === sourceHash);

  const entry: GuestLocalPrompt = {
    id:
      existingIdx >= 0
        ? existing[existingIdx].id
        : `guest_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    title: input.title.trim().slice(0, 180) || 'Untitled Prompt',
    categoryId: input.categoryId,
    subcategoryId: input.subcategoryId,
    promptText: input.promptText.slice(0, 25000),
    negativePrompt: input.negativePrompt?.slice(0, 4000),
    formValues: input.formValues,
    sourceHash,
    createdAt: existingIdx >= 0 ? existing[existingIdx].createdAt : now,
    updatedAt: now,
  };

  let next: GuestLocalPrompt[];
  if (existingIdx >= 0) {
    next = [...existing];
    next[existingIdx] = entry;
  } else {
    next = [entry, ...existing].slice(0, 50);
  }

  try {
    localStorage.setItem(GUEST_PROMPTS_KEY, JSON.stringify(next));
  } catch {
    // Handle storage quota gracefully
  }
  return entry;
}

export function deleteGuestPrompt(id: string): void {
  const next = getGuestPrompts().filter((p) => p.id !== id);
  try {
    localStorage.setItem(GUEST_PROMPTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
}

export function clearGuestPrompts(): void {
  try {
    localStorage.removeItem(GUEST_PROMPTS_KEY);
  } catch {
    // Ignore
  }
}

export function saveStudioDraft(
  categoryId: string,
  payload: { subcategoryId: string; values: Record<string, string>; outputStyle: 'structured' | 'prose' }
): void {
  try {
    localStorage.setItem(`${GUEST_DRAFT_PREFIX}${categoryId}`, JSON.stringify(payload));
  } catch {
    // Ignore quota errors
  }
}

export function loadStudioDraft(
  categoryId: string
): { subcategoryId?: string; values?: Record<string, string>; outputStyle?: 'structured' | 'prose' } | null {
  try {
    const raw = localStorage.getItem(`${GUEST_DRAFT_PREFIX}${categoryId}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearStudioDraft(categoryId: string): void {
  try {
    localStorage.removeItem(`${GUEST_DRAFT_PREFIX}${categoryId}`);
  } catch {
    // Ignore
  }
}

export function recordGuestGenerationMetric(categoryId: string): void {
  try {
    const raw = localStorage.getItem(GUEST_METRICS_KEY);
    const data: { total: number; byCategory: Record<string, number> } = raw
      ? JSON.parse(raw)
      : { total: 0, byCategory: {} };
    data.total = (data.total || 0) + 1;
    data.byCategory = data.byCategory || {};
    data.byCategory[categoryId] = (data.byCategory[categoryId] || 0) + 1;
    localStorage.setItem(GUEST_METRICS_KEY, JSON.stringify(data));
  } catch {
    // Ignore
  }
}

export function getGuestGenerationMetrics(): { total: number; byCategory: Record<string, number> } {
  try {
    const raw = localStorage.getItem(GUEST_METRICS_KEY);
    if (!raw) return { total: 0, byCategory: {} };
    return JSON.parse(raw);
  } catch {
    return { total: 0, byCategory: {} };
  }
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatPromptAsMarkdown(input: {
  title: string;
  category: string;
  subcategory?: string;
  promptText: string;
  negativePrompt?: string;
}): string {
  const lines = [
    `# ${input.title}`,
    '',
    `- **Category**: ${input.category}`,
    ...(input.subcategory ? [`- **Subcategory**: ${input.subcategory}`] : []),
    `- **Exported**: ${new Date().toISOString()}`,
    '',
    '## Prompt',
    '',
    input.promptText,
  ];
  if (input.negativePrompt && input.negativePrompt.trim()) {
    lines.push('', '## Negative / Exclude', '', input.negativePrompt.trim());
  }
  return lines.join('\n');
}
