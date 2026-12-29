import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  createCategoryWithPrompt,
  createStoryWithScenes,
  deleteCategory,
  deleteUserStory,
  getAdminOverviewStats,
  getAppSettings,
  getCategoryWithPrompt,
  getRecentStoryTitlesForUser,
  getUserDashboardStats,
  getUserStoryById,
  listAdminUsers,
  listCategories,
  listUserStories,
  updateAppSettings,
  updateCategory,
  updateUserRole,
  updateUserStory,
  upsertPromptTemplate,
} from './src/db/repository.ts';
import { generateFullStory, regenerateStorySection } from './src/lib/gemini-story.ts';
import { DEFAULT_CATEGORIES } from './src/db/seedData.ts';
import type { DurationCode, LanguageCode, ToneCode } from './src/types/story.ts';

dotenv.config();

const app = express();
app.use(express.json({ limit: '2mb' }));

const generateStorySchema = z.object({
  categoryId: z.number().int().positive(),
  language: z.enum(['bn', 'en', 'banglish']),
  duration: z.enum(['30', '60', '90']),
  tone: z.enum(['serious', 'emotional', 'suspenseful', 'casual']),
  customTopic: z.string().max(400).optional().default(''),
});

const regenerateSectionSchema = z.object({
  storyId: z.number().int().positive(),
  section: z.enum(['hook', 'main_story', 'ending', 'scene']),
  sceneNumber: z.number().int().positive().optional(),
});

const sceneInputSchema = z.object({
  id: z.number().int().positive().optional(),
  sceneNumber: z.number().int().positive(),
  sceneTitle: z.string().min(1).max(300),
  sceneDescription: z.string().min(1).max(2000),
  narration: z.string().min(1).max(3000),
  imagePrompt: z.string().min(1).max(3000),
  videoPrompt: z.string().min(1).max(3000),
  cameraAngle: z.string().min(1).max(400),
  visualStyle: z.string().min(1).max(400),
  moodLighting: z.string().min(1).max(400),
});

const updateStorySchema = z.object({
  title: z.string().min(1).max(300).optional(),
  hook: z.string().min(1).max(2000).optional(),
  mainStory: z.string().min(1).max(12000).optional(),
  ending: z.string().min(1).max(3000).optional(),
  cta: z.string().max(1000).optional(),
  isSaved: z.boolean().optional(),
  scenes: z.array(sceneInputSchema).max(20).optional(),
});

const categoryCreateSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'স্লাগে শুধুমাত্র ছোট হাতের ইংরেজি অক্ষর, সংখ্যা ও হাইফেন ব্যবহার করুন।'),
  nameEn: z.string().min(2).max(160),
  nameBn: z.string().min(2).max(160),
  descriptionBn: z.string().max(500).optional().default(''),
  styleSummary: z.string().max(300).optional().default(''),
  iconKey: z.string().max(40).optional().default('film'),
  imageUrl: z.string().max(500).optional().default(''),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(999).optional().default(10),
  systemInstruction: z.string().min(20).max(6000),
  storytellingRules: z.string().max(4000).optional().default(''),
  hookGuidelines: z.string().max(2500).optional().default(''),
  endingGuidelines: z.string().max(2500).optional().default(''),
  visualStyleGuide: z.string().max(3000).optional().default(''),
});

const categoryPatchSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  nameEn: z.string().min(2).max(160).optional(),
  nameBn: z.string().min(2).max(160).optional(),
  descriptionBn: z.string().max(500).optional(),
  styleSummary: z.string().max(300).optional(),
  iconKey: z.string().max(40).optional(),
  imageUrl: z.string().max(500).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

const promptUpdateSchema = z.object({
  systemInstruction: z.string().min(20).max(6000),
  storytellingRules: z.string().max(4000).optional().default(''),
  hookGuidelines: z.string().max(2500).optional().default(''),
  endingGuidelines: z.string().max(2500).optional().default(''),
  visualStyleGuide: z.string().max(3000).optional().default(''),
});

const appSettingsSchema = z.object({
  platforms: z.array(z.string().min(1).max(60)).min(1).max(10),
  historyDedupeCount: z.number().int().min(0).max(30),
  defaultLanguage: z.enum(['bn', 'en', 'banglish']),
  defaultDuration: z.enum(['30', '60', '90']),
  defaultTone: z.enum(['serious', 'emotional', 'suspenseful', 'casual']),
  enabledLanguages: z.array(z.enum(['bn', 'en', 'banglish'])).min(1),
  enabledDurations: z.array(z.enum(['30', '60', '90'])).min(1),
  enabledTones: z.array(z.enum(['serious', 'emotional', 'suspenseful', 'casual'])).min(1),
});

