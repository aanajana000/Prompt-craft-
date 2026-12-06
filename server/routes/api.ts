import { Router } from 'express';
import { z } from 'zod';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SUBCATEGORIES,
  DEFAULT_TEMPLATE_FIELDS,
  DEFAULT_TEMPLATES,
} from '../../src/data/catalog.ts';
import {
  generatePrompt,
  generatePromptVariations,
  improvePromptValues,
  computeSourceHash,
} from '../../src/engine/promptEngine.ts';
import { verifyFirebaseToken, type AuthenticatedRequest } from '../middleware/auth.ts';
import { createRateLimiter } from '../middleware/security.ts';

const apiRouter = Router();

const standardLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 90 });
const authLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30 });

apiRouter.use(standardLimiter);

const PromptValuesSchema = z.record(z.string().max(64), z.string().max(8000)).refine(
  (obj) => Object.keys(obj).length <= 30,
  'Too many prompt fields provided.'
);

const GenerateRequestSchema = z.object({
  categoryId: z.string().min(1).max(64).regex(/^[a-z0-9\-_]+$/),
  subcategoryId: z.string().max(64).optional(),
  values: PromptValuesSchema,
  sectionOrder: z.array(z.string().max(64)).max(20).optional(),
  outputStyle: z.enum(['structured', 'prose']).optional(),
});

const ExportBundleSchema = z.object({
  prompts: z
    .array(
      z.object({
        title: z.string().min(1).max(180),
        categoryId: z.string().min(1).max(64),
        subcategoryId: z.string().max(64).optional(),
        promptText: z.string().min(1).max(25000),
        negativePrompt: z.string().max(4000).optional(),
      })
    )
    .max(500),
  folders: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        color: z.string().max(32),
      })
    )
    .max(100)
    .optional(),
});

apiRouter.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'promptcraft-api',
    timestamp: new Date().toISOString(),
  });
});

apiRouter.get('/catalog', (_req, res) => {
  res.json({
    categories: DEFAULT_CATEGORIES,
    subcategories: DEFAULT_SUBCATEGORIES,
    fields: DEFAULT_TEMPLATE_FIELDS,
    templates: DEFAULT_TEMPLATES,
  });
});

apiRouter.post('/prompts/generate', (req, res) => {
  const parsed = GenerateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid prompt generation request.',
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }

  const result = generatePrompt(parsed.data);
  res.json(result);
});

apiRouter.post('/prompts/improve', (req, res) => {
  const parsed = GenerateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid prompt improvement payload.' });
    return;
  }

  const { improvedValues, changes } = improvePromptValues(
    parsed.data.categoryId,
    parsed.data.values
  );
  const result = generatePrompt({
    ...parsed.data,
    values: improvedValues,
  });

  res.json({
    improvedValues,
    changes,
    result,
  });
});

apiRouter.post('/prompts/variations', (req, res) => {
  const parsed = GenerateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid prompt variation request.' });
    return;
  }

  const variations = generatePromptVariations(parsed.data);
  res.json({ variations });
});

apiRouter.post('/prompts/analyze', (req, res) => {
  const parsed = GenerateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid prompt analysis request.' });
    return;
  }

  const result = generatePrompt(parsed.data);
  res.json({
    wordCount: result.wordCount,
    charCount: result.charCount,
    estimatedTokens: result.estimatedTokens,
    readinessScore: result.readinessScore,
    checklist: result.checklist,
    warnings: result.warnings,
    suggestions: result.suggestions,
  });
});

apiRouter.post('/auth/verify', authLimiter, verifyFirebaseToken, (req: AuthenticatedRequest, res) => {
  const user = req.firebaseUser;
  if (!user) {
    res.status(401).json({ error: 'Authentication verification failed.' });
    return;
  }

  res.json({
    verified: true,
    uid: user.uid,
    email: user.email || '',
    emailVerified: Boolean(user.email_verified),
    signInProvider:
      typeof user.firebase?.sign_in_provider === 'string'
        ? user.firebase.sign_in_provider
        : '',
    name: typeof user.name === 'string' ? user.name : '',
    isBootstrappedAdmin: Boolean(req.isServerVerifiedAdmin),
  });
});

apiRouter.post('/export/bundle', authLimiter, verifyFirebaseToken, (req: AuthenticatedRequest, res) => {
  const parsed = ExportBundleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid export bundle payload.' });
    return;
  }

  const user = req.firebaseUser!;
  const exportedAt = new Date().toISOString();
  const normalizedPrompts = parsed.data.prompts.map((p) => ({
    ...p,
    sourceHash: computeSourceHash(p.categoryId, p.promptText),
  }));

  res.json({
    schemaVersion: '1.0',
    exportedAt,
    account: {
      uid: user.uid,
      email: user.email || '',
    },
    counts: {
      prompts: normalizedPrompts.length,
      folders: parsed.data.folders?.length || 0,
    },
    prompts: normalizedPrompts,
    folders: parsed.data.folders || [],
  });
});

export default apiRouter;
