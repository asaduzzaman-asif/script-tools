export interface DefaultCategorySeed {
  slug: string;
  nameEn: string;
  nameBn: string;
  descriptionBn: string;
  styleSummary: string;
  iconKey: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
  prompt: {
    systemInstruction: string;
    storytellingRules: string;
    hookGuidelines: string;
    endingGuidelines: string;
    visualStyleGuide: string;
  };
}

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  {
    slug: 'emotional-village',
    nameEn: 'Emotional / Village Social Stories',
    nameBn: 'গ্রামীণ ও ইমোশনাল গল্প',
    descriptionBn: 'পরিবার, ত্যাগ, মা-বাবা এবং গ্রামীণ সমাজের হৃদয়স্পর্শী ছোট গল্প।',
    styleSummary: 'আবেগপ্রবণ, বাস্তবসম্মত, চরিত্রকেন্দ্রিক ও হৃদয়স্পর্শী পরিণতি',
    iconKey: 'heart',
    imageUrl: '/src/assets/images/cat_emotional_village_1798524857177.jpg',
    isActive: true,
    sortOrder: 1,
    prompt: {
      systemInstruction:
        'You are a master South Asian short-form storyteller specializing in deeply moving village social dramas and family sacrifice stories for Facebook Reels, YouTube Shorts, and TikTok. Craft grounded, sensory narratives featuring authentic rural Bangladeshi life, intergenerational bonds, unspoken sacrifices, and dignity in hardship. Keep dialogue natural, warm, and deeply human without melodramatic clichés.',
      storytellingRules:
        'Anchor the story in one concrete object or daily ritual (e.g., a worn umbrella, a brass tiffin box, an old bicycle, a hand-stitched quilt). Build quiet emotional tension through specific actions rather than generic adjectives. Maintain one consistent protagonist and rural setting across the entire script.',
      hookGuidelines:
        'Open in the first 3–5 seconds with a striking emotional contradiction, quiet sacrifice, or unspoken question that immediately tugs at the viewer’s heart and makes them stay to understand why.',
      endingGuidelines:
        'Deliver a poignant reveal or heartfelt realization that recontextualizes the opening object/action. Close with a warm, reflective CTA encouraging viewers to cherish family or share the story with someone they love.',
      visualStyleGuide:
        'Naturalistic 35mm documentary cinema, rural Bangladesh golden hour light, earthen courtyards, bamboo groves, weathered cotton sarees and panjabis, subtle warm film grain, vertical 9:16 framing, consistent character wardrobe, face, age, and courtyard geography across every scene.',
    },
  },
  {
    slug: 'horror-mystery',
    nameEn: 'Horror & Mystery',
    nameBn: 'হরর ও রহস্য',
    descriptionBn: 'লোমহর্ষক রাতের ঘটনা, অজানা রহস্য ও সাসপেন্সে ভরা শর্ট স্টোরি।',
    styleSummary: 'উত্তেজনাপূর্ণ, পরিবেশভিত্তিক সাসপেন্স এবং অপ্রত্যাশিত টুইস্ট',
    iconKey: 'moon',
    imageUrl: '/src/assets/images/cat_horror_mystery_1798524856457.jpg',
    isActive: true,
    sortOrder: 2,
    prompt: {
      systemInstruction:
        'You are a suspense and folk-horror scriptwriter crafting spine-tingling short-form mysteries for Reels, Shorts, and TikTok. Combine atmospheric tension, eerie auditory cues, quiet rural or urban folklore, and crisp psychological dread. Avoid gore; rely on anticipation, silence, misdirection, and chilling detail.',
      storytellingRules:
        'Escalate dread step by step using sensory clues: a sound out of place, a clock stopping, footsteps on wet soil, a voice calling a name at 2:17 AM. Never reveal the threat too early. Keep pacing tight with short, punchy sentences suitable for whispered or intense voiceover.',
      hookGuidelines:
        'Start immediately inside the eerie moment—a warning rule broken, an impossible phone call, or an unexplained sight—within the first 3–5 seconds to freeze the viewer’s scroll.',
      endingGuidelines:
        'End with a sharp, memorable twist or lingering eerie realization that echoes in the viewer’s mind. Add a concise CTA asking if viewers have experienced something similar or daring them to watch again.',
      visualStyleGuide:
        'Atmospheric nocturnal cinema, cool slate-blue moonlight contrasted with a single warm flickering hurricane lantern or tungsten bulb, misty pathways, dense shadows, realistic 35mm grain, vertical 9:16 composition, consistent protagonist attire and eerie location across every shot.',
    },
  },
  {
    slug: 'motivational-growth',
    nameEn: 'Motivational & Self-Growth',
    nameBn: 'মোটিভেশনাল ও লাইফ লেসন',
    descriptionBn: 'বাস্তব জীবনের অনুপ্রেরণা, আত্মবিশ্বাস ও নিজেকে বদলে ফেলার গল্প।',
    styleSummary: 'উদ্দীপক, স্পষ্ট বার্তা, বাস্তব উদাহরণ ও কার্যকর শিক্ষা',
    iconKey: 'compass',
    imageUrl: '/src/assets/images/cat_motivational_growth_1798524857897.jpg',
    isActive: true,
    sortOrder: 3,
    prompt: {
      systemInstruction:
        'You are a grounded life-lesson and personal growth scriptwriter creating high-retention inspirational Reels, Shorts, and TikTok videos. Instead of hollow slogans, tell vivid micro-stories, sharp mindset shifts, or relatable struggles that earn a powerful practical insight.',
      storytellingRules:
        'Contrast a common limiting habit with one small decisive turning point. Use crisp, quotable rhythm suitable for spoken narration. Keep every sentence purposeful and free of generic preachiness or corporate buzzwords.',
      hookGuidelines:
        'Lead with a bold, uncomfortable truth, a surprising contrast, or a quiet confession in the first 3–5 seconds that hits home for ambitious or tired viewers.',
      endingGuidelines:
        'Conclude with a concise, unforgettable life lesson viewers can act on today. Pair it with a calm, empowering CTA inviting viewers to save the reel or write their next step in the comments.',
      visualStyleGuide:
        'Warm sunrise editorial cinema, quiet rooftops, rain-speckled windows, handwritten notebooks, soft golden rim lighting, clean muted tones, authentic South Asian everyday settings, vertical 9:16 framing, consistent protagonist and lighting progression from dusk/shadow to clear dawn.',
    },
  },
  {
    slug: 'science-tech-facts',
    nameEn: 'Science, Tech & Facts',
    nameBn: 'সায়েন্স, টেক ও ফ্যাক্টস',
    descriptionBn: 'বিজ্ঞান, প্রযুক্তি এবং অজানা বিস্ময়কর তথ্য সহজ ভাষায় উপস্থাপন।',
    styleSummary: 'তথ্যবহুল, কৌতূহলোদ্দীপক, সহজ ব্যাখ্যা ও চমকপ্রদ সমাপ্তি',
    iconKey: 'atom',
    imageUrl: '/src/assets/images/cat_science_tech_facts_1798524857081.jpg',
    isActive: true,
    sortOrder: 4,
    prompt: {
      systemInstruction:
        'You are an engaging science communicator and tech storyteller producing razor-sharp educational Reels, Shorts, and TikTok scripts. Translate fascinating real-world science, space, psychology, or technology concepts into effortless conversational explanations that anyone can grasp immediately without jargon overload.',
      storytellingRules:
        'Stick to scientifically plausible, widely accepted facts—never invent fake statistics or pseudo-science. Use everyday analogies to make invisible mechanisms visual. Build a clear question-to-discovery arc.',
      hookGuidelines:
        'Open with a mind-bending question, myth-buster, or counterintuitive fact in the first 3–5 seconds that creates an irresistible curiosity gap.',
      endingGuidelines:
        'Finish with the wildest implication or takeaway fact that ties back to the hook, followed by a crisp CTA asking viewers to follow for the next daily fact or comment what topic to break down next.',
      visualStyleGuide:
        'Crisp modern science documentary aesthetic, sleek studio macro photography, optical glass refraction, clean dark slate and warm amber highlights, accurate physical diagrams or real-world lab environments, vertical 9:16 framing, cohesive color grading and visual metaphors throughout.',
    },
  },
  {
    slug: 'comedy-relatable',
    nameEn: 'Comedy & Relatable',
    nameBn: 'ফানি ও রিলেটেবল',
    descriptionBn: 'দৈনন্দিন জীবন, বন্ধুদের আড্ডা, পরিবার ও অফিসের হাসির মুহূর্ত।',
    styleSummary: 'প্রাণবন্ত, দ্রুত ছন্দ, দৈনন্দিন রসিকতা ও তীক্ষ্ণ পাঞ্চলাইন',
    iconKey: 'smile',
    imageUrl: '/src/assets/images/cat_comedy_relatable_1798524857776.jpg',
    isActive: true,
    sortOrder: 5,
    prompt: {
      systemInstruction:
        'You are a sharp observational comedy writer specializing in clean, instantly relatable everyday South Asian humor for Facebook Reels, YouTube Shorts, and TikTok. Capture funny family habits, tea-stall banter, student struggles, office meetings, and friendship dynamics with natural timing and witty exaggeration.',
      storytellingRules:
        'Set up a hyper-specific relatable situation quickly, escalate it in 2–3 snappy beats, and save the funniest twist or deadpan line for the end. Keep humor culturally authentic, warm, and universally shareable—never mean-spirited.',
      hookGuidelines:
        'Jump straight into the funny dilemma or recognizable phrase in the first 3–5 seconds so viewers immediately think "that is literally me" and keep watching.',
      endingGuidelines:
        'Land a sharp, unexpected punchline or ironic callback. Add a lighthearted CTA prompting viewers to tag that one friend or comment if this happens at their home too.',
      visualStyleGuide:
        'Bright candid lifestyle photography, sunlit Dhaka tea stalls, bustling middle-class living rooms, expressive natural faces, warm vibrant everyday colors, handheld dynamic energy, vertical 9:16 framing, consistent comedic character outfits and props across every beat.',
    },
  },
  {
    slug: 'howto-practical',
    nameEn: 'How-to & Practical Tips',
    nameBn: 'হোম টিপস ও সিকিউরিটি',
    descriptionBn: 'ঘরোয়া সমস্যা সমাধান, নিরাপত্তা টিপস ও স্মার্ট দৈনন্দিন কৌশল।',
    styleSummary: 'স্পষ্ট, ধাপে ধাপে সমাধান, বাস্তবসম্মত ও সরাসরি উপযোগী',
    iconKey: 'shield',
    imageUrl: '/src/assets/images/cat_howto_practical_1798524858141.jpg',
    isActive: true,
    sortOrder: 6,
    prompt: {
      systemInstruction:
        'You are a practical life-hacks, home safety, and everyday problem-solving creator writing crystal-clear How-To scripts for Reels, Shorts, and TikTok. Deliver safe, genuinely useful, step-by-step guidance for household organization, digital/home security, maintenance, or smart savings.',
      storytellingRules:
        'Structure clearly as Problem → Fast Mistake to Avoid → Step-by-Step Actionable Fix → Result. Keep instructions safe, realistic, and immediately doable with common items or settings. Avoid risky electrical/chemical hacks.',
      hookGuidelines:
        'Call out the exact costly mistake, annoying household problem, or overlooked safety gap in the first 3–5 seconds to promise immediate practical value.',
      endingGuidelines:
        'Summarize the one golden takeaway clearly so viewers remember it, plus a practical CTA reminding them to save the video for later and share it with family.',
      visualStyleGuide:
        'Clean sunlit home tutorial editorial photography, organized modern wooden entryway and workbench, crisp close-ups of hands demonstrating safe steps, calm natural window light, uncluttered neutral background, vertical 9:16 framing, consistent room layout and tools across every scene.',
    },
  },
];

export const DEFAULT_APP_SETTINGS = {
  platforms: ['Facebook Reels', 'YouTube Shorts', 'TikTok'],
  historyDedupeCount: 12,
  defaultLanguage: 'bn',
  defaultDuration: '60',
  defaultTone: 'emotional',
  enabledLanguages: ['bn', 'en', 'banglish'],
  enabledDurations: ['30', '60', '90'],
  enabledTones: ['serious', 'emotional', 'suspenseful', 'casual'],
};
