import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { DURATION_LABELS, type DurationCode, type LanguageCode, type StorySceneDTO, type ToneCode } from '../types/story.ts';

const GEMINI_MODEL = 'gemini-helium';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY কনফিগার করা হয়নি। Settings > Secrets প্যানেল থেকে API key যুক্ত করুন।',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const SceneSchema = z.object({
  scene_number: z.number().int().min(1),
  scene_title: z.string().min(1),
  scene_description: z.string().min(1),
  narration: z.string().min(1),
  image_prompt: z.string().min(1),
  video_prompt: z.string().min(1),
  camera_angle: z.string().min(1),
  visual_style: z.string().min(1),
  mood_lighting: z.string().min(1),
});

const FullStoryResponseSchema = z.object({
  title: z.string().min(1),
  category: z.string().min(1),
  language: z.string().min(1),
  duration: z.string().min(1),
  tone: z.string().min(1),
  hook: z.string().min(1),
  main_story: z.string().min(1),
  ending: z.string().min(1),
  cta: z.string().min(1),
  scenes: z.array(SceneSchema).min(3).max(10),
});

const FULL_STORY_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short punchy story title in the selected language.' },
    category: { type: 'string', description: 'Selected category name.' },
    language: { type: 'string', description: 'Selected output language code.' },
    duration: { type: 'string', description: 'Video duration in seconds.' },
    tone: { type: 'string', description: 'Selected story tone.' },
    hook: { type: 'string', description: 'Powerful 3-5 second viral opening hook.' },
    main_story: {
      type: 'string',
      description: 'Complete main story script matching target duration word count.',
    },
    ending: {
      type: 'string',
      description: 'Category-appropriate twist, emotional payoff, lesson, punchline, or fact.',
    },
    cta: {
      type: 'string',
      description: 'Natural short-form video call-to-action (follow, comment, share, save).',
    },
    scenes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          scene_number: { type: 'integer' },
          scene_title: { type: 'string' },
          scene_description: { type: 'string' },
          narration: { type: 'string' },
          image_prompt: {
            type: 'string',
            description:
              'Detailed English AI image generation prompt (9:16 vertical framing) with consistent character and location details.',
          },
          video_prompt: {
            type: 'string',
            description:
              'Detailed English AI video motion prompt describing camera movement, subject motion, and pacing.',
          },
          camera_angle: { type: 'string' },
          visual_style: { type: 'string' },
          mood_lighting: { type: 'string' },
        },
        required: [
          'scene_number',
          'scene_title',
          'scene_description',
          'narration',
          'image_prompt',
          'video_prompt',
          'camera_angle',
          'visual_style',
          'mood_lighting',
        ],
      },
    },
  },
  required: [
    'title',
    'category',
    'language',
    'duration',
    'tone',
    'hook',
    'main_story',
    'ending',
    'cta',
    'scenes',
  ],
};

function getLanguageInstruction(language: LanguageCode): string {
  switch (language) {
    case 'bn':
      return 'Write title, hook, main_story, ending, cta, scene_title, scene_description, and narration in natural, conversational Bengali (বাংলা script, e.g., চমৎকার, সহজবোধ্য কথ্য বাংলা). Keep image_prompt, video_prompt, camera_angle, visual_style, and mood_lighting in crisp English so AI image/video generators perform best.';
    case 'banglish':
      return 'Write title, hook, main_story, ending, cta, scene_title, scene_description, and narration strictly in natural Banglish (Bengali spoken language written using English Latin alphabet, e.g., "Sokal belay jokhon baba barir bahire ber holen..."). Do NOT use Bengali Unicode script for spoken content. Keep image_prompt, video_prompt, camera_angle, visual_style, and mood_lighting in crisp English.';
    default:
      return 'Write ALL fields strictly in vivid, natural conversational English tailored for short-form video voiceover.';
  }
}

