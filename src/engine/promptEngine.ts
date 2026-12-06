import {
  DEFAULT_CATEGORIES,
  DEFAULT_SUBCATEGORIES,
  DEFAULT_TEMPLATE_FIELDS,
} from '../data/catalog';
import type {
  PromptGenerationResult,
  PromptSection,
  PromptVariation,
  QualityCheckItem,
} from '../types/promptcraft';

export interface GeneratePromptInput {
  categoryId: string;
  subcategoryId?: string;
  values: Record<string, string>;
  sectionOrder?: string[];
  outputStyle?: 'structured' | 'prose';
  customTemplateBody?: string;
}

const clean = (val?: string): string => (val || '').trim().replace(/\s+/g, ' ');
const cleanMultiline = (val?: string): string =>
  (val || '')
    .replace(/\r\n/g, '\n')
    .trim();

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function estimateTokens(text: string): number {
  const chars = text.trim().length;
  if (!chars) return 0;
  return Math.max(1, Math.round(chars / 4));
}

export function computeSourceHash(categoryId: string, promptText: string): string {
  const normalized = `${categoryId}::${promptText.trim().toLowerCase().replace(/\s+/g, ' ')}`;
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `pc_${(hash >>> 0).toString(16)}`;
}

function getSubcategoryLabel(categoryId: string, subcategoryId?: string): string {
  if (!subcategoryId) return '';
  const match = DEFAULT_SUBCATEGORIES.find(
    (s) => s.id === subcategoryId || (s.categoryId === categoryId && s.slug === subcategoryId)
  );
  return match ? match.name : subcategoryId.replace(/^[a-z]+_/, '').replace(/-/g, ' ');
}

function getCategoryLabel(categoryId: string): string {
  return DEFAULT_CATEGORIES.find((c) => c.id === categoryId || c.slug === categoryId)?.name || 'Custom Prompt';
}

function detectContradictions(categoryId: string, values: Record<string, string>): string[] {
  const warnings: string[] = [];
  const joined = Object.values(values).join(' ').toLowerCase();

  if (categoryId === 'image') {
    if (joined.includes('minimalist') && (joined.includes('maximalist') || joined.includes('cluttered') || joined.includes('chaotic'))) {
      warnings.push('Potential style conflict: "minimalist" appears alongside dense/maximalist descriptors.');
    }
    if (joined.includes('macro') && joined.includes('wide-angle')) {
      warnings.push('Camera lens conflict: macro close-up framing conflicts with wide-angle perspective.');
    }
    if (joined.includes('pitch black') && joined.includes('bright daylight')) {
      warnings.push('Lighting conflict: dark/pitch-black mood conflicts with bright daylight.');
    }
  }

  if (categoryId === 'video') {
    if (joined.includes('locked tripod') && (joined.includes('drone') || joined.includes('tracking') || joined.includes('orbiting'))) {
      warnings.push('Camera motion conflict: locked tripod contradicts dynamic moving camera directions.');
    }
    if (joined.includes('timelapse') && joined.includes('slow-motion')) {
      warnings.push('Pacing conflict: timelapse and slow-motion represent opposite time scales.');
    }
  }

  if (categoryId === 'writing') {
    if (joined.includes('short (150') && joined.includes('deep guide')) {
      warnings.push('Length conflict: short-form target conflicts with deep guide instructions.');
    }
  }

  if (categoryId === 'coding') {
    if (joined.includes('no external') && joined.includes('install')) {
      warnings.push('Constraint check: verify whether external package installations are allowed.');
    }
  }

  return warnings;
}

