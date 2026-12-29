import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import {
  DURATION_LABELS,
  LANGUAGE_LABELS,
  TONE_LABELS,
  type StoryDTO,
} from '../types/story.ts';

function slugifyFileName(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return cleaned || 'reels-story-script';
}

export function formatStoryAsText(story: StoryDTO): string {
  const langLabel = LANGUAGE_LABELS[story.language]?.label ?? story.language;
  const durLabel = DURATION_LABELS[story.duration]?.label ?? `${story.duration}s`;
  const toneLabel = TONE_LABELS[story.tone]?.label ?? story.tone;

  const lines: string[] = [
    `AI Reels Story Generator`,
    `============================================================`,
    `Title: ${story.title}`,
    `Category: ${story.categoryNameBn} (${story.categoryNameEn})`,
    `Language: ${langLabel}`,
    `Duration: ${durLabel}`,
    `Tone: ${toneLabel}`,
    `Word Count: ${story.wordCount}`,
    story.customTopic ? `Topic: ${story.customTopic}` : '',
    `============================================================`,
    ``,
    `1. VIRAL HOOK`,
    `------------------------------------------------------------`,
    story.hook,
    ``,
    `2. MAIN STORY`,
    `------------------------------------------------------------`,
    story.mainStory,
    ``,
    `3. TWIST / ENDING / CTA`,
    `------------------------------------------------------------`,
    story.ending,
    story.cta ? `\nCTA: ${story.cta}` : '',
    ``,
    `4. SHOT-BY-SHOT VISUAL PROMPTS (${story.scenes.length} Scenes)`,
    `============================================================`,
  ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '' && idx > 1));

  for (const scene of story.scenes) {
    lines.push(
      ``,
      `Scene ${scene.sceneNumber}: ${scene.sceneTitle}`,
      `------------------------------------------------------------`,
      `Description: ${scene.sceneDescription}`,
      `Narration: ${scene.narration}`,
      `Camera Angle: ${scene.cameraAngle}`,
      `Visual Style: ${scene.visualStyle}`,
      `Mood & Lighting: ${scene.moodLighting}`,
      `AI Image Prompt: ${scene.imagePrompt}`,
      `AI Video Prompt: ${scene.videoPrompt}`,
    );
  }

  return lines.join('\n').trim() + '\n';
}

export function downloadStoryAsTxt(story: StoryDTO): void {
  const content = formatStoryAsText(story);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slugifyFileName(story.title)}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function downloadStoryAsDocx(story: StoryDTO): Promise<void> {
  const langLabel = LANGUAGE_LABELS[story.language]?.label ?? story.language;
  const durLabel = DURATION_LABELS[story.duration]?.label ?? `${story.duration}s`;
  const toneLabel = TONE_LABELS[story.tone]?.label ?? story.tone;

  const children: Paragraph[] = [
    new Paragraph({
      text: story.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 160 },
    }),
    new Paragraph({
      spacing: { after: 240 },
      children: [
        new TextRun({ text: `Category: ${story.categoryNameBn} (${story.categoryNameEn})`, bold: true }),
        new TextRun({ text: `  |  Language: ${langLabel}  |  Duration: ${durLabel}  |  Tone: ${toneLabel}  |  Words: ${story.wordCount}` }),
      ],
    }),
    new Paragraph({
      text: '1. Viral Hook',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 200, after: 100 },
    }),
    new Paragraph({
      text: story.hook,
      spacing: { after: 200 },
    }),
    new Paragraph({
      text: '2. Main Story',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 200, after: 100 },
    }),
    ...story.mainStory.split(/\n+/).map(
      (para) =>
        new Paragraph({
          text: para,
          spacing: { after: 120 },
        }),
    ),
    new Paragraph({
      text: '3. Twist / Ending / CTA',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 200, after: 100 },
    }),
    new Paragraph({
      text: story.ending,
      spacing: { after: 120 },
    }),
  ];

  if (story.cta) {
    children.push(
      new Paragraph({
        spacing: { after: 240 },
        children: [
          new TextRun({ text: 'CTA: ', bold: true }),
          new TextRun({ text: story.cta }),
        ],
      }),
    );
  }

  children.push(
    new Paragraph({
      text: `4. Shot-by-Shot Visual Prompts (${story.scenes.length} Scenes)`,
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 280, after: 140 },
    }),
  );

  for (const scene of story.scenes) {
    children.push(
      new Paragraph({
        text: `Scene ${scene.sceneNumber}: ${scene.sceneTitle}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 80 },
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: 'Scene Description: ', bold: true }),
          new TextRun({ text: scene.sceneDescription }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: 'Narration: ', bold: true }),
          new TextRun({ text: scene.narration }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: 'Camera Angle: ', bold: true }),
          new TextRun({ text: `${scene.cameraAngle}  |  ` }),
          new TextRun({ text: 'Visual Style: ', bold: true }),
          new TextRun({ text: `${scene.visualStyle}  |  ` }),
          new TextRun({ text: 'Mood & Lighting: ', bold: true }),
          new TextRun({ text: scene.moodLighting }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: 'AI Image Prompt: ', bold: true }),
          new TextRun({ text: scene.imagePrompt }),
        ],
      }),
      new Paragraph({
        spacing: { after: 160 },
        children: [
          new TextRun({ text: 'AI Video Prompt: ', bold: true }),
          new TextRun({ text: scene.videoPrompt }),
        ],
      }),
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slugifyFileName(story.title)}.docx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
