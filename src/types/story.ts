export type LanguageCode = 'bn' | 'en' | 'banglish';
export type DurationCode = '30' | '60' | '90';
export type ToneCode = 'serious' | 'emotional' | 'suspenseful' | 'casual';
export type UserRole = 'user' | 'admin';

export interface ProfileDTO {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
  role: UserRole;
  createdAt: string;
  storyCount?: number;
}

export interface PromptTemplateDTO {
  id: number;
  categoryId: number;
  systemInstruction: string;
  storytellingRules: string;
  hookGuidelines: string;
  endingGuidelines: string;
  visualStyleGuide: string;
  updatedBy: string;
  updatedAt: string;
}

export interface CategoryDTO {
  id: number;
  slug: string;
  nameEn: string;
  nameBn: string;
  descriptionBn: string;
  styleSummary: string;
  iconKey: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
  promptTemplate?: PromptTemplateDTO | null;
}

export interface StorySceneDTO {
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
}

export interface StoryDTO {
  id: number;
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
  isSaved: boolean;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
  scenes: StorySceneDTO[];
}

export interface StorySummaryDTO {
  id: number;
  categoryId: number | null;
  categoryNameBn: string;
  categoryNameEn: string;
  title: string;
  language: LanguageCode;
  duration: DurationCode;
  tone: ToneCode;
  hook: string;
  isSaved: boolean;
  wordCount: number;
  sceneCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettingsDTO {
  platforms: string[];
  historyDedupeCount: number;
  defaultLanguage: LanguageCode;
  defaultDuration: DurationCode;
  defaultTone: ToneCode;
  enabledLanguages: LanguageCode[];
  enabledDurations: DurationCode[];
  enabledTones: ToneCode[];
}

export const LANGUAGE_LABELS: Record<LanguageCode, { label: string; sub: string }> = {
  bn: { label: 'বাংলা', sub: 'Bengali' },
  en: { label: 'English', sub: 'English' },
  banglish: { label: 'Banglish', sub: 'বাংলা ইংরেজি অক্ষরে' },
};

export const DURATION_LABELS: Record<
  DurationCode,
  { label: string; words: string; targetMin: number; targetMax: number; scenes: number }
> = {
  '30': { label: '৩০ সেকেন্ড', words: '৬০–৭৫ শব্দ', targetMin: 60, targetMax: 75, scenes: 4 },
  '60': { label: '৬০ সেকেন্ড', words: '১৩০–১৫০ শব্দ', targetMin: 130, targetMax: 150, scenes: 6 },
  '90': { label: '৯০ সেকেন্ড', words: 'প্রায় ২০০ শব্দ', targetMin: 190, targetMax: 215, scenes: 8 },
};

export const TONE_LABELS: Record<ToneCode, { label: string; en: string }> = {
  serious: { label: 'সিরিয়াস', en: 'Serious' },
  emotional: { label: 'ইমোশনাল', en: 'Emotional' },
  suspenseful: { label: 'সাসপেন্সফুল', en: 'Suspenseful' },
  casual: { label: 'ক্যাজুয়াল', en: 'Casual' },
};

export type AppPage =
  | 'dashboard'
  | 'generator'
  | 'result'
  | 'history'
  | 'saved'
  | 'editor'
  | 'admin'
  | 'admin-categories'
  | 'admin-prompts';

export function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}