function buildImageSections(values: Record<string, string>, subLabel: string): PromptSection[] {
  const sections: PromptSection[] = [];

  const subjectParts = [
    subLabel ? `${subLabel} depiction of` : 'Detailed visual depiction of',
    clean(values.subject),
  ].filter(Boolean);
  if (clean(values.subject)) {
    sections.push({
      id: 'subject',
      label: 'Core Subject',
      content: `${subjectParts.join(' ')}.${clean(values.characterDetails) ? ` Specific subject details: ${clean(values.characterDetails)}.` : ''}`,
    });
  }

  const styleEnvParts: string[] = [];
  if (clean(values.visualStyle)) styleEnvParts.push(`Visual style: ${clean(values.visualStyle)}.`);
  if (clean(values.environment)) styleEnvParts.push(`Environment & backdrop: ${clean(values.environment)}.`);
  if (styleEnvParts.length) {
    sections.push({
      id: 'environment',
      label: 'Style & Environment',
      content: styleEnvParts.join(' '),
    });
  }

  const cameraParts: string[] = [];
  if (clean(values.composition)) cameraParts.push(`Composition: ${clean(values.composition)}.`);
  if (clean(values.cameraAngle)) cameraParts.push(`Camera angle: ${clean(values.cameraAngle)}.`);
  if (clean(values.lensGuidance)) cameraParts.push(`Optics & lens: ${clean(values.lensGuidance)}.`);
  if (cameraParts.length) {
    sections.push({
      id: 'camera',
      label: 'Composition & Camera',
      content: cameraParts.join(' '),
    });
  }

  const lightParts: string[] = [];
  if (clean(values.lighting)) lightParts.push(`Lighting setup: ${clean(values.lighting)}.`);
  if (clean(values.colorPalette)) lightParts.push(`Color palette: ${clean(values.colorPalette)}.`);
  if (clean(values.mood)) lightParts.push(`Atmosphere & mood: ${clean(values.mood)}.`);
  if (lightParts.length) {
    sections.push({
      id: 'lighting',
      label: 'Lighting, Color & Mood',
      content: lightParts.join(' '),
    });
  }

  const techParts: string[] = [];
  if (clean(values.qualityGuidance)) techParts.push(`Surface & fidelity guidance: ${clean(values.qualityGuidance)}.`);
  if (clean(values.aspectRatio)) techParts.push(`Target aspect ratio: ${clean(values.aspectRatio)}.`);
  if (techParts.length) {
    sections.push({
      id: 'technical',
      label: 'Technical Specifications',
      content: techParts.join(' '),
    });
  }

  return sections;
}

function buildVideoSections(values: Record<string, string>, subLabel: string): PromptSection[] {
  const sections: PromptSection[] = [];

  if (clean(values.sceneDescription)) {
    sections.push({
      id: 'scene',
      label: 'Scene Overview',
      content: `${subLabel ? `[${subLabel}] ` : ''}${clean(values.sceneDescription)}.`,
    });
  }

  const actionParts: string[] = [];
  if (clean(values.mainSubject)) actionParts.push(`Primary subject: ${clean(values.mainSubject)}.`);
  if (clean(values.subjectMovement)) actionParts.push(`Subject motion: ${clean(values.subjectMovement)}.`);
  if (actionParts.length) {
    sections.push({
      id: 'action',
      label: 'Subject & Choreography',
      content: actionParts.join(' '),
    });
  }

  const camParts: string[] = [];
  if (clean(values.cameraMovement)) camParts.push(`Camera trajectory: ${clean(values.cameraMovement)}.`);
  if (clean(values.motionStyle)) camParts.push(`Motion pacing: ${clean(values.motionStyle)}.`);
  if (clean(values.sceneTransitions)) camParts.push(`Transitions: ${clean(values.sceneTransitions)}.`);
  if (camParts.length) {
    sections.push({
      id: 'camera',
      label: 'Camera & Motion',
      content: camParts.join(' '),
    });
  }

  const envParts: string[] = [];
  if (clean(values.environment)) envParts.push(`Setting: ${clean(values.environment)}.`);
  if (clean(values.lighting)) envParts.push(`Lighting & grade: ${clean(values.lighting)}.`);
  if (clean(values.audioGuidance)) envParts.push(`Audio cues: ${clean(values.audioGuidance)}.`);
  if (envParts.length) {
    sections.push({
      id: 'atmosphere',
      label: 'Setting, Lighting & Audio',
      content: envParts.join(' '),
    });
  }

  const specParts: string[] = [];
  if (clean(values.duration)) specParts.push(`Duration: ${clean(values.duration)}.`);
  if (clean(values.aspectRatio)) specParts.push(`Aspect ratio: ${clean(values.aspectRatio)}.`);
  if (clean(values.visualConsistency)) specParts.push(`Consistency anchors: ${clean(values.visualConsistency)}.`);
  if (specParts.length) {
    sections.push({
      id: 'specs',
      label: 'Format & Continuity',
      content: specParts.join(' '),
    });
  }

  return sections;
}