function getToneInstruction(tone: ToneCode): string {
  switch (tone) {
    case 'serious':
      return 'Serious, composed, impactful tone with grounded realism and deliberate pacing.';
    case 'emotional':
      return 'Warm, deeply moving, heartfelt emotional tone that resonates with everyday human relationships.';
    case 'suspenseful':
      return 'Tense, suspenseful, curiosity-driven tone with tight rhythmic beats and lingering dread or anticipation.';
    case 'casual':
      return 'Friendly, energetic, relaxed conversational tone like speaking directly to a close friend.';
  }
}

function mapGeminiError(error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error);
  console.error('Gemini API error:', message);
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
    return new Error(
      'Gemini API key যাচাই করা যায়নি। অনুগ্রহ করে Settings > Secrets প্যানেল থেকে API key পরীক্ষা করুন।',
    );
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return new Error('API কোটা সীমা অতিক্রম করেছে। কিছুক্ষণ পর আবার চেষ্টা করুন।');
  }
  if (message.includes('GEMINI_API_KEY')) {
    return new Error(message);
  }
  return new Error('AI গল্প তৈরি করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
}

function parseJsonSafely(raw: string | undefined): unknown {
  if (!raw || !raw.trim()) {
    throw new Error('AI থেকে খালি রেসপন্স এসেছে।');
  }
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

export interface CategoryPromptInput {
  nameEn: string;
  nameBn: string;
  systemInstruction: string;
  storytellingRules: string;
  hookGuidelines: string;
  endingGuidelines: string;
  visualStyleGuide: string;
}

export async function generateFullStory(params: {
  category: CategoryPromptInput;
  language: LanguageCode;
  duration: DurationCode;
  tone: ToneCode;
  customTopic: string;
  recentHistory: Array<{ title: string; hook: string }>;
}) {
  const ai = getGeminiClient();
  const durationMeta = DURATION_LABELS[params.duration];

  const dedupeBlock =
    params.recentHistory.length > 0
      ? `\n\nRECENT STORIES ALREADY CREATED (DO NOT REPEAT these premises, characters, plot twists, or hooks — invent something fresh and distinct):\n${params.recentHistory
          .map((item, idx) => `${idx + 1}. "${item.title}" — Hook: "${item.hook.slice(0, 90)}"`)
          .join('\n')}`
      : '';

  const systemInstruction = [
    params.category.systemInstruction,
    '',
    `CATEGORY RULES: ${params.category.storytellingRules}`,
    `HOOK RULE: ${params.category.hookGuidelines}`,
    `ENDING & CTA RULE: ${params.category.endingGuidelines}`,
    `VISUAL CONSISTENCY RULE: ${params.category.visualStyleGuide}`,
    '',
    `OUTPUT LANGUAGE RULE: ${getLanguageInstruction(params.language)}`,
    `TONE RULE: ${getToneInstruction(params.tone)}`,
    `DURATION & LENGTH RULE: Target ${params.duration}-second short-form video (Facebook Reels / YouTube Shorts / TikTok). Combined spoken script (hook + main_story + ending + cta) should be approximately ${durationMeta.targetMin}–${durationMeta.targetMax} words. Break the story cleanly into exactly ${durationMeta.scenes} sequential scenes covering the entire arc from hook to ending.`,
    'CHARACTER & LOCATION CONSISTENCY: Define explicit consistent appearance (age, clothing color, hair, facial features, setting props) and reuse those exact descriptors in every scene’s image_prompt and video_prompt so generated visuals feel like one cohesive short film.',
    'Always return valid JSON matching the exact required schema.',
  ].join('\n');

  const userPrompt = params.customTopic.trim()
    ? `Create an original ${params.duration}-second short-form video story script for category "${params.category.nameEn}" (${params.category.nameBn}).\nCustom Topic / Instruction from creator: "${params.customTopic.trim()}"\nTone: ${params.tone}\nLanguage code: ${params.language}\nEnsure every scene matches its corresponding spoken narration word-for-word in meaning.${dedupeBlock}`
    : `Create a completely original, scroll-stopping ${params.duration}-second short-form video story script for category "${params.category.nameEn}" (${params.category.nameBn}).\nNo custom topic was provided, so invent an unforgettable, culturally resonant original concept.\nTone: ${params.tone}\nLanguage code: ${params.language}\nEnsure every scene matches its corresponding spoken narration word-for-word in meaning.${dedupeBlock}`;

  try {
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: systemInstruction,
      input: userPrompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: FULL_STORY_JSON_SCHEMA,
      },
    });

    const parsed = FullStoryResponseSchema.parse(parseJsonSafely(interaction.output_text));

    const scenes: StorySceneDTO[] = parsed.scenes.map((s, idx) => ({
      sceneNumber: idx + 1,
      sceneTitle: s.scene_title.trim(),
      sceneDescription: s.scene_description.trim(),
      narration: s.narration.trim(),
      imagePrompt: s.image_prompt.trim(),
      videoPrompt: s.video_prompt.trim(),
      cameraAngle: s.camera_angle.trim(),
      visualStyle: s.visual_style.trim(),
      moodLighting: s.mood_lighting.trim(),
    }));

    return {
      title: parsed.title.trim(),
      hook: parsed.hook.trim(),
      mainStory: parsed.main_story.trim(),
      ending: parsed.ending.trim(),
      cta: parsed.cta.trim(),
      scenes,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Gemini structured validation failed:', error.issues);
      throw new Error('AI থেকে প্রাপ্ত গল্পের কাঠামো সঠিক হয়নি। অনুগ্রহ করে আবার জেনারেট করুন।');
    }
    throw mapGeminiError(error);
  }
}