function parseId(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function validateSafeUrl(raw: string): boolean {
  if (!raw) return true;
  if (raw.startsWith('/')) return true;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

// Public categories preview (for login/landing showcase)
app.get('/api/public/categories', async (_req, res) => {
  try {
    const items = await listCategories(false, false);
    res.json({ categories: items });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'ক্যাটাগরি লোড করা যায়নি।',
    });
  }
});

// Current authenticated user profile
app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = req.profile!;
    const stats = await getUserDashboardStats(profile.id);
    res.json({
      profile: {
        id: profile.id,
        uid: profile.uid,
        email: profile.email,
        displayName: profile.displayName,
        photoUrl: profile.photoUrl,
        role: profile.role,
        createdAt: profile.createdAt.toISOString(),
      },
      stats,
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'প্রোফাইল লোড করা যায়নি।',
    });
  }
});

// Active categories & generation settings for signed-in users
app.get('/api/categories', requireAuth, async (_req, res) => {
  try {
    const items = await listCategories(false, false);
    res.json({ categories: items });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'ক্যাটাগরি লোড করা যায়নি।',
    });
  }
});

app.get('/api/settings', requireAuth, async (_req, res) => {
  try {
    const settings = await getAppSettings();
    res.json({ settings });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'সেটিংস লোড করা যায়নি।',
    });
  }
});

// Generate full story with Gemini AI & persist to history
app.post('/api/stories/generate', requireAuth, async (req: AuthRequest, res) => {
  const parsed = generateStorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'সঠিক ইনপুট তথ্য দিন।', details: parsed.error.flatten() });
    return;
  }

  try {
    const profile = req.profile!;
    const category = await getCategoryWithPrompt(parsed.data.categoryId);
    if (!category || !category.isActive) {
      res.status(404).json({ error: 'নির্বাচিত ক্যাটাগরিটি পাওয়া যায়নি বা নিষ্ক্রিয় রয়েছে।' });
      return;
    }

    const fallbackSeed =
      DEFAULT_CATEGORIES.find((d) => d.slug === category.slug) ?? DEFAULT_CATEGORIES[0];
    const promptTemplate = category.promptTemplate;

    const settings = await getAppSettings();
    const recentHistory =
      settings.historyDedupeCount > 0
        ? await getRecentStoryTitlesForUser(profile.id, category.id, settings.historyDedupeCount)
        : [];

    const generated = await generateFullStory({
      category: {
        nameEn: category.nameEn,
        nameBn: category.nameBn,
        systemInstruction: promptTemplate?.systemInstruction ?? fallbackSeed.prompt.systemInstruction,
        storytellingRules: promptTemplate?.storytellingRules ?? fallbackSeed.prompt.storytellingRules,
        hookGuidelines: promptTemplate?.hookGuidelines ?? fallbackSeed.prompt.hookGuidelines,
        endingGuidelines: promptTemplate?.endingGuidelines ?? fallbackSeed.prompt.endingGuidelines,
        visualStyleGuide: promptTemplate?.visualStyleGuide ?? fallbackSeed.prompt.visualStyleGuide,
      },
      language: parsed.data.language,
      duration: parsed.data.duration,
      tone: parsed.data.tone,
      customTopic: parsed.data.customTopic,
      recentHistory,
    });

    const saved = await createStoryWithScenes({
      userId: profile.id,
      categoryId: category.id,
      categoryNameBn: category.nameBn,
      categoryNameEn: category.nameEn,
      title: generated.title,
      language: parsed.data.language,
      duration: parsed.data.duration,
      tone: parsed.data.tone,
      customTopic: parsed.data.customTopic,
      hook: generated.hook,
      mainStory: generated.mainStory,
      ending: generated.ending,
      cta: generated.cta,
      isSaved: false,
      scenes: generated.scenes,
    });

    res.status(201).json({ story: saved });
  } catch (error) {
    console.error('Story generation error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'গল্প তৈরি করতে সমস্যা হয়েছে।',
    });
  }
});