function buildCodingSections(values: Record<string, string>, subLabel: string): PromptSection[] {
  const sections: PromptSection[] = [];

  if (cleanMultiline(values.projectDescription)) {
    sections.push({
      id: 'objective',
      label: 'Engineering Objective',
      content: `Act as a senior software engineer specializing in ${subLabel || 'production software architecture'}.\nObjective: ${cleanMultiline(values.projectDescription)}`,
    });
  }

  const stackLines: string[] = [];
  if (clean(values.programmingLanguage)) stackLines.push(`- Language: ${clean(values.programmingLanguage)}`);
  if (clean(values.framework)) stackLines.push(`- Framework / Runtime: ${clean(values.framework)}`);
  if (clean(values.architecture)) stackLines.push(`- Architecture: ${clean(values.architecture)}`);
  if (clean(values.database)) stackLines.push(`- Database / Storage: ${clean(values.database)}`);
  if (stackLines.length) {
    sections.push({
      id: 'stack',
      label: 'Technical Stack & Architecture',
      content: stackLines.join('\n'),
    });
  }

  if (cleanMultiline(values.features)) {
    sections.push({
      id: 'features',
      label: 'Functional Requirements',
      content: cleanMultiline(values.features),
    });
  }

  const qualityLines: string[] = [];
  if (clean(values.uiRequirements)) qualityLines.push(`- UI & Accessibility: ${clean(values.uiRequirements)}`);
  if (clean(values.securityRequirements)) qualityLines.push(`- Security: ${clean(values.securityRequirements)}`);
  if (clean(values.performanceRequirements)) qualityLines.push(`- Performance: ${clean(values.performanceRequirements)}`);
  if (qualityLines.length) {
    sections.push({
      id: 'quality',
      label: 'UI, Security & Performance Standards',
      content: qualityLines.join('\n'),
    });
  }

  const constraintLines: string[] = [];
  if (cleanMultiline(values.technicalConstraints)) constraintLines.push(`Constraints: ${cleanMultiline(values.technicalConstraints)}`);
  if (clean(values.expectedOutput)) constraintLines.push(`Expected Deliverable: ${clean(values.expectedOutput)}`);
  if (constraintLines.length) {
    sections.push({
      id: 'deliverable',
      label: 'Constraints & Expected Output',
      content: constraintLines.join('\n'),
    });
  }

  return sections;
}

function buildWritingSections(values: Record<string, string>, subLabel: string): PromptSection[] {
  const sections: PromptSection[] = [];

  if (cleanMultiline(values.topic)) {
    sections.push({
      id: 'brief',
      label: 'Editorial Brief',
      content: `Write a high-impact ${subLabel ? subLabel.toLowerCase() : 'piece of content'} centered on the following topic:\n${cleanMultiline(values.topic)}`,
    });
  }

  const voiceLines: string[] = [];
  if (clean(values.audience)) voiceLines.push(`- Target Audience: ${clean(values.audience)}`);
  if (clean(values.tone)) voiceLines.push(`- Tone: ${clean(values.tone)}`);
  if (clean(values.style)) voiceLines.push(`- Style: ${clean(values.style)}`);
  if (clean(values.language)) voiceLines.push(`- Language: ${clean(values.language)}`);
  if (clean(values.length)) voiceLines.push(`- Target Length: ${clean(values.length)}`);
  if (voiceLines.length) {
    sections.push({
      id: 'voice',
      label: 'Audience, Voice & Scope',
      content: voiceLines.join('\n'),
    });
  }

  if (clean(values.structure)) {
    sections.push({
      id: 'structure',
      label: 'Narrative Structure',
      content: `Follow this exact structural progression: ${clean(values.structure)}.`,
    });
  }

  if (cleanMultiline(values.keyPoints)) {
    sections.push({
      id: 'keyPoints',
      label: 'Mandatory Key Points & Evidence',
      content: cleanMultiline(values.keyPoints),
    });
  }

  if (clean(values.outputFormat)) {
    sections.push({
      id: 'format',
      label: 'Output Formatting',
      content: `Deliver the final piece formatted as: ${clean(values.outputFormat)}. Ensure crisp transitions and zero filler clichés.`,
    });
  }

  return sections;
}

