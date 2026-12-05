import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  CheckCircle2,
  Columns2,
  Copy,
  Download,
  FileDown,
  GitBranch,
  Info,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { CategoryIcon } from '../components/CategoryIcon';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import { NEGATIVE_PROMPT_PRESETS } from '../data/catalog';
import {
  countWords,
  estimateTokens,
  generatePrompt,
  generatePromptVariations,
  improvePromptValues,
} from '../engine/promptEngine';
import {
  addHistoryEntry,
  createSavedPrompt,
  incrementTemplateUsage,
  listFolders,
} from '../lib/firestoreService';
import {
  clearStudioDraft,
  downloadTextFile,
  formatPromptAsMarkdown,
  loadStudioDraft,
  recordGuestGenerationMetric,
  saveGuestPrompt,
  saveStudioDraft,
} from '../lib/guestStorage';
import type {
  PromptFolder,
  PromptVariation,
} from '../types/promptcraft';

export function StudioPage() {
  const { category: routeCategory } = useParams<{ category?: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const { user, openLoginPrompt } = useAuth();
  const { categories, subcategories, fields, templates } = useCatalog();

  const activeCategorySlug = useMemo(() => {
    const requested = routeCategory || 'image';
    const exists = categories.some((c) => c.slug === requested);
    return exists ? requested : categories[0]?.slug || 'image';
  }, [routeCategory, categories]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === activeCategorySlug) || categories[0],
    [categories, activeCategorySlug]
  );

  const categorySubcategories = useMemo(
    () => subcategories.filter((s) => s.categoryId === activeCategorySlug && s.enabled),
    [subcategories, activeCategorySlug]
  );

  const categoryFields = useMemo(
    () =>
      fields
        .filter((f) => f.categoryId === activeCategorySlug)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [fields, activeCategorySlug]
  );

  const categoryTemplates = useMemo(
    () => templates.filter((t) => t.categoryId === activeCategorySlug && t.published),
    [templates, activeCategorySlug]
  );

  const [subcategoryId, setSubcategoryId] = useState<string>('');
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [outputStyle, setOutputStyle] = useState<'structured' | 'prose'>(
    activeCategorySlug === 'image' || activeCategorySlug === 'video' ? 'prose' : 'structured'
  );
  const [sectionOrder, setSectionOrder] = useState<string[]>([]);
  const [editedOutput, setEditedOutput] = useState<string>('');
  const [isManualEdit, setIsManualEdit] = useState(false);

  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [improvementNotes, setImprovementNotes] = useState<string[]>([]);
  const [variations, setVariations] = useState<PromptVariation[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [compareLeftId, setCompareLeftId] = useState<string>('current');
  const [compareRightId, setCompareRightId] = useState<string>('var-prose');

  // Cloud Save modal state
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  const [saveFolderId, setSaveFolderId] = useState('');
  const [saveTags, setSaveTags] = useState('');
  const [folders, setFolders] = useState<PromptFolder[]>([]);
  const [savingCloud, setSavingCloud] = useState(false);

  const [regeneratingApi, setRegeneratingApi] = useState(false);

  // Hydrate folders when signed in
  useEffect(() => {
    if (!user) {
      setFolders([]);
      return;
    }
    listFolders(user.uid)
      .then(setFolders)
      .catch(() => {});
  }, [user]);

  // Initialize form state when category, query params, or preloaded prompt changes
  useEffect(() => {
    const templateSlug = searchParams.get('template');
    const ideaParam = searchParams.get('idea');
    const state = location.state as {
      preloadPrompt?: {
        title?: string;
        subcategoryId?: string;
        promptText?: string;
        negativePrompt?: string;
        formValues?: Record<string, string>;
      };
    } | null;

    setSectionOrder([]);
    setImprovementNotes([]);
    setVariations([]);
    setIsManualEdit(false);
    setOutputStyle(activeCategorySlug === 'image' || activeCategorySlug === 'video' ? 'prose' : 'structured');

    if (state?.preloadPrompt) {
      const p = state.preloadPrompt;
      setSubcategoryId(p.subcategoryId || categorySubcategories[0]?.id || '');
      if (p.formValues && Object.keys(p.formValues).length > 0) {
        setFormValues(p.formValues);
      } else {
        const primaryKey = categoryFields[0]?.key || 'task';
        setFormValues({
          [primaryKey]: p.promptText || '',
          ...(p.negativePrompt ? { negativePrompt: p.negativePrompt } : {}),
        });
      }
      if (p.promptText) {
        setEditedOutput(p.promptText);
        setIsManualEdit(true);
      }
      setSaveTitle(p.title || '');
      return;
    }

    if (templateSlug) {
      const matchedTpl = templates.find((t) => t.slug === templateSlug);
      if (matchedTpl) {
        setSubcategoryId(matchedTpl.subcategoryId || categorySubcategories[0]?.id || '');
        setFormValues({ ...(matchedTpl.defaultValues || {}) });
        setSaveTitle(matchedTpl.title);
        if (user) {
          void incrementTemplateUsage(matchedTpl.id, matchedTpl.usageCount);
        }
        return;
      }
    }

    const savedDraft = loadStudioDraft(activeCategorySlug);
    if (ideaParam) {
      const primaryKey = categoryFields[0]?.key || 'task';
      setSubcategoryId(categorySubcategories[0]?.id || '');
      setFormValues({ [primaryKey]: ideaParam });
      return;
    }

    if (savedDraft?.values && Object.keys(savedDraft.values).length > 0) {
      setSubcategoryId(savedDraft.subcategoryId || categorySubcategories[0]?.id || '');
      setFormValues(savedDraft.values);
      if (savedDraft.outputStyle) setOutputStyle(savedDraft.outputStyle);
      return;
    }

    setSubcategoryId(categorySubcategories[0]?.id || '');
    setFormValues({});
  }, [activeCategorySlug, searchParams, location.state, templates, categorySubcategories.length]);

  // Auto-save draft to Local Storage (debounced)
  useEffect(() => {
    const hasAnyValue = Object.values(formValues).some((v) => v && v.trim().length > 0);
    if (!hasAnyValue) return;
    const timer = window.setTimeout(() => {
      saveStudioDraft(activeCategorySlug, {
        subcategoryId,
        values: formValues,
        outputStyle,
      });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [activeCategorySlug, subcategoryId, formValues, outputStyle]);

  // Live deterministic prompt composition
  const generated = useMemo(
    () =>
      generatePrompt({
        categoryId: activeCategorySlug,
        subcategoryId,
        values: formValues,
        sectionOrder,
        outputStyle,
      }),
    [activeCategorySlug, subcategoryId, formValues, sectionOrder, outputStyle]
  );

  // Sync generated prompt to output editor unless user explicitly edited text manually
  useEffect(() => {
    if (!isManualEdit) {
      setEditedOutput(generated.promptText);
    }
  }, [generated.promptText, isManualEdit]);

  const activePromptText = isManualEdit ? editedOutput : generated.promptText;
  const activeWordCount = countWords(activePromptText);
  const activeCharCount = activePromptText.length;
  const activeTokens = estimateTokens(activePromptText);

  const flashStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const handleFieldChange = (key: string, val: string) => {
    setIsManualEdit(false);
    setFormValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleApplyTemplate = (slug: string) => {
    const tpl = templates.find((t) => t.slug === slug);
    if (!tpl) return;
    setIsManualEdit(false);
    setSubcategoryId(tpl.subcategoryId || categorySubcategories[0]?.id || '');
    setFormValues({ ...(tpl.defaultValues || {}) });
    setSaveTitle(tpl.title);
    flashStatus(`Loaded template "${tpl.title}"`);
    if (user) {
      void incrementTemplateUsage(tpl.id, tpl.usageCount);
    }
  };

  const handleRegenerate = useCallback(async () => {
    setIsManualEdit(false);
    setRegeneratingApi(true);
    try {
      const resp = await fetch('/api/prompts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId: activeCategorySlug,
          subcategoryId,
          values: formValues,
          sectionOrder,
          outputStyle,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setEditedOutput(data.promptText || generated.promptText);
      } else {
        setEditedOutput(generated.promptText);
      }

      const finalPrompt = generated.promptText;
      if (finalPrompt.trim()) {
        const defaultTitle =
          saveTitle.trim() ||
          `${activeCategory?.name || activeCategorySlug} — ${
            categorySubcategories.find((s) => s.id === subcategoryId)?.name || 'Custom'
          }`;

        if (user) {
          void addHistoryEntry(user.uid, {
            title: defaultTitle,
            categoryId: activeCategorySlug,
            subcategoryId,
            promptText: finalPrompt,
            negativePrompt: generated.negativePrompt,
            formValues,
            qualityScore: generated.readinessScore,
          });
        } else {
          recordGuestGenerationMetric(activeCategorySlug);
          saveGuestPrompt({
            title: defaultTitle,
            categoryId: activeCategorySlug,
            subcategoryId,
            promptText: finalPrompt,
            negativePrompt: generated.negativePrompt,
            formValues,
          });
        }
        flashStatus('Prompt generated and logged to history.');
      }
    } finally {
      setRegeneratingApi(false);
    }
  }, [
    activeCategorySlug,
    activeCategory,
    subcategoryId,
    categorySubcategories,
    formValues,
    sectionOrder,
    outputStyle,
    generated,
    saveTitle,
    user,
    flashStatus,
  ]);

  // Keyboard shortcut Ctrl/Cmd + Enter to regenerate
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        void handleRegenerate();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleRegenerate]);

  const handleCopy = async () => {
    if (!activePromptText.trim()) return;
    try {
      await navigator.clipboard.writeText(activePromptText);
      setCopied(true);
      flashStatus('Prompt copied to clipboard.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      flashStatus('Copy failed. Please select and copy manually.');
    }
  };

  const handleImprove = () => {
    const { improvedValues, changes } = improvePromptValues(activeCategorySlug, formValues);
    if (changes.length === 0) {
      flashStatus('All key structural parameters are already populated.');
      return;
    }
    setIsManualEdit(false);
    setFormValues(improvedValues);
    setImprovementNotes(changes);
    flashStatus(`Applied ${changes.length} structural improvement${changes.length === 1 ? '' : 's'}.`);
  };

  const handleGenerateVariations = () => {
    if (!activePromptText.trim()) {
      flashStatus('Fill in at least the primary field before creating variations.');
      return;
    }
    const list = generatePromptVariations({
      categoryId: activeCategorySlug,
      subcategoryId,
      values: formValues,
      sectionOrder,
      outputStyle,
    });
    setVariations(list);
    setCompareLeftId('current');
    setCompareRightId(list[1]?.id || list[0]?.id || 'var-structured');
    setShowCompareModal(true);
  };

  const handleMoveSection = (index: number, direction: -1 | 1) => {
    const currentOrder = generated.sections.map((s) => s.id);
    const target = index + direction;
    if (target < 0 || target >= currentOrder.length) return;
    const next = [...currentOrder];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setIsManualEdit(false);
    setSectionOrder(next);
  };

  const handleToggleNegativePreset = (chip: string) => {
    const negKey = activeCategorySlug === 'video' ? 'negativeInstructions' : 'negativePrompt';
    const existingVal = (formValues[negKey] || '').trim();
    const parts = existingVal
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = parts.some((p) => p.toLowerCase() === chip.toLowerCase());
    const next = exists
      ? parts.filter((p) => p.toLowerCase() !== chip.toLowerCase())
      : [...parts, chip];
    handleFieldChange(negKey, next.join(', '));
  };

  const handleDownloadTxt = () => {
    if (!activePromptText.trim()) return;
    const slug = (saveTitle || activeCategorySlug).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`${slug || 'promptcraft'}-prompt.txt`, activePromptText);
    flashStatus('Downloaded TXT file.');
  };

  const handleDownloadMd = () => {
    if (!activePromptText.trim()) return;
    const subName = categorySubcategories.find((s) => s.id === subcategoryId)?.name;
    const md = formatPromptAsMarkdown({
      title: saveTitle.trim() || `${activeCategory?.name || 'PromptCraft'} Prompt`,
      category: activeCategory?.name || activeCategorySlug,
      subcategory: subName,
      promptText: activePromptText,
      negativePrompt: generated.negativePrompt,
    });
    const slug = (saveTitle || activeCategorySlug).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`${slug || 'promptcraft'}-prompt.md`, md, 'text/markdown;charset=utf-8');
    flashStatus('Downloaded Markdown file.');
  };

  const handleOpenSave = () => {
    if (!activePromptText.trim()) {
      flashStatus('Enter your prompt inputs before saving.');
      return;
    }
    const defaultTitle =
      saveTitle.trim() ||
      `${activeCategory?.name.replace('AI ', '') || 'Prompt'} — ${
        categorySubcategories.find((s) => s.id === subcategoryId)?.name || 'Draft'
      }`;
    setSaveTitle(defaultTitle);

    if (!user) {
      // Save locally for Guest AND offer Google Sign-In for Cloud Save
      saveGuestPrompt({
        title: defaultTitle,
        categoryId: activeCategorySlug,
        subcategoryId,
        promptText: activePromptText,
        negativePrompt: generated.negativePrompt,
        formValues,
      });
      flashStatus('Saved to local browser drafts. Sign in with Google for cloud sync.');
      openLoginPrompt(
        'Your prompt was saved to local browser drafts. Sign in with Google to save permanently in your Cloud Workspace and organize into folders.'
      );
      return;
    }
    setSaveModalOpen(true);
  };

  const handleConfirmCloudSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activePromptText.trim()) return;
    setSavingCloud(true);
    try {
      await createSavedPrompt(user.uid, {
        title: saveTitle.trim() || 'Untitled Prompt',
        categoryId: activeCategorySlug,
        subcategoryId,
        folderId: saveFolderId,
        promptText: activePromptText,
        negativePrompt: generated.negativePrompt,
        formValues,
        tags: saveTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        isFavorite: false,
      });
      setSaveModalOpen(false);
      flashStatus('Saved to your Cloud Workspace!');
    } finally {
      setSavingCloud(false);
    }
  };

  const handleClearForm = () => {
    setFormValues({});
    setEditedOutput('');
    setIsManualEdit(false);
    setSectionOrder([]);
    setImprovementNotes([]);
    setSaveTitle('');
    clearStudioDraft(activeCategorySlug);
    flashStatus('Form cleared.');
  };

  const negativePresets =
    NEGATIVE_PROMPT_PRESETS[activeCategorySlug] || NEGATIVE_PROMPT_PRESETS.custom;
  const negFieldKey = activeCategorySlug === 'video' ? 'negativeInstructions' : 'negativePrompt';

  const compareOptions = [
    { id: 'current', name: 'Current Studio Prompt', promptText: activePromptText },
    ...variations,
  ];
  const leftCompare = compareOptions.find((v) => v.id === compareLeftId) || compareOptions[0];
  const rightCompare = compareOptions.find((v) => v.id === compareRightId) || compareOptions[1] || compareOptions[0];

  return (
    <AppShell
      title="Prompt Studio"
      subtitle="Deterministic template-based prompt composition & quality checklist"
      actions={
        statusMessage ? (
          <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-[#5B21B6] bg-[#EFE9FF] px-3 py-1.5 rounded-lg">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {statusMessage}
          </span>
        ) : undefined
      }
    >
      <div className="space-y-6">
        {/* Category Switcher Bar */}
        <div className="pc-surface rounded-2xl p-2 flex items-center gap-1.5 overflow-x-auto">
          {categories
            .filter((c) => c.enabled)
            .map((cat) => {
              const active = cat.slug === activeCategorySlug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/studio/${cat.slug}`)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'pc-gradient-cta text-white shadow-xs'
                      : 'text-[#4E5A74] hover:bg-[#F3EEFF] hover:text-[#5B21B6]'
                  }`}
                >
                  <span>{cat.name.replace('AI ', '').replace(' Prompts', '')}</span>
                </button>
              );
            })}
        </div>

        {/* Main 2-Column Studio Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Dynamic Parameter Form */}
          <div className="xl:col-span-6 space-y-5">
            <div className="pc-surface rounded-3xl p-5 sm:p-6 space-y-5">
              {/* Category Header & Subcategory + Starter Template Loader */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-indigo-100">
                <div className="flex items-center gap-3">
                  <CategoryIcon icon={activeCategory?.icon} accent={activeCategory?.accent} />
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0F172A]">
                      {activeCategory?.name || 'Prompt Studio'}
                    </h2>
                    <p className="text-xs text-[#6C7893]">{activeCategory?.description}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClearForm}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-100 text-xs font-medium text-[#4E5A74] hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer self-start sm:self-center shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Form
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="studio-subcategory" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Subcategory
                  </label>
                  <select
                    id="studio-subcategory"
                    value={subcategoryId}
                    onChange={(e) => {
                      setIsManualEdit(false);
                      setSubcategoryId(e.target.value);
                    }}
                    className="w-full rounded-xl border border-indigo-200/90 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30"
                  >
                    {categorySubcategories.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="studio-template-loader" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Load Starter Template
                  </label>
                  <select
                    id="studio-template-loader"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) handleApplyTemplate(e.target.value);
                      e.target.value = '';
                    }}
                    className="w-full rounded-xl border border-indigo-200/90 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30"
                  >
                    <option value="">Choose a starter preset...</option>
                    {categoryTemplates.map((tpl) => (
                      <option key={tpl.id} value={tpl.slug}>
                        {tpl.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dynamic Fields */}
              <div className="space-y-4">
                {categoryFields.map((field) => {
                  // Conditional field visibility configured by Admin Panel
                  if (
                    field.visibleWhenField &&
                    field.visibleWhenValue &&
                    (formValues[field.visibleWhenField] || '') !== field.visibleWhenValue
                  ) {
                    return null;
                  }

                  const val = formValues[field.key] || '';
                  return (
                    <div key={field.id}>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor={`field-${field.key}`}
                          className="text-xs font-semibold text-[#0F172A]"
                        >
                          {field.label}
                          {field.required && <span className="text-[#6D28D9] ml-1">*</span>}
                        </label>
                        {field.helpText && (
                          <span className="text-[11px] text-[#6C7893] truncate max-w-[60%]">
                            {field.helpText}
                          </span>
                        )}
                      </div>

                      {field.fieldType === 'textarea' ? (
                        <textarea
                          id={`field-${field.key}`}
                          rows={field.required ? 3 : 2}
                          value={val}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full rounded-xl border border-indigo-200/80 bg-white/95 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30"
                        />
                      ) : field.fieldType === 'select' && field.options ? (
                        <select
                          id={`field-${field.key}`}
                          value={val}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          className="w-full rounded-xl border border-indigo-200/80 bg-white/95 px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30"
                        >
                          <option value="">Select {field.label.toLowerCase()} (optional)</option>
                          {field.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={`field-${field.key}`}
                          type={field.fieldType === 'number' ? 'number' : 'text'}
                          value={val}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full rounded-xl border border-indigo-200/80 bg-white/95 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Negative Prompt Builder Quick Chips */}
              <div className="pt-4 border-t border-indigo-100">
                <p className="text-xs font-semibold text-[#0F172A] mb-2">
                  Negative Prompt Builder (click to toggle exclusions)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {negativePresets.map((chip) => {
                    const active = (formValues[negFieldKey] || '')
                      .toLowerCase()
                      .includes(chip.toLowerCase());
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleToggleNegativePreset(chip)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#EFE9FF] border-[#6D28D9]/40 text-[#5B21B6]'
                            : 'bg-white border-indigo-100 text-[#4E5A74] hover:border-indigo-200'
                        }`}
                      >
                        {active ? '− ' : '+ '}
                        {chip}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Live Output, Section Order, Variations & Quality Checklist */}
          <div className="xl:col-span-6 space-y-5 xl:sticky xl:top-20">
            <div className="pc-surface-elevated rounded-3xl p-5 sm:p-6 space-y-4">
              {/* Output Header & Format Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    Generated Prompt Output
                  </h2>
                  <div className="flex items-center gap-2 text-xs text-[#6C7893] mt-0.5 tabular-nums">
                    <span>{activeWordCount} words</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeCharCount} chars</span>
                    <span aria-hidden="true">·</span>
                    <span>~{activeTokens} est. tokens</span>
                  </div>
                </div>

                <div className="inline-flex items-center p-1 rounded-xl bg-[#F4F1FF] border border-indigo-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsManualEdit(false);
                      setOutputStyle('structured');
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      outputStyle === 'structured'
                        ? 'bg-white text-[#5B21B6] shadow-xs'
                        : 'text-[#4E5A74]'
                    }`}
                  >
                    Structured
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsManualEdit(false);
                      setOutputStyle('prose');
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      outputStyle === 'prose'
                        ? 'bg-white text-[#5B21B6] shadow-xs'
                        : 'text-[#4E5A74]'
                    }`}
                  >
                    Fluid Prose
                  </button>
                </div>
              </div>

              {/* Editable Output Textarea */}
              <div className="relative">
                <textarea
                  rows={11}
                  value={activePromptText}
                  onChange={(e) => {
                    setIsManualEdit(true);
                    setEditedOutput(e.target.value);
                  }}
                  placeholder="Start filling fields on the left (or load a starter template) to compose your structured prompt..."
                  className="w-full rounded-2xl border border-indigo-200/90 bg-[#FCFBFF] p-4 text-sm leading-relaxed text-[#0F172A] font-mono focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30"
                />
                {isManualEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsManualEdit(false);
                      setEditedOutput(generated.promptText);
                    }}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset manual edits to synced template output
                  </button>
                )}
              </div>

              {/* Primary Action Toolbar */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  disabled={!activePromptText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Prompt'}
                </button>

                <button
                  type="button"
                  onClick={() => void handleRegenerate()}
                  disabled={regeneratingApi || !activePromptText.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E1065] text-white text-xs font-semibold hover:bg-[#3B1780] transition-colors cursor-pointer disabled:opacity-50"
                  title="Regenerate & record to history (Ctrl+Enter)"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${regeneratingApi ? 'animate-spin' : ''}`} />
                  {regeneratingApi ? 'Generating...' : 'Regenerate'}
                </button>

                <button
                  type="button"
                  onClick={handleImprove}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EFE9FF] text-[#5B21B6] hover:bg-[#E4DAFF] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Improve Prompt
                </button>

                <button
                  type="button"
                  onClick={handleGenerateVariations}
                  disabled={!activePromptText.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-indigo-200 text-[#0F172A] hover:bg-[#F8F7FF] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <GitBranch className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Variations & Compare
                </button>

                <button
                  type="button"
                  onClick={handleOpenSave}
                  disabled={!activePromptText.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-indigo-200 text-[#0F172A] hover:border-[#6D28D9]/50 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[#6D28D9]" />
                  {user ? 'Save to Cloud' : 'Save Draft'}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  disabled={!activePromptText.trim()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-100 text-[#4E5A74] hover:text-[#0F172A] text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  TXT
                </button>

                <button
                  type="button"
                  onClick={handleDownloadMd}
                  disabled={!activePromptText.trim()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-100 text-[#4E5A74] hover:text-[#0F172A] text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Markdown
                </button>
              </div>

              {improvementNotes.length > 0 && (
                <div className="rounded-2xl bg-[#F4F1FF] border border-indigo-200/80 p-3.5 text-xs text-[#4C1D95]">
                  <p className="font-semibold mb-1">Deterministic Improvements Applied:</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {improvementNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Prompt Section Rearrangement */}
              {generated.sections.length > 1 && (
                <div className="pt-3 border-t border-indigo-100">
                  <p className="text-xs font-semibold text-[#0F172A] mb-2">
                    Prompt Section Order (rearrange sequence)
                  </p>
                  <div className="space-y-1.5">
                    {generated.sections.map((sec, idx) => (
                      <div
                        key={sec.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F8F7FF] border border-indigo-100 text-xs"
                      >
                        <span className="font-medium text-[#0F172A]">
                          {idx + 1}. {sec.label}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveSection(idx, -1)}
                            className="p-1 rounded hover:bg-white text-[#4E5A74] disabled:opacity-30 cursor-pointer"
                            aria-label={`Move ${sec.label} up`}
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === generated.sections.length - 1}
                            onClick={() => handleMoveSection(idx, 1)}
                            className="p-1 rounded hover:bg-white text-[#4E5A74] disabled:opacity-30 cursor-pointer"
                            aria-label={`Move ${sec.label} down`}
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Prompt Quality Checklist (Transparent Heuristic Evaluation) */}
            <div className="pc-surface rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    Prompt Quality Checklist
                  </h3>
                  <p className="text-xs text-[#6C7893]">
                    Deterministic structural audit — checks completeness and conflicts locally without calling an external AI model.
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-[#5B21B6] tabular-nums shrink-0">
                  {generated.readinessScore}%
                </span>
              </div>

              {generated.warnings.length > 0 && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-1">
                  {generated.warnings.map((w) => (
                    <p key={w} className="text-xs text-amber-800 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </p>
                  ))}
                </div>
              )}

              <ul className="space-y-2">
                {generated.checklist.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 py-2 border-b border-indigo-50 last:border-0 text-xs"
                  >
                    <div className="flex items-start gap-2.5">
                      {item.status === 'pass' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : item.status === 'warn' ? (
                        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-semibold text-[#0F172A]">{item.label}</p>
                        <p className="text-[#6C7893]">{item.detail}</p>
                      </div>
                    </div>
                    <span
                      className={`font-semibold shrink-0 ${
                        item.status === 'pass'
                          ? 'text-emerald-700'
                          : item.status === 'warn'
                            ? 'text-amber-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {item.status === 'pass' ? 'Ready' : item.status === 'warn' ? 'Optional' : 'Needs input'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Save to Cloud Workspace Modal */}
      {saveModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmCloudSave}
            className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">Save to Cloud Workspace</h2>
              <button
                type="button"
                onClick={() => setSaveModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Prompt Title</label>
              <input
                type="text"
                required
                maxLength={180}
                value={saveTitle}
                onChange={(e) => setSaveTitle(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Folder (Optional)</label>
              <select
                value={saveFolderId}
                onChange={(e) => setSaveFolderId(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm text-[#0F172A] bg-white"
              >
                <option value="">No folder (All Prompts)</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={saveTags}
                onChange={(e) => setSaveTags(e.target.value)}
                placeholder="e.g., portrait, campaign, v2"
                className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm text-[#0F172A]"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSaveModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCloud}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl pc-gradient-cta text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingCloud ? 'Saving...' : 'Save Prompt'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Variations & Side-by-Side Comparison Modal */}
      {showCompareModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-indigo-100 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Columns2 className="w-5 h-5 text-[#6D28D9]" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    Prompt Variations & Side-by-Side Comparison
                  </h2>
                  <p className="text-xs text-[#6C7893]">
                    Compare structural formats and adopt any variation directly into the Studio editor.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                { label: 'Left Comparison', value: compareLeftId, onChange: setCompareLeftId, item: leftCompare },
                { label: 'Right Comparison', value: compareRightId, onChange: setCompareRightId, item: rightCompare },
              ].map((pane) => (
                <div key={pane.label} className="flex flex-col space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={pane.value}
                      onChange={(e) => pane.onChange(e.target.value)}
                      className="rounded-xl border border-indigo-200 bg-[#F8F7FF] px-3 py-2 text-xs font-semibold text-[#0F172A]"
                    >
                      {compareOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name}
                        </option>
                      ))}
                    </select>
                    <span className="text-xs text-[#6C7893] tabular-nums">
                      {countWords(pane.item.promptText)} words
                    </span>
                  </div>

                  <pre className="flex-1 min-h-[260px] max-h-[420px] overflow-y-auto whitespace-pre-wrap rounded-2xl bg-[#FAF8FF] border border-indigo-100 p-4 text-xs font-mono leading-relaxed text-[#0F172A]">
                    {pane.item.promptText}
                  </pre>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsManualEdit(true);
                        setEditedOutput(pane.item.promptText);
                        setShowCompareModal(false);
                        flashStatus(`Applied "${pane.item.name}" to Studio editor.`);
                      }}
                      className="px-3.5 py-2 rounded-xl pc-gradient-cta text-white text-xs font-semibold cursor-pointer"
                    >
                      Use This Version
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(pane.item.promptText);
                        flashStatus(`Copied "${pane.item.name}".`);
                      }}
                      className="px-3.5 py-2 rounded-xl border border-indigo-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8F7FF] cursor-pointer"
                    >
                      Copy
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