// Regenerate a single section (hook / main_story / ending / scene) while preserving others
app.post('/api/stories/regenerate-section', requireAuth, async (req: AuthRequest, res) => {
  const parsed = regenerateSectionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'অবৈধ রিজেনারেট অনুরোধ।' });
    return;
  }

  try {
    const profile = req.profile!;
    const existing = await getUserStoryById(parsed.data.storyId, profile.id);
    if (!existing) {
      res.status(404).json({ error: 'গল্পটি পাওয়া যায়নি।' });
      return;
    }

    const category = existing.categoryId
      ? await getCategoryWithPrompt(existing.categoryId)
      : null;
    const fallbackSeed = DEFAULT_CATEGORIES[0];
    const pt = category?.promptTemplate;

    const currentScene =
      parsed.data.section === 'scene'
        ? existing.scenes.find((s) => s.sceneNumber === parsed.data.sceneNumber)
        : undefined;

    if (parsed.data.section === 'scene' && !currentScene) {
      res.status(404).json({ error: 'নির্বাচিত দৃশ্যটি পাওয়া যায়নি।' });
      return;
    }

    const regen = await regenerateStorySection({
      section: parsed.data.section,
      category: {
        nameEn: category?.nameEn ?? existing.categoryNameEn,
        nameBn: category?.nameBn ?? existing.categoryNameBn,
        systemInstruction: pt?.systemInstruction ?? fallbackSeed.prompt.systemInstruction,
        storytellingRules: pt?.storytellingRules ?? fallbackSeed.prompt.storytellingRules,
        hookGuidelines: pt?.hookGuidelines ?? fallbackSeed.prompt.hookGuidelines,
        endingGuidelines: pt?.endingGuidelines ?? fallbackSeed.prompt.endingGuidelines,
        visualStyleGuide: pt?.visualStyleGuide ?? fallbackSeed.prompt.visualStyleGuide,
      },
      language: existing.language as LanguageCode,
      duration: existing.duration as DurationCode,
      tone: existing.tone as ToneCode,
      currentStory: {
        title: existing.title,
        hook: existing.hook,
        mainStory: existing.mainStory,
        ending: existing.ending,
        cta: existing.cta,
      },
      sceneIndex: parsed.data.sceneNumber,
      currentScene,
      allScenes: existing.scenes,
    });

    let updatedStory;
    if (parsed.data.section === 'hook' && 'hook' in regen) {
      updatedStory = await updateUserStory(existing.id, profile.id, { hook: regen.hook });
    } else if (parsed.data.section === 'main_story' && 'mainStory' in regen) {
      updatedStory = await updateUserStory(existing.id, profile.id, { mainStory: regen.mainStory });
    } else if (parsed.data.section === 'ending' && 'ending' in regen) {
      updatedStory = await updateUserStory(existing.id, profile.id, {
        ending: regen.ending,
        cta: regen.cta,
      });
    } else if (parsed.data.section === 'scene' && 'scene' in regen && regen.scene) {
      const nextScenes = existing.scenes.map((s) =>
        s.sceneNumber === regen.scene!.sceneNumber ? regen.scene! : s,
      );
      updatedStory = await updateUserStory(existing.id, profile.id, { scenes: nextScenes });
    }

    res.json({ story: updatedStory });
  } catch (error) {
    console.error('Section regenerate error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'অংশটি পুনরায় তৈরি করা যায়নি।',
    });
  }
});

// List user's stories (history or saved)
app.get('/api/stories', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = req.profile!;
    const savedOnly = req.query.saved === 'true';
    const categoryIdRaw = typeof req.query.categoryId === 'string' ? parseId(req.query.categoryId) : null;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
    const limit = limitRaw && Number.isInteger(limitRaw) && limitRaw > 0 && limitRaw <= 200 ? limitRaw : 100;

    const items = await listUserStories(profile.id, {
      savedOnly,
      categoryId: categoryIdRaw ?? undefined,
      search,
      limit,
    });
    res.json({ stories: items });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'গল্পের তালিকা লোড করা যায়নি।',
    });
  }
});

// Get single story
app.get('/api/stories/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'অবৈধ স্টোরি আইডি।' });
    return;
  }
  try {
    const profile = req.profile!;
    const story = await getUserStoryById(id, profile.id, profile.role === 'admin');
    if (!story) {
      res.status(404).json({ error: 'গল্পটি পাওয়া যায়নি।' });
      return;
    }
    res.json({ story });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'গল্পটি লোড করা যায়নি।',
    });
  }
});

