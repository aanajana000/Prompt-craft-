import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  Columns2,
  Copy,
  Download,
  Edit3,
  FileDown,
  Info,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
  Zap,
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
import type { PromptFolder, PromptVariation } from '../types/promptcraft';

const PLATFORM_OPTIONS_BY_CATEGORY: Record<string, string[]> = {
  image: ['Midjourney', 'DALL·E 3', 'Flux', 'Stable Diffusion XL', 'Leonardo AI', 'Ideogram', 'Any Image AI'],
  video: ['Runway Gen-3', 'Sora', 'Veo', 'Kling AI', 'Pika', 'Luma Dream Machine', 'Any Video AI'],
  coding: ['Claude', 'ChatGPT / GPT-4o', 'Gemini', 'Cursor', 'GitHub Copilot', 'Any Coding AI'],
  writing: ['ChatGPT / GPT-4o', 'Claude', 'Gemini', 'Perplexity', 'Any Writing AI'],
  business: ['ChatGPT / GPT-4o', 'Claude', 'Gemini', 'Perplexity', 'Any Business AI'],
  education: ['ChatGPT / GPT-4o', 'Claude', 'Gemini', 'Perplexity', 'Any Study AI'],
  research: ['Perplexity', 'Claude', 'Gemini', 'ChatGPT / GPT-4o', 'Any Research AI'],
  audio: ['Suno', 'Udio', 'ElevenLabs', 'Stable Audio', 'Any Audio AI'],
  game: ['ChatGPT / GPT-4o', 'Claude', 'Gemini', 'Midjourney (Concept Art)', 'Any AI Platform'],
  agent: ['Claude', 'ChatGPT / GPT-4o', 'Gemini', 'LangGraph / CrewAI', 'Any Agent Platform'],
  custom: ['ChatGPT / GPT-4o', 'Claude', 'Gemini', 'Midjourney', 'Any AI Platform'],
};

const LANGUAGE_OPTIONS = [
  'English',
  'Spanish',
  'French',
  'German',
  'Portuguese',
  'Hindi',
  'Japanese',
  'Arabic',
  'Chinese (Simplified)',
];

const GENERATOR_HEADINGS: Record<string, { title: string; subtitle: string; ideaPlaceholder: string }> = {
  image: {
    title: 'Image Prompt Generator',
    subtitle: 'Create highly detailed and professional image prompts for any AI platform.',
    ideaPlaceholder: 'e.g. A futuristic city at sunset with flying cars and glowing neon towers...',
  },
  video: {
    title: 'Video Prompt Generator',
    subtitle: 'Direct camera motion, pacing, lighting, and audio cues for cinematic AI video.',
    ideaPlaceholder: 'e.g. A slow drone tracking shot gliding over misty pine mountains at sunrise...',
  },
  coding: {
    title: 'Coding Prompt Generator',
    subtitle: 'Build structured engineering specs with clear architecture, stack, and edge cases.',
    ideaPlaceholder: 'e.g. Build a responsive analytics dashboard with React, TypeScript, and REST pagination...',
  },
  writing: {
    title: 'Writing Prompt Generator',
    subtitle: 'Craft stories, scripts, SEO articles, and marketing copy with consistent voice.',
    ideaPlaceholder: 'e.g. Write a practical guide on building a morning focus routine for remote developers...',
  },
  business: {
    title: 'Business Prompt Generator',
    subtitle: 'Structure marketing campaigns, pitch narratives, strategy docs, and KPI frameworks.',
    ideaPlaceholder: 'e.g. Create a go-to-market launch plan for a free productivity tool targeting indie teams...',
  },
  education: {
    title: 'Education Prompt Generator',
    subtitle: 'Design lesson plans, study roadmaps, quizzes, and clear step-by-step explanations.',
    ideaPlaceholder: 'e.g. Explain how neural network backpropagation works for undergraduate CS students...',
  },
  research: {
    title: 'Research Prompt Generator',
    subtitle: 'Synthesize literature reviews, comparative analyses, and structured executive reports.',
    ideaPlaceholder: 'e.g. Compare grid-scale battery storage technologies by cost, lifespan, and safety...',
  },
  audio: {
    title: 'Music & Audio Prompt Generator',
    subtitle: 'Compose lyrics, music styles, tempo cues, instrumentation, and sound design briefs.',
    ideaPlaceholder: 'e.g. An uplifting synthwave soundtrack with warm analog pads and driving bassline...',
  },
  game: {
    title: 'Game Dev Prompt Generator',
    subtitle: 'Design gameplay mechanics, character lore, level pacing, and UI system specs.',
    ideaPlaceholder: 'e.g. Design a cooperative dungeon puzzle mechanic built around light refraction...',
  },
  agent: {
    title: 'AI Agent Prompt Generator',
    subtitle: 'Define persona boundaries, tool protocols, safety guardrails, and output schemas.',
    ideaPlaceholder: 'e.g. A technical documentation assistant that audits API guides for clarity and accuracy...',
  },
  custom: {
    title: 'Custom Prompt Generator',
    subtitle: 'Build tailored multi-section prompt blueprints for any specialized AI workflow.',
    ideaPlaceholder: 'e.g. Act as a product designer reviewing an onboarding flow for mobile accessibility...',
  },
};