export type RegenerateSectionType = 'hook' | 'main_story' | 'ending' | 'scene';

export async function regenerateStorySection(params: {
  section: RegenerateSectionType;
  category: CategoryPromptInput;
  language: LanguageCode;
  duration: DurationCode;
  tone: ToneCode;
  currentStory: {
    title: string;
    hook: string;
    mainStory: string;
    ending: string;
    cta: string;
  };
  sceneIndex?: number;
  currentScene?: StorySceneDTO;
  allScenes?: StorySceneDTO[];
}) {
  const ai = getGeminiClient();
  const durationMeta = DURATION_LABELS[params.duration];

  const baseSystem = [
    params.category.systemInstruction,
    `OUTPUT LANGUAGE RULE: ${getLanguageInstruction(params.language)}`,
    `TONE RULE: ${getToneInstruction(params.tone)}`,
    `VISUAL STYLE GUIDE: ${params.category.visualStyleGuide}`,
    'Return ONLY valid JSON matching the requested schema. Do NOT alter unrequested sections.',
  ].join('\n');

  try {
    if (params.section === 'hook') {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: `${baseSystem}\nHOOK RULE: ${params.category.hookGuidelines}`,
        input: `Write a fresh, stronger, completely different 3–5 second Viral Hook for this existing story without changing the core plot.\nTitle: ${params.currentStory.title}\nCurrent Hook (replace this): ${params.currentStory.hook}\nMain Story: ${params.currentStory.mainStory}\nEnding: ${params.currentStory.ending}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              hook: { type: 'string' },
            },
            required: ['hook'],
          },
        },
      });
      const data = z.object({ hook: z.string().min(1) }).parse(parseJsonSafely(interaction.output_text));
      return { hook: data.hook.trim() };
    }

    if (params.section === 'main_story') {
      const targetMainWords = Math.max(40, Math.round((durationMeta.targetMin + durationMeta.targetMax) / 2 * 0.68));
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: `${baseSystem}\nSTORYTELLING RULES: ${params.category.storytellingRules}`,
        input: `Rewrite ONLY the Main Story section so it is more engaging, vivid, and natural (approximately ${targetMainWords} words) while fitting smoothly between the existing Hook and Ending.\nTitle: ${params.currentStory.title}\nExisting Hook: ${params.currentStory.hook}\nCurrent Main Story (replace this): ${params.currentStory.mainStory}\nExisting Ending: ${params.currentStory.ending}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              main_story: { type: 'string' },
            },
            required: ['main_story'],
          },
        },
      });
      const data = z
        .object({ main_story: z.string().min(1) })
        .parse(parseJsonSafely(interaction.output_text));
      return { mainStory: data.main_story.trim() };
    }

    if (params.section === 'ending') {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: `${baseSystem}\nENDING & CTA RULE: ${params.category.endingGuidelines}`,
        input: `Write a fresh, stronger Twist / Ending and matching CTA for this existing story without changing the Hook or Main Story.\nTitle: ${params.currentStory.title}\nExisting Hook: ${params.currentStory.hook}\nExisting Main Story: ${params.currentStory.mainStory}\nCurrent Ending (replace this): ${params.currentStory.ending}\nCurrent CTA: ${params.currentStory.cta}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              ending: { type: 'string' },
              cta: { type: 'string' },
            },
            required: ['ending', 'cta'],
          },
        },
      });
      const data = z
        .object({ ending: z.string().min(1), cta: z.string().min(1) })
        .parse(parseJsonSafely(interaction.output_text));
      return { ending: data.ending.trim(), cta: data.cta.trim() };
    }

    // Regenerate individual scene
    if (!params.currentScene) {
      throw new Error('পুনরায় তৈরির জন্য সঠিক দৃশ্য নির্বাচন করা হয়নি।');
    }

    const otherScenesContext = (params.allScenes ?? [])
      .filter((s) => s.sceneNumber !== params.currentScene?.sceneNumber)
      .map((s) => `Scene ${s.sceneNumber}: ${s.sceneTitle} — Visual cue: ${s.imagePrompt.slice(0, 140)}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: `${baseSystem}\nMaintain strict character appearance, wardrobe, and location consistency with the surrounding scenes.`,
      input: `Regenerate ONLY Scene ${params.currentScene.sceneNumber} with richer cinematic detail, clearer camera direction, and stronger AI image/video prompts.\nStory Title: ${params.currentStory.title}\nHook: ${params.currentStory.hook}\nMain Story: ${params.currentStory.mainStory}\nEnding: ${params.currentStory.ending}\nCurrent Scene ${params.currentScene.sceneNumber} Narration: ${params.currentScene.narration}\nOther Scenes for Continuity:\n${otherScenesContext}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            scene_number: { type: 'integer' },
            scene_title: { type: 'string' },
            scene_description: { type: 'string' },
            narration: { type: 'string' },
            image_prompt: { type: 'string' },
            video_prompt: { type: 'string' },
            camera_angle: { type: 'string' },
            visual_style: { type: 'string' },
            mood_lighting: { type: 'string' },
          },
          required: [
            'scene_number',
            'scene_title',
            'scene_description',
            'narration',
            'image_prompt',
            'video_prompt',
            'camera_angle',
            'visual_style',
            'mood_lighting',
          ],
        },
      },
    });

    const parsed = SceneSchema.parse(parseJsonSafely(interaction.output_text));
    return {
      scene: {
        sceneNumber: params.currentScene.sceneNumber,
        sceneTitle: parsed.scene_title.trim(),
        sceneDescription: parsed.scene_description.trim(),
        narration: parsed.narration.trim(),
        imagePrompt: parsed.image_prompt.trim(),
        videoPrompt: parsed.video_prompt.trim(),
        cameraAngle: parsed.camera_angle.trim(),
        visualStyle: parsed.visual_style.trim(),
        moodLighting: parsed.mood_lighting.trim(),
      },
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error('পুনরায় জেনারেট করা অংশের কাঠামো সঠিক হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
    }
    throw mapGeminiError(error);
  }
}
