import { and, asc, count, desc, eq, ne } from 'drizzle-orm';
import { db } from './index.ts';
import {
  appSettings,
  categories,
  profiles,
  promptTemplates,
  stories,
  storyScenes,
} from './schema.ts';
import { DEFAULT_APP_SETTINGS, DEFAULT_CATEGORIES } from './seedData.ts';
import { countWords, type AppSettingsDTO, type DurationCode, type LanguageCode, type ToneCode } from '../types/story.ts';

const INITIAL_ADMIN_EMAIL = (process.env['INITIAL_ADMIN_EMAIL'] || 'asaduzzamanasif30@gmail.com')
  .trim()
  .toLowerCase();

export type ProfileRecord = typeof profiles.$inferSelect;

let seedPromise: Promise<void> | null = null;

export async function ensureDefaultSeedData(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }
  seedPromise = (async () => {
    try {
      const existingCats = await db.select({ slug: categories.slug }).from(categories);
      const existingSlugs = new Set(existingCats.map((c) => c.slug));

      for (const item of DEFAULT_CATEGORIES) {
        if (!existingSlugs.has(item.slug)) {
          const [inserted] = await db
            .insert(categories)
            .values({
              slug: item.slug,
              nameEn: item.nameEn,
              nameBn: item.nameBn,
              descriptionBn: item.descriptionBn,
              styleSummary: item.styleSummary,
              iconKey: item.iconKey,
              imageUrl: item.imageUrl,
              isActive: item.isActive,
              sortOrder: item.sortOrder,
            })
            .onConflictDoNothing({ target: categories.slug })
            .returning();

          if (inserted) {
            await db
              .insert(promptTemplates)
              .values({
                categoryId: inserted.id,
                systemInstruction: item.prompt.systemInstruction,
                storytellingRules: item.prompt.storytellingRules,
                hookGuidelines: item.prompt.hookGuidelines,
                endingGuidelines: item.prompt.endingGuidelines,
                visualStyleGuide: item.prompt.visualStyleGuide,
                updatedBy: 'system',
              })
              .onConflictDoNothing({ target: promptTemplates.categoryId });
          }
        }
      }

      await db
        .insert(appSettings)
        .values({
          key: 'generation_config',
          value: DEFAULT_APP_SETTINGS,
        })
        .onConflictDoNothing({ target: appSettings.key });
    } catch (error) {
      seedPromise = null;
      console.error('Database seed initialization failed:', error);
      throw new Error('ডেটাবেস প্রস্তুত করতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।', {
        cause: error,
      });
    }
  })();
  return seedPromise;
}

export async function getOrCreateProfile(input: {
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
}): Promise<ProfileRecord> {
  try {
    const normalizedEmail = input.email.trim().toLowerCase();
    const shouldBeAdmin = normalizedEmail === INITIAL_ADMIN_EMAIL;

    const existing = await db
      .select()
      .from(profiles)
      .where(eq(profiles.uid, input.uid))
      .limit(1);

    if (existing[0]) {
      const nextRole = shouldBeAdmin ? 'admin' : existing[0].role;
      const [updated] = await db
        .update(profiles)
        .set({
          email: input.email || existing[0].email,
          displayName: input.displayName || existing[0].displayName,
          photoUrl: input.photoUrl || existing[0].photoUrl,
          role: nextRole,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, existing[0].id))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(profiles)
      .values({
        uid: input.uid,
        email: input.email,
        displayName: input.displayName,
        photoUrl: input.photoUrl,
        role: shouldBeAdmin ? 'admin' : 'user',
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: {
          email: input.email,
          displayName: input.displayName,
          photoUrl: input.photoUrl,
          updatedAt: new Date(),
        },
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Database profile upsert failed:', error);
    throw new Error('ব্যবহারকারীর প্রোফাইল লোড করা যায়নি।', { cause: error });
  }
}

export async function listCategories(includeInactive = false, includePrompts = false) {
  await ensureDefaultSeedData();
  try {
    const catRows = includeInactive
      ? await db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id))
      : await db
          .select()
          .from(categories)
          .where(eq(categories.isActive, true))
          .orderBy(asc(categories.sortOrder), asc(categories.id));

    if (!includePrompts) {
      return catRows.map((c) => ({ ...c, promptTemplate: null }));
    }

    const promptRows = await db.select().from(promptTemplates);
    const promptMap = new Map(promptRows.map((p) => [p.categoryId, p]));

    return catRows.map((c) => ({
      ...c,
      promptTemplate: promptMap.get(c.id) ?? null,
    }));
  } catch (error) {
    console.error('Failed to list categories:', error);
    throw new Error('ক্যাটাগরি তালিকা লোড করা যায়নি।', { cause: error });
  }
}

export async function getCategoryWithPrompt(categoryId: number) {
  await ensureDefaultSeedData();
  try {
    const rows = await db
      .select()
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1);
    const category = rows[0];
    if (!category) return null;

    const promptRows = await db
      .select()
      .from(promptTemplates)
      .where(eq(promptTemplates.categoryId, category.id))
      .limit(1);

    return {
      ...category,
      promptTemplate: promptRows[0] ?? null,
    };
  } catch (error) {
    console.error('Failed to get category:', error);
    throw new Error('ক্যাটাগরি তথ্য পাওয়া যায়নি।', { cause: error });
  }
}