interface StudioPageProps {
  presetCategory?: string;
}

export function StudioPage({ presetCategory }: StudioPageProps) {
  const { category: routeCategory } = useParams<{ category?: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const { user, openLoginPrompt } = useAuth();
  const { categories, subcategories, fields, templates } = useCatalog();

  const activeCategorySlug = useMemo(() => {
    const requested = presetCategory || routeCategory || 'image';
    const exists = categories.some((c) => c.slug === requested);
    return exists ? requested : categories[0]?.slug || 'image';
  }, [presetCategory, routeCategory, categories]);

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

  // Determine primary "Describe Your Idea *" field key & quick-selector fields for this category
  const primaryField = useMemo(
    () => categoryFields.find((f) => f.required) || categoryFields[0],
    [categoryFields]
  );
  const negFieldKey = activeCategorySlug === 'video' ? 'negativeInstructions' : 'negativePrompt';

  // Pick up to 4 most relevant select/option fields from categoryFields for the main 3x2 grid (alongside AI Platform & Language)
  const quickFields = useMemo(() => {
    const candidates = categoryFields.filter(
      (f) => f.key !== primaryField?.key && f.key !== negFieldKey && f.fieldType === 'select'
    );
    return candidates.slice(0, 4);
  }, [categoryFields, primaryField, negFieldKey]);

  const advancedFields = useMemo(() => {
    const quickKeys = new Set(quickFields.map((f) => f.key));
    return categoryFields.filter(
      (f) => f.key !== primaryField?.key && f.key !== negFieldKey && !quickKeys.has(f.key)
    );
  }, [categoryFields, primaryField, negFieldKey, quickFields]);

  const [subcategoryId, setSubcategoryId] = useState<string>('');
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [outputStyle, setOutputStyle] = useState<'structured' | 'prose'>(
    activeCategorySlug === 'image' || activeCategorySlug === 'video' ? 'prose' : 'structured'
  );
  const [sectionOrder, setSectionOrder] = useState<string[]>([]);
  const [editedOutput, setEditedOutput] = useState<string>('');
  const [isManualEdit, setIsManualEdit] = useState(false);
  const [editModeOpen, setEditModeOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);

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

  const resultTextareaRef = useRef<HTMLTextAreaElement | null>(null);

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
    setEditModeOpen(false);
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
          ...(p.negativePrompt ? { [negFieldKey]: p.negativePrompt } : {}),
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
      let finalPrompt = generated.promptText;
      if (resp.ok) {
        const data = await resp.json();
        finalPrompt = data.promptText || generated.promptText;
        setEditedOutput(finalPrompt);
      } else {
        setEditedOutput(generated.promptText);
      }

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
        flashStatus('Prompt generated and saved to history.');
      } else {
        flashStatus('Enter your idea in the box above to generate a prompt.');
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

  // Keyboard shortcut Ctrl/Cmd + Enter to generate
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
      flashStatus('Describe your idea before generating variations.');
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
    const existingVal = (formValues[negFieldKey] || '').trim();
    const parts = existingVal
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = parts.some((p) => p.toLowerCase() === chip.toLowerCase());
    const next = exists
      ? parts.filter((p) => p.toLowerCase() !== chip.toLowerCase())
      : [...parts, chip];
    handleFieldChange(negFieldKey, next.join(', '));
  };

  const handleDownloadTxt = () => {
    if (!activePromptText.trim()) return;
    const slug = (saveTitle || activeCategorySlug).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`${slug || 'promptcraft'}-prompt.txt`, activePromptText);
    setDownloadMenuOpen(false);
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
    setDownloadMenuOpen(false);
    flashStatus('Downloaded Markdown file.');
  };

  const handleOpenSave = () => {
    if (!activePromptText.trim()) {
      flashStatus('Enter your prompt idea before saving.');
      return;
    }
    const defaultTitle =
      saveTitle.trim() ||
      `${activeCategory?.name.replace('AI ', '') || 'Prompt'} — ${
        categorySubcategories.find((s) => s.id === subcategoryId)?.name || 'Draft'
      }`;
    setSaveTitle(defaultTitle);

    if (!user) {
      saveGuestPrompt({
        title: defaultTitle,
        categoryId: activeCategorySlug,
        subcategoryId,
        promptText: activePromptText,
        negativePrompt: generated.negativePrompt,
        formValues,
      });
      flashStatus('Saved to local browser drafts. Sign in for cloud sync.');
      openLoginPrompt(
        'Your prompt was saved to local browser drafts. Sign in with Google or GitHub to save permanently in your Cloud Workspace and organize into folders.'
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
    setEditModeOpen(false);
    setSectionOrder([]);
    setImprovementNotes([]);
    setSaveTitle('');
    clearStudioDraft(activeCategorySlug);
    flashStatus('Form cleared.');
  };

  const handleToggleEdit = () => {
    setEditModeOpen((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => resultTextareaRef.current?.focus(), 60);
      }
      return next;
    });
  };

  const negativePresets =
    NEGATIVE_PROMPT_PRESETS[activeCategorySlug] || NEGATIVE_PROMPT_PRESETS.custom;
  const platformOptions =
    PLATFORM_OPTIONS_BY_CATEGORY[activeCategorySlug] || PLATFORM_OPTIONS_BY_CATEGORY.custom;
  const headingMeta = GENERATOR_HEADINGS[activeCategorySlug] || {
    title: `${activeCategory?.name || 'Prompt'} Generator`,
    subtitle: activeCategory?.description || 'Create structured, high-precision prompts for any AI platform.',
    ideaPlaceholder: primaryField?.placeholder || 'Describe what you want to create...',
  };

  const primaryKey = primaryField?.key || 'subject';
  const ideaValue = formValues[primaryKey] || '';

  const compareOptions = [
    { id: 'current', name: 'Current Studio Prompt', promptText: activePromptText },
    ...variations,
  ];
  const leftCompare = compareOptions.find((v) => v.id === compareLeftId) || compareOptions[0];
  const rightCompare =
    compareOptions.find((v) => v.id === compareRightId) || compareOptions[1] || compareOptions[0];

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Prompt Studio', to: '/studio' },
        { label: headingMeta.title },
      ]}
      actions={
        statusMessage ? (
          <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B21B6] bg-[#EFE9FF] px-3 py-1.5 rounded-xl">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            {statusMessage}
          </span>
        ) : undefined
      }
    >
      <div className="space-y-5">
        {/* Category Switcher Strip */}
        <div className="bg-white/90 rounded-2xl p-1.5 border border-indigo-100/90 shadow-xs flex items-center gap-1.5 overflow-x-auto">
          {categories
            .filter((c) => c.enabled)
            .map((cat) => {
              const active = cat.slug === activeCategorySlug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/studio/${cat.slug}`)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#5B52F0] text-white shadow-sm'
                      : 'text-[#4E5A74] hover:bg-[#F3EEFF] hover:text-[#5B21B6]'
                  }`}
                >
                  <span>{cat.name.replace(' Prompts', '').replace('AI ', '')}</span>
                </button>
              );
            })}
        </div>

        {/* Generator Title Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <CategoryIcon icon={activeCategory?.icon} accent={activeCategory?.accent} size="lg" />
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#121633]">
                {headingMeta.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#54607E] mt-0.5">{headingMeta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {categoryTemplates.length > 0 && (
              <select
                aria-label="Load starter template"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) handleApplyTemplate(e.target.value);
                  e.target.value = '';
                }}
                className="rounded-xl border border-indigo-200/90 bg-white px-3 py-2 text-xs font-semibold text-[#121633] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30 max-w-[200px]"
              >
                <option value="">Load Starter Template...</option>
                {categoryTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.slug}>
                    {tpl.title}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleClearForm}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-100 text-xs font-semibold text-[#54607E] hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>

        {/* Main 2-Column Generator Split Matching Reference */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT CARD: Describe Your Idea + Selectors + Advanced Options + Negative Prompt + Generate Button */}
          <div className="xl:col-span-7 bg-white rounded-3xl p-5 sm:p-6 border border-indigo-100/90 shadow-xs space-y-5">
            {/* Describe Your Idea * */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label htmlFor="studio-idea-input" className="text-sm font-bold text-[#121633]">
                  Describe Your Idea <span className="text-rose-500">*</span>
                </label>
                <span className="text-xs font-medium text-[#6C7893] tabular-nums">
                  {ideaValue.length} / 1000
                </span>
              </div>
              <textarea
                id="studio-idea-input"
                rows={4}
                value={ideaValue}
                onChange={(e) => handleFieldChange(primaryKey, e.target.value)}
                placeholder={headingMeta.ideaPlaceholder}
                className="w-full rounded-2xl border border-indigo-200/90 bg-[#FCFBFF] px-4 py-3 text-sm text-[#121633] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30 focus:border-[#7C3AED] transition-all resize-y"
              />
            </div>

            {/* 3-Column Core Controls Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* AI Platform */}
              <div>
                <label htmlFor="studio-platform" className="block text-xs font-bold text-[#121633] mb-1.5">
                  AI Platform
                </label>
                <select
                  id="studio-platform"
                  value={formValues.aiPlatform || ''}
                  onChange={(e) => handleFieldChange('aiPlatform', e.target.value)}
                  className="w-full rounded-xl border border-indigo-200/90 bg-white px-3 py-2.5 text-xs sm:text-sm text-[#121633] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
                >
                  <option value="">Any Platform</option>
                  {platformOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Up to 4 Category-Specific Selectors (Style, Aspect Ratio, Lighting, Quality, etc.) */}
              {quickFields.map((field) => (
                <div key={field.id}>
                  <label
                    htmlFor={`quick-${field.key}`}
                    className="block text-xs font-bold text-[#121633] mb-1.5 truncate"
                  >
                    {field.label}
                  </label>
                  <select
                    id={`quick-${field.key}`}
                    value={formValues[field.key] || ''}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    className="w-full rounded-xl border border-indigo-200/90 bg-white px-3 py-2.5 text-xs sm:text-sm text-[#121633] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
                  >
                    <option value="">Default / Optional</option>
                    {(field.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              {/* Language Selector */}
              <div>
                <label htmlFor="studio-language" className="block text-xs font-bold text-[#121633] mb-1.5">
                  Language
                </label>
                <select
                  id="studio-language"
                  value={formValues.language || 'English'}
                  onChange={(e) => handleFieldChange('language', e.target.value)}
                  className="w-full rounded-xl border border-indigo-200/90 bg-white px-3 py-2.5 text-xs sm:text-sm text-[#121633] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
                >
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Collapsible Advanced Options Accordion */}
            <div className="rounded-2xl border border-indigo-100/90 bg-[#F7F5FF]/75 overflow-hidden">
              <button
                type="button"
                onClick={() => setAdvancedOpen((v) => !v)}
                aria-expanded={advancedOpen}
                className="w-full px-4 py-3 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#4C1D95] hover:bg-[#EFE9FF]/70 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      advancedOpen ? 'rotate-180' : ''
                    }`}
                  />
                  Advanced Options ({advancedFields.length + 1} controls)
                </span>
                <span className="text-[11px] font-medium text-[#6C7893]">
                  {advancedOpen ? 'Hide' : 'Subcategory & detailed parameters'}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {advancedOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 pt-2 border-t border-indigo-100/80 space-y-4">
                      {/* Subcategory */}
                      {categorySubcategories.length > 0 && (
                        <div>
                          <label
                            htmlFor="studio-subcategory"
                            className="block text-xs font-bold text-[#121633] mb-1.5"
                          >
                            Subcategory Focus
                          </label>
                          <select
                            id="studio-subcategory"
                            value={subcategoryId}
                            onChange={(e) => {
                              setIsManualEdit(false);
                              setSubcategoryId(e.target.value);
                            }}
                            className="w-full rounded-xl border border-indigo-200/90 bg-white px-3.5 py-2 text-sm text-[#121633]"
                          >
                            {categorySubcategories.map((sub) => (
                              <option key={sub.id} value={sub.id}>
                                {sub.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Remaining Category Fields */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {advancedFields.map((field) => {
                          if (
                            field.visibleWhenField &&
                            field.visibleWhenValue &&
                            (formValues[field.visibleWhenField] || '') !== field.visibleWhenValue
                          ) {
                            return null;
                          }
                          const val = formValues[field.key] || '';
                          return (
                            <div
                              key={field.id}
                              className={field.fieldType === 'textarea' ? 'sm:col-span-2' : ''}
                            >
                              <label
                                htmlFor={`adv-${field.key}`}
                                className="block text-xs font-bold text-[#121633] mb-1.5"
                              >
                                {field.label}
                              </label>
                              {field.fieldType === 'textarea' ? (
                                <textarea
                                  id={`adv-${field.key}`}
                                  rows={2}
                                  value={val}
                                  onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                  placeholder={field.placeholder}
                                  className="w-full rounded-xl border border-indigo-200/90 bg-white px-3.5 py-2 text-xs sm:text-sm text-[#121633] placeholder:text-[#94A3B8]"
                                />
                              ) : field.fieldType === 'select' && field.options ? (
                                <select
                                  id={`adv-${field.key}`}
                                  value={val}
                                  onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                  className="w-full rounded-xl border border-indigo-200/90 bg-white px-3.5 py-2 text-xs sm:text-sm text-[#121633]"
                                >
                                  <option value="">Optional</option>
                                  {field.options.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  id={`adv-${field.key}`}
                                  type={field.fieldType === 'number' ? 'number' : 'text'}
                                  value={val}
                                  onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                  placeholder={field.placeholder}
                                  className="w-full rounded-xl border border-indigo-200/90 bg-white px-3.5 py-2 text-xs sm:text-sm text-[#121633] placeholder:text-[#94A3B8]"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Negative Prompt Quick Chips */}
                      <div>
                        <p className="text-xs font-bold text-[#121633] mb-2">
                          Quick Exclusion Presets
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
                                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#EFE9FF] border-[#7C3AED]/45 text-[#5B21B6]'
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
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Negative Prompt (Optional) */}
            <div>
              <label htmlFor="studio-negative" className="block text-xs font-bold text-[#121633] mb-1.5">
                Negative Prompt (Optional)
              </label>
              <input
                id="studio-negative"
                type="text"
                value={formValues[negFieldKey] || ''}
                onChange={(e) => handleFieldChange(negFieldKey, e.target.value)}
                placeholder="e.g. blurry, low quality, text, watermark..."
                className="w-full rounded-xl border border-indigo-200/90 bg-[#FCFBFF] px-4 py-2.5 text-sm text-[#121633] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
              />
            </div>

            {/* Primary Glowing Generate Prompt Button */}
            <button
              type="button"
              onClick={() => void handleRegenerate()}
              disabled={regeneratingApi}
              className="w-full py-3.5 px-6 rounded-2xl pc-gradient-cta text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {regeneratingApi ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Zap className="w-4 h-4" />
              )}
              {regeneratingApi ? 'Generating Prompt...' : 'Generate Prompt'}
            </button>
          </div>

          {/* RIGHT CARD: Result Panel Matching Reference */}
          <div className="xl:col-span-5 space-y-4 xl:sticky xl:top-20">
            <div className="rounded-3xl bg-[#F6F3FF] border border-indigo-200/80 p-5 shadow-xs space-y-4">
              {/* Result Top Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#7C3AED]" />
                  <h2 className="font-display text-base font-extrabold text-[#121633]">Result</h2>
                  <span className="text-[11px] text-[#6C7893] tabular-nums hidden sm:inline">
                    · {activeWordCount} words · ~{activeTokens} tokens
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-white border border-indigo-100 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setIsManualEdit(false);
                        setOutputStyle('prose');
                      }}
                      className={`px-2 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                        outputStyle === 'prose' ? 'bg-[#EFE9FF] text-[#5B21B6]' : 'text-[#6C7893]'
                      }`}
                    >
                      Prose
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsManualEdit(false);
                        setOutputStyle('structured');
                      }}
                      className={`px-2 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                        outputStyle === 'structured' ? 'bg-[#EFE9FF] text-[#5B21B6]' : 'text-[#6C7893]'
                      }`}
                    >
                      Structured
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    disabled={!activePromptText.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-indigo-200 hover:border-[#7C3AED] text-xs font-bold text-[#121633] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#6D28D9]" />
                    )}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              {/* Generated Prompt Content Surface */}
              <div className="rounded-2xl bg-white border border-indigo-100/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-[#5B21B6]">Generated Prompt</span>
                  <span className="text-[11px] text-[#6C7893] tabular-nums">{activeCharCount} chars</span>
                </div>

                {editModeOpen ? (
                  <div>
                    <textarea
                      ref={resultTextareaRef}
                      rows={9}
                      value={activePromptText}
                      onChange={(e) => {
                        setIsManualEdit(true);
                        setEditedOutput(e.target.value);
                      }}
                      placeholder="Your structured prompt will appear here..."
                      className="w-full rounded-xl border border-indigo-200 bg-[#FCFBFF] p-3 text-sm leading-relaxed text-[#121633] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
                    />
                    {isManualEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsManualEdit(false);
                          setEditedOutput(generated.promptText);
                        }}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset manual edits
                      </button>
                    )}
                  </div>
                ) : activePromptText.trim() ? (
                  <div className="min-h-[170px] max-h-[300px] overflow-y-auto text-sm leading-relaxed text-[#1E2440] whitespace-pre-wrap">
                    {activePromptText}
                  </div>
                ) : (
                  <div className="min-h-[170px] flex flex-col items-center justify-center text-center px-4 py-8">
                    <Sparkles className="w-7 h-7 text-[#7C3AED]/60 mb-2" />
                    <p className="text-sm font-semibold text-[#121633]">Ready to craft your prompt</p>
                    <p className="text-xs text-[#6C7893] mt-1 max-w-xs">
                      Describe your idea on the left or pick a starter template to see your structured prompt appear live here.
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons Grid Matching Reference (Row 1: Improve, Variations | Row 2: Save, Download, Edit) */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleImprove}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white hover:bg-[#EFE9FF] border border-indigo-200/90 text-xs sm:text-sm font-bold text-[#4C1D95] transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#7C3AED]" />
                    Improve
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateVariations}
                    disabled={!activePromptText.trim()}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white hover:bg-[#EEF2FF] border border-indigo-200/90 text-xs sm:text-sm font-bold text-[#121633] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className="w-4 h-4 text-[#3B82F6]" />
                    Variations
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2.5 relative">
                  <button
                    type="button"
                    onClick={handleOpenSave}
                    disabled={!activePromptText.trim()}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white hover:bg-[#F5F2FF] border border-indigo-200/90 text-xs sm:text-sm font-bold text-[#121633] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Bookmark className="w-4 h-4 text-[#6D28D9]" />
                    Save
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setDownloadMenuOpen((v) => !v)}
                      disabled={!activePromptText.trim()}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white hover:bg-[#F5F2FF] border border-indigo-200/90 text-xs sm:text-sm font-bold text-[#121633] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-4 h-4 text-[#4F46E5]" />
                      Download
                    </button>
                    {downloadMenuOpen && activePromptText.trim() && (
                      <div className="absolute right-0 bottom-full mb-2 w-44 rounded-xl bg-white border border-indigo-100 shadow-xl py-1.5 z-30">
                        <button
                          type="button"
                          onClick={handleDownloadTxt}
                          className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#121633] hover:bg-[#F5F2FF] flex items-center gap-2 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#6D28D9]" />
                          Download .TXT
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadMd}
                          className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#121633] hover:bg-[#F5F2FF] flex items-center gap-2 cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5 text-[#4F46E5]" />
                          Download .MD
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleEdit}
                    disabled={!activePromptText.trim() && !editModeOpen}
                    className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                      editModeOpen
                        ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                        : 'bg-white hover:bg-[#F5F2FF] border-indigo-200/90 text-[#121633]'
                    }`}
                  >
                    <Edit3 className="w-4 h-4" />
                    {editModeOpen ? 'Done' : 'Edit'}
                  </button>
                </div>
              </div>

              {improvementNotes.length > 0 && (
                <div className="rounded-2xl bg-white/90 border border-indigo-200/80 p-3.5 text-xs text-[#4C1D95]">
                  <p className="font-bold mb-1">Improvements Applied:</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {improvementNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Collapsible Quality Checklist & Section Order */}
            <div className="bg-white rounded-3xl border border-indigo-100/90 shadow-xs overflow-hidden">
              <button
                type="button"
                onClick={() => setChecklistOpen((v) => !v)}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAF9FF] transition-colors"
              >
                <div className="text-left">
                  <h3 className="font-display text-sm font-bold text-[#121633]">
                    Quality Checklist & Section Order
                  </h3>
                  <p className="text-[11px] text-[#6C7893]">
                    Deterministic structural audit — checks completeness and parameter conflicts locally.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#EFE9FF] text-[#5B21B6] tabular-nums">
                    {generated.readinessScore}%
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#6C7893] transition-transform ${
                      checklistOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {checklistOpen && (
                <div className="px-5 pb-5 pt-2 border-t border-indigo-100/80 space-y-4">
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

                  <ul className="space-y-1.5">
                    {generated.checklist.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-3 py-1.5 border-b border-indigo-50 last:border-0 text-xs"
                      >
                        <div className="flex items-start gap-2">
                          {item.status === 'pass' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : item.status === 'warn' ? (
                            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <p className="font-semibold text-[#121633]">{item.label}</p>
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

                  {generated.sections.length > 1 && (
                    <div className="pt-3 border-t border-indigo-100">
                      <p className="text-xs font-bold text-[#121633] mb-2">Rearrange Prompt Sections</p>
                      <div className="space-y-1.5">
                        {generated.sections.map((sec, idx) => (
                          <div
                            key={sec.id}
                            className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#FAF9FF] border border-indigo-100 text-xs"
                          >
                            <span className="font-medium text-[#121633]">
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
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Save to Cloud Workspace Modal */}
      {saveModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B24]/55 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmCloudSave}
            className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#121633]">Save to Cloud Workspace</h2>
              <button
                type="button"
                onClick={() => setSaveModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121633] mb-1">Prompt Title</label>
              <input
                type="text"
                required
                maxLength={180}
                value={saveTitle}
                onChange={(e) => setSaveTitle(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm text-[#121633]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121633] mb-1">Folder (Optional)</label>
              <select
                value={saveFolderId}
                onChange={(e) => setSaveFolderId(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm text-[#121633] bg-white"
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
              <label className="block text-xs font-semibold text-[#121633] mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={saveTags}
                onChange={(e) => setSaveTags(e.target.value)}
                placeholder="e.g., portrait, campaign, v2"
                className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm text-[#121633]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B24]/55 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-indigo-100 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Columns2 className="w-5 h-5 text-[#6D28D9]" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#121633]">
                    Prompt Variations & Comparison
                  </h2>
                  <p className="text-xs text-[#6C7893]">
                    Compare structural formats and adopt any variation directly into the Result panel.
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
                      className="rounded-xl border border-indigo-200 bg-[#F8F7FF] px-3 py-2 text-xs font-semibold text-[#121633]"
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

                  <pre className="flex-1 min-h-[240px] max-h-[380px] overflow-y-auto whitespace-pre-wrap rounded-2xl bg-[#FAF8FF] border border-indigo-100 p-4 text-xs font-mono leading-relaxed text-[#121633]">
                    {pane.item.promptText}
                  </pre>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsManualEdit(true);
                        setEditedOutput(pane.item.promptText);
                        setShowCompareModal(false);
                        flashStatus(`Applied "${pane.item.name}" to Result.`);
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
                      className="px-3.5 py-2 rounded-xl border border-indigo-200 text-xs font-semibold text-[#121633] hover:bg-[#F8F7FF] cursor-pointer"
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