function buildBusinessSections(values: Record<string, string>, subLabel: string): PromptSection[] {
  const sections: PromptSection[] = [];

  if (cleanMultiline(values.objective)) {
    sections.push({
      id: 'objective',
      label: 'Strategic Objective',
      content: `Act as a senior management consultant preparing a ${subLabel ? subLabel.toLowerCase() : 'business deliverable'}.\nObjective: ${cleanMultiline(values.objective)}`,
    });
  }

  const ctxLines: string[] = [];
  if (cleanMultiline(values.companyContext)) ctxLines.push(`- Company Context: ${cleanMultiline(values.companyContext)}`);
  if (clean(values.targetAudience)) ctxLines.push(`- Target Market / Stakeholders: ${clean(values.targetAudience)}`);
  if (clean(values.timeline)) ctxLines.push(`- Planning Horizon: ${clean(values.timeline)}`);
  if (ctxLines.length) {
    sections.push({
      id: 'context',
      label: 'Context & Stakeholders',
      content: ctxLines.join('\n'),
    });
  }

  const kpiLines: string[] = [];
  if (clean(values.metrics)) kpiLines.push(`- Target KPIs & Success Metrics: ${clean(values.metrics)}`);
  if (clean(values.constraints)) kpiLines.push(`- Budget & Operational Constraints: ${clean(values.constraints)}`);
  if (kpiLines.length) {
    sections.push({
      id: 'metrics',
      label: 'Metrics & Constraints',
      content: kpiLines.join('\n'),
    });
  }

  if (clean(values.outputFormat)) {
    sections.push({
      id: 'deliverable',
      label: 'Deliverable Structure',
      content: `Format the deliverable as: ${clean(values.outputFormat)}. Ground every recommendation in concrete owners, timelines, and measurable assumptions.`,
    });
  }

  return sections;
}

function buildGenericCategorySections(
  categoryId: string,
  values: Record<string, string>,
  subLabel: string
): PromptSection[] {
  const fields = DEFAULT_TEMPLATE_FIELDS.filter((f) => f.categoryId === categoryId);
  const sections: PromptSection[] = [];

  if (categoryId === 'custom') {
    if (clean(values.persona)) {
      sections.push({ id: 'persona', label: 'Role & Persona', content: `Act as ${clean(values.persona)}.` });
    }
    if (cleanMultiline(values.task)) {
      sections.push({
        id: 'task',
        label: 'Primary Task',
        content: `${subLabel ? `[${subLabel}] ` : ''}${cleanMultiline(values.task)}`,
      });
    }
    if (cleanMultiline(values.context)) {
      sections.push({ id: 'context', label: 'Background Context', content: cleanMultiline(values.context) });
    }
    if (cleanMultiline(values.constraints)) {
      sections.push({ id: 'constraints', label: 'Rules & Constraints', content: cleanMultiline(values.constraints) });
    }
    if (clean(values.outputFormat)) {
      sections.push({ id: 'format', label: 'Output Format', content: clean(values.outputFormat) });
    }
    return sections;
  }

  const categoryName = getCategoryLabel(categoryId);
  fields.forEach((field) => {
    if (field.key === 'negativePrompt' || field.key === 'negativeInstructions') return;
    const raw = cleanMultiline(values[field.key]);
    if (!raw) return;
    sections.push({
      id: field.key,
      label: field.label,
      content: field.sortOrder === 1 && subLabel ? `[${categoryName} — ${subLabel}]\n${raw}` : raw,
    });
  });

  // Also include any custom admin-added fields not in DEFAULT_TEMPLATE_FIELDS
  const knownKeys = new Set(fields.map((f) => f.key));
  Object.entries(values).forEach(([key, val]) => {
    if (knownKeys.has(key) || key === 'negativePrompt' || key === 'negativeInstructions') return;
    const cleaned = cleanMultiline(val);
    if (!cleaned) return;
    sections.push({
      id: key,
      label: key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()),
      content: cleaned,
    });
  });

  return sections;
}