export async function createCategoryWithPrompt(
  input: {
    slug: string;
    nameEn: string;
    nameBn: string;
    descriptionBn: string;
    styleSummary: string;
    iconKey: string;
    imageUrl: string;
    isActive: boolean;
    sortOrder: number;
    systemInstruction: string;
    storytellingRules: string;
    hookGuidelines: string;
    endingGuidelines: string;
    visualStyleGuide: string;
  },
  updatedBy: string,
) {
  try {
    const [created] = await db
      .insert(categories)
      .values({
        slug: input.slug,
        nameEn: input.nameEn,
        nameBn: input.nameBn,
        descriptionBn: input.descriptionBn,
        styleSummary: input.styleSummary,
        iconKey: input.iconKey,
        imageUrl: input.imageUrl,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      })
      .returning();

    const [prompt] = await db
      .insert(promptTemplates)
      .values({
        categoryId: created.id,
        systemInstruction: input.systemInstruction,
        storytellingRules: input.storytellingRules,
        hookGuidelines: input.hookGuidelines,
        endingGuidelines: input.endingGuidelines,
        visualStyleGuide: input.visualStyleGuide,
        updatedBy,
      })
      .returning();

    return { ...created, promptTemplate: prompt };
  } catch (error) {
    console.error('Failed to create category:', error);
    throw new Error('নতুন ক্যাটাগরি তৈরি করা যায়নি। স্লাগটি ইউনিক কি না যাচাই করুন।', {
      cause: error,
    });
  }
}

export async function updateCategory(
  id: number,
  patch: Partial<{
    slug: string;
    nameEn: string;
    nameBn: string;
    descriptionBn: string;
    styleSummary: string;
    iconKey: string;
    imageUrl: string;
    isActive: boolean;
    sortOrder: number;
  }>,
) {
  try {
    const [updated] = await db
      .update(categories)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(categories.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Failed to update category:', error);
    throw new Error('ক্যাটাগরি আপডেট করা যায়নি।', { cause: error });
  }
}

export async function deleteCategory(id: number) {
  try {
    const [deleted] = await db
      .delete(categories)
      .where(eq(categories.id, id))
      .returning();
    return deleted ?? null;
  } catch (error) {
    console.error('Failed to delete category:', error);
    throw new Error('ক্যাটাগরি মুছে ফেলা যায়নি।', { cause: error });
  }
}

export async function upsertPromptTemplate(
  categoryId: number,
  input: {
    systemInstruction: string;
    storytellingRules: string;
    hookGuidelines: string;
    endingGuidelines: string;
    visualStyleGuide: string;
  },
  updatedBy: string,
) {
  try {
    const [saved] = await db
      .insert(promptTemplates)
      .values({
        categoryId,
        ...input,
        updatedBy,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: promptTemplates.categoryId,
        set: {
          ...input,
          updatedBy,
          updatedAt: new Date(),
        },
      })
      .returning();
    return saved;
  } catch (error) {
    console.error('Failed to save prompt template:', error);
    throw new Error('প্রম্পট টেমপ্লেট সংরক্ষণ করা যায়নি।', { cause: error });
  }
}

export async function getAppSettings(): Promise<AppSettingsDTO> {
  await ensureDefaultSeedData();
  try {
    const rows = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, 'generation_config'))
      .limit(1);
    const val = rows[0]?.value as Partial<AppSettingsDTO> | undefined;
    return {
      ...DEFAULT_APP_SETTINGS,
      ...val,
    } as AppSettingsDTO;
  } catch (error) {
    console.error('Failed to read app settings:', error);
    throw new Error('অ্যাপ সেটিংস লোড করা যায়নি।', { cause: error });
  }
}