// Update story (save toggle or edit content & scenes)
app.put('/api/stories/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'অবৈধ স্টোরি আইডি।' });
    return;
  }
  const parsed = updateStorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'গল্পের তথ্য সঠিক নয়।', details: parsed.error.flatten() });
    return;
  }
  try {
    const profile = req.profile!;
    const updated = await updateUserStory(id, profile.id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'গল্পটি পাওয়া যায়নি বা পরিবর্তনের অনুমতি নেই।' });
      return;
    }
    res.json({ story: updated });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'গল্পটি আপডেট করা যায়নি।',
    });
  }
});

// Delete story
app.delete('/api/stories/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'অবৈধ স্টোরি আইডি।' });
    return;
  }
  try {
    const profile = req.profile!;
    const deleted = await deleteUserStory(id, profile.id);
    if (!deleted) {
      res.status(404).json({ error: 'গল্পটি পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'গল্পটি মুছে ফেলা যায়নি।',
    });
  }
});

// --- ADMIN ROUTES (RBAC protected) ---

app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const stats = await getAdminOverviewStats();
    const users = await listAdminUsers();
    const categoriesList = await listCategories(true, true);
    const settings = await getAppSettings();
    res.json({ stats, users, categories: categoriesList, settings });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'অ্যাডমিন ডেটা লোড করা যায়নি।',
    });
  }
});

app.get('/api/admin/categories', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const categoriesList = await listCategories(true, true);
    res.json({ categories: categoriesList });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'ক্যাটাগরি লোড করা যায়নি।',
    });
  }
});

app.post('/api/admin/categories', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const parsed = categoryCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ক্যাটাগরির তথ্য সঠিক নয়।', details: parsed.error.flatten() });
    return;
  }
  if (!validateSafeUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'ছবির URL টি নিরাপদ নয় (http/https বা লোকাল পাথ হতে হবে)।' });
    return;
  }
  try {
    const created = await createCategoryWithPrompt(parsed.data, req.profile!.email);
    res.status(201).json({ category: created });
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : 'ক্যাটাগরি তৈরি করা যায়নি।',
    });
  }
});

app.patch('/api/admin/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'অবৈধ ক্যাটাগরি আইডি।' });
    return;
  }
  const parsed = categoryPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ক্যাটাগরি আপডেটের তথ্য সঠিক নয়।' });
    return;
  }
  if (parsed.data.imageUrl && !validateSafeUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'ছবির URL টি নিরাপদ নয়।' });
    return;
  }
  try {
    const updated = await updateCategory(id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'ক্যাটাগরি পাওয়া যায়নি।' });
      return;
    }
    res.json({ category: updated });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'ক্যাটাগরি আপডেট করা যায়নি।',
    });
  }
});

app.delete('/api/admin/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'অবৈধ ক্যাটাগরি আইডি।' });
    return;
  }
  try {
    const deleted = await deleteCategory(id);
    if (!deleted) {
      res.status(404).json({ error: 'ক্যাটাগরি পাওয়া যায়নি।' });
      return;
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'ক্যাটাগরি মুছে ফেলা যায়নি।',
    });
  }
});

app.put('/api/admin/prompts/:categoryId', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const categoryId = parseId(req.params.categoryId);
  if (!categoryId) {
    res.status(400).json({ error: 'অবৈধ ক্যাটাগরি আইডি।' });
    return;
  }
  const parsed = promptUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'প্রম্পট টেমপ্লেটের তথ্য সঠিক নয়।' });
    return;
  }
  try {
    const saved = await upsertPromptTemplate(categoryId, parsed.data, req.profile!.email);
    res.json({ promptTemplate: saved });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'প্রম্পট সংরক্ষণ করা যায়নি।',
    });
  }
});

app.patch('/api/admin/users/:id/role', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'অবৈধ ইউজার আইডি।' });
    return;
  }
  const parsed = z.object({ role: z.enum(['user', 'admin']) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'অবৈধ রোল।' });
    return;
  }
  try {
    const updated = await updateUserRole(id, parsed.data.role, req.profile!.id);
    if (!updated) {
      res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
      return;
    }
    res.json({ user: updated });
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : 'রোল পরিবর্তন করা যায়নি।',
    });
  }
});

app.put('/api/admin/settings', requireAuth, requireAdmin, async (req, res) => {
  const parsed = appSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'সেটিংসের তথ্য সঠিক নয়।' });
    return;
  }
  try {
    const saved = await updateAppSettings(parsed.data);
    res.json({ settings: saved });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'সেটিংস সংরক্ষণ করা যায়নি।',
    });
  }
});

const PORT = Number(process.env['PORT'] || 3000);

async function startServer() {
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Reels Story Generator server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