function evaluateQualityChecklist(
  categoryId: string,
  values: Record<string, string>,
  sections: PromptSection[],
  promptText: string,
  negativePrompt: string,
  warnings: string[]
): { checklist: QualityCheckItem[]; readinessScore: number; suggestions: string[] } {
  const words = countWords(promptText);
  const filledKeys = Object.entries(values).filter(([, v]) => clean(v).length > 0).map(([k]) => k);
  const suggestions: string[] = [];

  const hasCoreGoal = sections.length > 0 && sections[0].content.length >= 25;
  const hasContext = filledKeys.length >= 3;
  const hasConstraintsOrFormat =
    Boolean(
      values.outputFormat ||
        values.expectedOutput ||
        values.outputContract ||
        values.aspectRatio ||
        values.constraints ||
        values.technicalConstraints ||
        values.guardrails ||
        values.lensGuidance ||
        values.cameraMovement
    );
  const hasNegative = negativePrompt.trim().length > 0 || Boolean(values.guardrails) || Boolean(values.technicalConstraints);
  const hasGoodDepth = words >= 35;
  const isConflictFree = warnings.length === 0;

  if (!hasCoreGoal) {
    suggestions.push('Expand your primary subject or objective with concrete nouns and specific outcomes.');
  }
  if (!hasContext) {
    suggestions.push('Fill at least 3–5 category fields (such as lighting, audience, or architecture) to reduce ambiguity.');
  }
  if (!hasConstraintsOrFormat) {
    suggestions.push('Specify an explicit output format, aspect ratio, or technical constraint to guide structure.');
  }
  if (!hasNegative && (categoryId === 'image' || categoryId === 'video')) {
    suggestions.push('Add negative instructions to exclude common artifacts like flickering, text overlays, or warped geometry.');
  }
  if (!hasGoodDepth) {
    suggestions.push('Add concrete details so the prompt reaches at least 40+ words for dependable precision.');
  }

  const checklist: QualityCheckItem[] = [
    {
      id: 'specificity',
      label: 'Clear Primary Objective',
      status: hasCoreGoal ? 'pass' : 'missing',
      detail: hasCoreGoal
        ? 'Primary subject or goal is clearly stated.'
        : 'Add a richer primary description (25+ characters).',
    },
    {
      id: 'context',
      label: 'Multi-Dimensional Context',
      status: hasContext ? 'pass' : filledKeys.length >= 2 ? 'warn' : 'missing',
      detail: `${filledKeys.length} structured parameter${filledKeys.length === 1 ? '' : 's'} supplied.`,
    },
    {
      id: 'structure',
      label: 'Format & Technical Guidance',
      status: hasConstraintsOrFormat ? 'pass' : 'warn',
      detail: hasConstraintsOrFormat
        ? 'Output format, framing, or technical specification is defined.'
        : 'Consider selecting an output format, lens, or constraint.',
    },
    {
      id: 'boundaries',
      label: 'Negative / Boundary Guardrails',
      status: hasNegative ? 'pass' : 'warn',
      detail: hasNegative
        ? 'Explicit exclusions or guardrails are included.'
        : 'Adding exclusions helps prevent unwanted artifacts or clichés.',
    },
    {
      id: 'consistency',
      label: 'Contradiction Screening',
      status: isConflictFree ? 'pass' : 'warn',
      detail: isConflictFree
        ? 'No conflicting keywords detected across fields.'
        : warnings[0],
    },
    {
      id: 'depth',
      label: 'Instructional Depth',
      status: hasGoodDepth ? 'pass' : words >= 15 ? 'warn' : 'missing',
      detail: `${words} words (~${estimateTokens(promptText)} estimated tokens).`,
    },
  ];

  const points = checklist.reduce(
    (acc, item) => acc + (item.status === 'pass' ? 1 : item.status === 'warn' ? 0.5 : 0),
    0
  );
  const readinessScore = Math.round((points / checklist.length) * 100);

  return { checklist, readinessScore, suggestions };
}

