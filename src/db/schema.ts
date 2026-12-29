import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable(
  'profiles',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    displayName: text('display_name').notNull().default(''),
    photoUrl: text('photo_url').notNull().default(''),
    role: text('role').notNull().default('user'), // 'user' | 'admin'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_profiles_email').on(table.email)],
);

export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    nameEn: text('name_en').notNull(),
    nameBn: text('name_bn').notNull(),
    descriptionBn: text('description_bn').notNull().default(''),
    styleSummary: text('style_summary').notNull().default(''),
    iconKey: text('icon_key').notNull().default('film'),
    imageUrl: text('image_url').notNull().default(''),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_categories_active_order').on(table.isActive, table.sortOrder)],
);

export const promptTemplates = pgTable('prompt_templates', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id')
    .references(() => categories.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  systemInstruction: text('system_instruction').notNull(),
  storytellingRules: text('storytelling_rules').notNull().default(''),
  hookGuidelines: text('hook_guidelines').notNull().default(''),
  endingGuidelines: text('ending_guidelines').notNull().default(''),
  visualStyleGuide: text('visual_style_guide').notNull().default(''),
  updatedBy: text('updated_by').notNull().default('system'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const stories = pgTable(
  'stories',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    categoryId: integer('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),
    categoryNameBn: text('category_name_bn').notNull().default(''),
    categoryNameEn: text('category_name_en').notNull().default(''),
    title: text('title').notNull(),
    language: text('language').notNull(), // 'bn' | 'en' | 'banglish'
    duration: text('duration').notNull(), // '30' | '60' | '90'
    tone: text('tone').notNull(), // 'serious' | 'emotional' | 'suspenseful' | 'casual'
    customTopic: text('custom_topic').notNull().default(''),
    hook: text('hook').notNull(),
    mainStory: text('main_story').notNull(),
    ending: text('ending').notNull(),
    cta: text('cta').notNull().default(''),
    isSaved: boolean('is_saved').notNull().default(false),
    wordCount: integer('word_count').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_stories_user_created').on(table.userId, table.createdAt),
    index('idx_stories_user_saved').on(table.userId, table.isSaved),
    index('idx_stories_category').on(table.categoryId),
  ],
);

export const storyScenes = pgTable(
  'story_scenes',
  {
    id: serial('id').primaryKey(),
    storyId: integer('story_id')
      .references(() => stories.id, { onDelete: 'cascade' })
      .notNull(),
    sceneNumber: integer('scene_number').notNull(),
    sceneTitle: text('scene_title').notNull(),
    sceneDescription: text('scene_description').notNull(),
    narration: text('narration').notNull(),
    imagePrompt: text('image_prompt').notNull(),
    videoPrompt: text('video_prompt').notNull(),
    cameraAngle: text('camera_angle').notNull(),
    visualStyle: text('visual_style').notNull(),
    moodLighting: text('mood_lighting').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_story_scenes_story_num').on(table.storyId, table.sceneNumber)],
);

export const appSettings = pgTable('app_settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const profilesRelations = relations(profiles, ({ many }) => ({
  stories: many(stories),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  promptTemplate: one(promptTemplates, {
    fields: [categories.id],
    references: [promptTemplates.categoryId],
  }),
  stories: many(stories),
}));

export const promptTemplatesRelations = relations(promptTemplates, ({ one }) => ({
  category: one(categories, {
    fields: [promptTemplates.categoryId],
    references: [categories.id],
  }),
}));

export const storiesRelations = relations(stories, ({ one, many }) => ({
  author: one(profiles, {
    fields: [stories.userId],
    references: [profiles.id],
  }),
  category: one(categories, {
    fields: [stories.categoryId],
    references: [categories.id],
  }),
  scenes: many(storyScenes),
}));

export const storyScenesRelations = relations(storyScenes, ({ one }) => ({
  story: one(stories, {
    fields: [storyScenes.storyId],
    references: [stories.id],
  }),
}));