export async function updateAppSettings(settings: AppSettingsDTO): Promise<AppSettingsDTO> {
  try {
    const [saved] = await db
      .insert(appSettings)
      .values({
        key: 'generation_config',
        value: settings,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: {
          value: settings,
          updatedAt: new Date(),
        },
      })
      .returning();
    return saved.value as AppSettingsDTO;
  } catch (error) {
    console.error('Failed to update app settings:', error);
    throw new Error('অ্যাপ সেটিংস আপডেট করা যায়নি।', { cause: error });
  }
}

export async function getRecentStoryTitlesForUser(
  userId: number,
  categoryId: number,
  limit = 12,
): Promise<Array<{ title: string; hook: string }>> {
  try {
    return await db
      .select({ title: stories.title, hook: stories.hook })
      .from(stories)
      .where(and(eq(stories.userId, userId), eq(stories.categoryId, categoryId)))
      .orderBy(desc(stories.createdAt))
      .limit(limit);
  } catch (error) {
    console.error('Failed to read recent titles:', error);
    return [];
  }
}

export async function createStoryWithScenes(input: {
  userId: number;
  categoryId: number | null;
  categoryNameBn: string;
  categoryNameEn: string;
  title: string;
  language: LanguageCode;
  duration: DurationCode;
  tone: ToneCode;
  customTopic: string;
  hook: string;
  mainStory: string;
  ending: string;
  cta: string;
  isSaved?: boolean;
  scenes: Array<{
    sceneNumber: number;
    sceneTitle: string;
    sceneDescription: string;
    narration: string;
    imagePrompt: string;
    videoPrompt: string;
    cameraAngle: string;
    visualStyle: string;
    moodLighting: string;
  }>;
}) {
  try {
    const totalWords = countWords(`${input.hook} ${input.mainStory} ${input.ending} ${input.cta}`);

    const [createdStory] = await db
      .insert(stories)
      .values({
        userId: input.userId,
        categoryId: input.categoryId,
        categoryNameBn: input.categoryNameBn,
        categoryNameEn: input.categoryNameEn,
        title: input.title,
        language: input.language,
        duration: input.duration,
        tone: input.tone,
        customTopic: input.customTopic,
        hook: input.hook,
        mainStory: input.mainStory,
        ending: input.ending,
        cta: input.cta,
        isSaved: input.isSaved ?? false,
        wordCount: totalWords,
      })
      .returning();

    let insertedScenes: Array<typeof storyScenes.$inferSelect> = [];
    if (input.scenes.length > 0) {
      insertedScenes = await db
        .insert(storyScenes)
        .values(
          input.scenes.map((s, idx) => ({
            storyId: createdStory.id,
            sceneNumber: s.sceneNumber || idx + 1,
            sceneTitle: s.sceneTitle,
            sceneDescription: s.sceneDescription,
            narration: s.narration,
            imagePrompt: s.imagePrompt,
            videoPrompt: s.videoPrompt,
            cameraAngle: s.cameraAngle,
            visualStyle: s.visualStyle,
            moodLighting: s.moodLighting,
          })),
        )
        .returning();
    }

    return {
      ...createdStory,
      createdAt: createdStory.createdAt.toISOString(),
      updatedAt: createdStory.updatedAt.toISOString(),
      scenes: insertedScenes.map((sc) => ({
        ...sc,
        createdAt: sc.createdAt.toISOString(),
        updatedAt: sc.updatedAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error('Failed to save story:', error);
    throw new Error('গল্পটি ডেটাবেসে সংরক্ষণ করা যায়নি।', { cause: error });
  }
}

export async function listUserStories(
  userId: number,
  options?: { savedOnly?: boolean; categoryId?: number; search?: string; limit?: number },
) {
  try {
    const conditions = [eq(stories.userId, userId)];
    if (options?.savedOnly) {
      conditions.push(eq(stories.isSaved, true));
    }
    if (options?.categoryId) {
      conditions.push(eq(stories.categoryId, options.categoryId));
    }

    const rows = await db
      .select({
        id: stories.id,
        categoryId: stories.categoryId,
        categoryNameBn: stories.categoryNameBn,
        categoryNameEn: stories.categoryNameEn,
        title: stories.title,
        language: stories.language,
        duration: stories.duration,
        tone: stories.tone,
        hook: stories.hook,
        isSaved: stories.isSaved,
        wordCount: stories.wordCount,
        createdAt: stories.createdAt,
        updatedAt: stories.updatedAt,
      })
      .from(stories)
      .where(and(...conditions))
      .orderBy(desc(stories.createdAt))
      .limit(options?.limit ?? 100);

    const sceneCounts = await db
      .select({
        storyId: storyScenes.storyId,
        total: count(storyScenes.id),
      })
      .from(storyScenes)
      .groupBy(storyScenes.storyId);
    const countMap = new Map(sceneCounts.map((s) => [s.storyId, Number(s.total)]));

    const search = options?.search?.trim().toLowerCase();
    return rows
      .filter((row) => {
        if (!search) return true;
        return (
          row.title.toLowerCase().includes(search) ||
          row.categoryNameBn.toLowerCase().includes(search) ||
          row.categoryNameEn.toLowerCase().includes(search) ||
          row.hook.toLowerCase().includes(search)
        );
      })
      .map((row) => ({
        ...row,
        sceneCount: countMap.get(row.id) ?? 0,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      }));
  } catch (error) {
    console.error('Failed to list user stories:', error);
    throw new Error('গল্পের তালিকা লোড করা যায়নি।', { cause: error });
  }
}

export async function getUserStoryById(storyId: number, userId: number, isAdmin = false) {
  try {
    const condition = isAdmin
      ? eq(stories.id, storyId)
      : and(eq(stories.id, storyId), eq(stories.userId, userId));

    const rows = await db.select().from(stories).where(condition).limit(1);
    const story = rows[0];
    if (!story) return null;

    const scenes = await db
      .select()
      .from(storyScenes)
      .where(eq(storyScenes.storyId, story.id))
      .orderBy(asc(storyScenes.sceneNumber), asc(storyScenes.id));

    return {
      ...story,
      createdAt: story.createdAt.toISOString(),
      updatedAt: story.updatedAt.toISOString(),
      scenes: scenes.map((s) => ({
        id: s.id,
        sceneNumber: s.sceneNumber,
        sceneTitle: s.sceneTitle,
        sceneDescription: s.sceneDescription,
        narration: s.narration,
        imagePrompt: s.imagePrompt,
        videoPrompt: s.videoPrompt,
        cameraAngle: s.cameraAngle,
        visualStyle: s.visualStyle,
        moodLighting: s.moodLighting,
      })),
    };
  } catch (error) {
    console.error('Failed to fetch story:', error);
    throw new Error('গল্পটি লোড করা যায়নি।', { cause: error });
  }
}

export async function updateUserStory(
  storyId: number,
  userId: number,
  patch: {
    title?: string;
    hook?: string;
    mainStory?: string;
    ending?: string;
    cta?: string;
    isSaved?: boolean;
    scenes?: Array<{
      id?: number;
      sceneNumber: number;
      sceneTitle: string;
      sceneDescription: string;
      narration: string;
      imagePrompt: string;
      videoPrompt: string;
      cameraAngle: string;
      visualStyle: string;
      moodLighting: string;
    }>;
  },
) {
  try {
    const existingRows = await db
      .select()
      .from(stories)
      .where(and(eq(stories.id, storyId), eq(stories.userId, userId)))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) return null;

    const nextHook = patch.hook ?? existing.hook;
    const nextMain = patch.mainStory ?? existing.mainStory;
    const nextEnding = patch.ending ?? existing.ending;
    const nextCta = patch.cta ?? existing.cta;
    const totalWords = countWords(`${nextHook} ${nextMain} ${nextEnding} ${nextCta}`);

    await db
      .update(stories)
      .set({
        title: patch.title ?? existing.title,
        hook: nextHook,
        mainStory: nextMain,
        ending: nextEnding,
        cta: nextCta,
        isSaved: patch.isSaved ?? existing.isSaved,
        wordCount: totalWords,
        updatedAt: new Date(),
      })
      .where(eq(stories.id, storyId));

    if (Array.isArray(patch.scenes)) {
      await db.delete(storyScenes).where(eq(storyScenes.storyId, storyId));
      if (patch.scenes.length > 0) {
        await db.insert(storyScenes).values(
          patch.scenes.map((s, idx) => ({
            storyId,
            sceneNumber: s.sceneNumber || idx + 1,
            sceneTitle: s.sceneTitle,
            sceneDescription: s.sceneDescription,
            narration: s.narration,
            imagePrompt: s.imagePrompt,
            videoPrompt: s.videoPrompt,
            cameraAngle: s.cameraAngle,
            visualStyle: s.visualStyle,
            moodLighting: s.moodLighting,
          })),
        );
      }
    }

    return getUserStoryById(storyId, userId);
  } catch (error) {
    console.error('Failed to update story:', error);
    throw new Error('গল্পের পরিবর্তন সংরক্ষণ করা যায়নি।', { cause: error });
  }
}

export async function deleteUserStory(storyId: number, userId: number) {
  try {
    const [deleted] = await db
      .delete(stories)
      .where(and(eq(stories.id, storyId), eq(stories.userId, userId)))
      .returning();
    return deleted ?? null;
  } catch (error) {
    console.error('Failed to delete story:', error);
    throw new Error('গল্পটি মুছে ফেলা যায়নি।', { cause: error });
  }
}

export async function getUserDashboardStats(userId: number) {
  try {
    const [totalRow] = await db
      .select({ total: count(stories.id) })
      .from(stories)
      .where(eq(stories.userId, userId));
    const [savedRow] = await db
      .select({ total: count(stories.id) })
      .from(stories)
      .where(and(eq(stories.userId, userId), eq(stories.isSaved, true)));
    const [catRow] = await db
      .select({ total: count(categories.id) })
      .from(categories)
      .where(eq(categories.isActive, true));

    return {
      totalStories: Number(totalRow?.total ?? 0),
      savedStories: Number(savedRow?.total ?? 0),
      activeCategories: Number(catRow?.total ?? 0),
    };
  } catch (error) {
    console.error('Failed to load dashboard stats:', error);
    throw new Error('পরিসংখ্যান লোড করা যায়নি।', { cause: error });
  }
}

export async function listAdminUsers() {
  try {
    const users = await db.select().from(profiles).orderBy(desc(profiles.createdAt));
    const counts = await db
      .select({ userId: stories.userId, total: count(stories.id) })
      .from(stories)
      .groupBy(stories.userId);
    const countMap = new Map(counts.map((c) => [c.userId, Number(c.total)]));

    return users.map((u) => ({
      ...u,
      storyCount: countMap.get(u.id) ?? 0,
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
    }));
  } catch (error) {
    console.error('Failed to list users:', error);
    throw new Error('ব্যবহারকারীদের তালিকা লোড করা যায়নি।', { cause: error });
  }
}

export async function updateUserRole(targetUserId: number, role: 'user' | 'admin', actorId: number) {
  if (targetUserId === actorId && role !== 'admin') {
    throw new Error('আপনি নিজের অ্যাডমিন রোল পরিবর্তন করতে পারবেন না।');
  }
  try {
    const [adminCountRow] = await db
      .select({ total: count(profiles.id) })
      .from(profiles)
      .where(and(eq(profiles.role, 'admin'), ne(profiles.id, targetUserId)));

    if (role !== 'admin' && Number(adminCountRow?.total ?? 0) === 0) {
      throw new Error('অন্তত একজন অ্যাডমিন থাকা আবশ্যক।');
    }

    const [updated] = await db
      .update(profiles)
      .set({ role, updatedAt: new Date() })
      .where(eq(profiles.id, targetUserId))
      .returning();
    return updated ?? null;
  } catch (error) {
    if (error instanceof Error && error.message.includes('অ্যাডমিন')) {
      throw error;
    }
    console.error('Failed to update user role:', error);
    throw new Error('ব্যবহারকারীর রোল পরিবর্তন করা যায়নি।', { cause: error });
  }
}

export async function getAdminOverviewStats() {
  try {
    const [userRow] = await db.select({ total: count(profiles.id) }).from(profiles);
    const [storyRow] = await db.select({ total: count(stories.id) }).from(stories);
    const [catRow] = await db.select({ total: count(categories.id) }).from(categories);
    const [activeCatRow] = await db
      .select({ total: count(categories.id) })
      .from(categories)
      .where(eq(categories.isActive, true));

    return {
      totalUsers: Number(userRow?.total ?? 0),
      totalStories: Number(storyRow?.total ?? 0),
      totalCategories: Number(catRow?.total ?? 0),
      activeCategories: Number(activeCatRow?.total ?? 0),
    };
  } catch (error) {
    console.error('Failed to load admin overview:', error);
    throw new Error('অ্যাডমিন তথ্য লোড করা যায়নি।', { cause: error });
  }
}