export function generatePrompt(input: GeneratePromptInput): PromptGenerationResult {
  const { categoryId, subcategoryId, values, sectionOrder, outputStyle } = input;
  const subLabel = getSubcategoryLabel(categoryId, subcategoryId);

  let sections: PromptSection[] = [];
  switch (categoryId) {
    case 'image':
      sections = buildImageSections(values, subLabel);
      break;
    case 'video':
      sections = buildVideoSections(values, subLabel);
      break;
    case 'coding':
      sections = buildCodingSections(values, subLabel);
      break;
    case 'writing':
      sections = buildWritingSections(values, subLabel);
      break;
    case 'business':
      sections = buildBusinessSections(values, subLabel);
      break;
    default:
      sections = buildGenericCategorySections(categoryId, values, subLabel);
      break;
  }

  // Apply custom section ordering when supplied
  if (sectionOrder && sectionOrder.length > 0 && sections.length > 1) {
    const rank = new Map(sectionOrder.map((id, idx) => [id, idx]));
    sections = [...sections].sort((a, b) => {
      const ra = rank.has(a.id) ? (rank.get(a.id) as number) : 999;
      const rb = rank.has(b.id) ? (rank.get(b.id) as number) : 999;
      return ra - rb;
    });
  }

  const negativePrompt = clean(values.negativePrompt || values.negativeInstructions || '');
  const aiPlatform = clean(values.aiPlatform || '');
  const language = clean(values.language || '');

  // Append target AI platform & output language metadata when specified
  if (sections.length > 0 && (aiPlatform || (language && language.toLowerCase() !== 'english'))) {
    const platformDirectives: string[] = [];
    if (aiPlatform) platformDirectives.push(`Optimized for target platform: ${aiPlatform}.`);
    if (language && language.toLowerCase() !== 'english') {
      platformDirectives.push(`Output language: ${language}.`);
    }
    if (platformDirectives.length > 0) {
      sections.push({
        id: 'platform_directives',
        label: 'Platform & Language Directives',
        content: platformDirectives.join(' '),
      });
    }
  }

  // Determine prose vs structured Markdown composition
  const defaultProse = categoryId === 'image' || categoryId === 'video';
  const useProse = outputStyle ? outputStyle === 'prose' : defaultProse;

  let promptText = '';
  if (sections.length === 0) {
    promptText = '';
  } else if (useProse) {
    promptText = sections.map((s) => s.content).join('\n\n');
    if (negativePrompt) {
      promptText += `\n\nExclude / Negative Instructions: ${negativePrompt}.`;
    }
  } else {
    promptText = sections.map((s) => `### ${s.label}\n${s.content}`).join('\n\n');
    if (negativePrompt) {
      promptText += `\n\n### Exclusions & Guardrails\nAvoid the following: ${negativePrompt}.`;
    }
  }

  const warnings = detectContradictions(categoryId, values);
  const { checklist, readinessScore, suggestions } = evaluateQualityChecklist(
    categoryId,
    values,
    sections,
    promptText,
    negativePrompt,
    warnings
  );

  return {
    promptText,
    negativePrompt,
    sections,
    wordCount: countWords(promptText),
    charCount: promptText.length,
    estimatedTokens: estimateTokens(promptText),
    checklist,
    readinessScore,
    warnings,
    suggestions,
  };
}

export function improvePromptValues(
  categoryId: string,
  values: Record<string, string>
): { improvedValues: Record<string, string>; changes: string[] } {
  const improved = { ...values };
  const changes: string[] = [];

  if (categoryId === 'image') {
    if (!clean(improved.lighting)) {
      improved.lighting = 'Soft diffused north-window natural light';
      changes.push('Added calibrated natural lighting direction');
    }
    if (!clean(improved.composition)) {
      improved.composition = 'Rule of thirds with clean negative space';
      changes.push('Added balanced compositional framing');
    }
    if (!clean(improved.qualityGuidance)) {
      improved.qualityGuidance = 'Authentic material textures, sharp focal clarity, natural tonal range';
      changes.push('Added realistic surface fidelity guidance');
    }
    if (!clean(improved.negativePrompt)) {
      improved.negativePrompt = 'blurry details, deformed anatomy, watermark, text overlay, harsh HDR halos';
      changes.push('Added standard artifact-exclusion negative prompt');
    }
  } else if (categoryId === 'video') {
    if (!clean(improved.cameraMovement)) {
      improved.cameraMovement = 'Smooth tracking gimbal shot moving alongside subject';
      changes.push('Added smooth camera movement trajectory');
    }
    if (!clean(improved.visualConsistency)) {
      improved.visualConsistency = 'Maintain coherent subject proportions, lighting direction, and spatial continuity across every frame';
      changes.push('Added temporal continuity anchors');
    }
    if (!clean(improved.negativeInstructions)) {
      improved.negativeInstructions = 'No flickering textures, no morphing geometry, no jittery camera motion, no text overlays';
      changes.push('Added video negative instructions');
    }
  } else if (categoryId === 'coding') {
    if (!clean(improved.securityRequirements)) {
      improved.securityRequirements = 'Strict input validation, parameterized queries, server-side authorization checks, zero hardcoded secrets';
      changes.push('Added baseline production security requirements');
    }
    if (!clean(improved.expectedOutput)) {
      improved.expectedOutput = 'Complete production-ready code with file paths and brief explanation';
      changes.push('Defined concrete deliverable output format');
    }
    if (!clean(improved.technicalConstraints)) {
      improved.technicalConstraints = 'Zero placeholder TODOs, handle loading/empty/error states, strict type safety';
      changes.push('Added strict engineering constraints');
    }
  } else if (categoryId === 'writing') {
    if (!clean(improved.tone)) {
      improved.tone = 'Clear, authoritative, and practical';
      changes.push('Specified clear editorial tone');
    }
    if (!clean(improved.structure)) {
      improved.structure = 'Compelling Hook -> Context & Core Problem -> Concrete Examples -> Actionable Takeaways';
      changes.push('Added structured narrative progression');
    }
    if (!clean(improved.outputFormat)) {
      improved.outputFormat = 'Clean Markdown with H2/H3 headings';
      changes.push('Specified scannable Markdown output format');
    }
  } else if (categoryId === 'business') {
    if (!clean(improved.metrics)) {
      improved.metrics = 'Define explicit quantitative KPIs with units, baseline, and target timeframe';
      changes.push('Added quantitative KPI instruction');
    }
    if (!clean(improved.outputFormat)) {
      improved.outputFormat = 'Executive summary + structured tables + prioritized action plan';
      changes.push('Specified executive structured deliverable format');
    }
  } else {
    if (!clean(improved.outputFormat) && !clean(improved.outputContract)) {
      improved.outputFormat = 'Structured Markdown sections with clear headings and concise bullet takeaways';
      changes.push('Added structured output format guidance');
    }
    if (!clean(improved.constraints) && !clean(improved.guardrails)) {
      improved.constraints = 'Be specific, avoid filler jargon, and explicitly note any assumptions';
      changes.push('Added clarity and specificity constraints');
    }
  }

  return { improvedValues: improved, changes };
}

export function generatePromptVariations(input: GeneratePromptInput): PromptVariation[] {
  const structured = generatePrompt({ ...input, outputStyle: 'structured' });
  const prose = generatePrompt({ ...input, outputStyle: 'prose' });

  // Concise direct distillation using top 3 populated sections
  const conciseSections = structured.sections.slice(0, 3);
  const conciseText =
    conciseSections.map((s) => s.content).join(' ') +
    (structured.negativePrompt ? ` Avoid: ${structured.negativePrompt}.` : '');

  return [
    {
      id: 'var-structured',
      name: 'Structured Blueprint',
      description: 'Section-by-section Markdown specification ideal for complex reasoning and technical precision.',
      promptText: structured.promptText,
      negativePrompt: structured.negativePrompt,
      wordCount: structured.wordCount,
    },
    {
      id: 'var-prose',
      name: 'Fluid Director Prose',
      description: 'Continuous natural-language phrasing optimized for visual, video, and creative generators.',
      promptText: prose.promptText,
      negativePrompt: prose.negativePrompt,
      wordCount: prose.wordCount,
    },
    {
      id: 'var-concise',
      name: 'Concise Direct Brief',
      description: 'High-signal condensed version keeping essential subject, direction, and key exclusions.',
      promptText: conciseText.trim(),
      negativePrompt: structured.negativePrompt,
      wordCount: countWords(conciseText),
    },
  ];
}
