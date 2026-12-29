import { useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Pencil,
  RefreshCw,
} from 'lucide-react';
import {
  DURATION_LABELS,
  LANGUAGE_LABELS,
  TONE_LABELS,
  type StoryDTO,
} from '../types/story.ts';
import {
  downloadStoryAsDocx,
  downloadStoryAsTxt,
  formatStoryAsText,
} from '../utils/exportStory.ts';

interface StoryResultViewProps {
  story: StoryDTO;
  busyKey: string | null;
  error: string;
  onToggleSave: () => void;
  onEdit: () => void;
  onRegenerateFull: () => void;
  onRegenerateSection: (section: 'hook' | 'main_story' | 'ending' | 'scene', sceneNumber?: number) => void;
}

export function StoryResultView({
  story,
  busyKey,
  error,
  onToggleSave,
  onEdit,
  onRegenerateFull,
  onRegenerateSection,
}: StoryResultViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [exportingDocx, setExportingDocx] = useState(false);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Fallback ignored in locked frames
    }
  };

  const handleDocx = async () => {
    setExportingDocx(true);
    try {
      await downloadStoryAsDocx(story);
    } finally {
      setExportingDocx(false);
    }
  };

  const isBusy = busyKey !== null;

  return (
    <div className="space-y-8">
      {/* Header Summary & Actions */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#526071] tabular-nums">
            <span className="font-medium text-[#0F766E]">{story.categoryNameBn}</span>
            <span aria-hidden="true">·</span>
            <span>{LANGUAGE_LABELS[story.language]?.label}</span>
            <span aria-hidden="true">·</span>
            <span>{DURATION_LABELS[story.duration]?.label}</span>
            <span aria-hidden="true">·</span>
            <span>{TONE_LABELS[story.tone]?.label}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{story.wordCount} words</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{story.scenes.length} scenes</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827] leading-tight">
            {story.title}
          </h2>
          {story.customTopic && (
            <p className="text-sm text-[#526071]">টপিক: {story.customTopic}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#E2E6EC]">
          <button
            type="button"
            disabled={isBusy}
            onClick={onToggleSave}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              story.isSaved
                ? 'bg-[#0F766E] border-[#0F766E] text-white'
                : 'bg-white border-[#D4DAE3] text-[#111827] hover:bg-[#F9FAFB]'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>{story.isSaved ? 'সেভ করা হয়েছে' : 'গল্প সেভ করুন'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopy('full', formatStoryAsText(story))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-[#D4DAE3] bg-white hover:bg-[#F9FAFB] text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === 'full' ? <Check className="w-4 h-4 text-[#0F766E]" /> : <Copy className="w-4 h-4" />}
            <span>{copiedKey === 'full' ? 'কপি হয়েছে' : 'সম্পূর্ণ গল্প কপি'}</span>
          </button>

          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-[#D4DAE3] bg-white hover:bg-[#F9FAFB] text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Pencil className="w-4 h-4" />
            <span>এডিট করুন</span>
          </button>

          <button
            type="button"
            onClick={() => downloadStoryAsTxt(story)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-[#D4DAE3] bg-white hover:bg-[#F9FAFB] text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileText className="w-4 h-4" />
            <span>TXT</span>
          </button>

          <button
            type="button"
            disabled={exportingDocx}
            onClick={handleDocx}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-[#D4DAE3] bg-white hover:bg-[#F9FAFB] text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {exportingDocx ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>DOCX</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onRegenerateFull}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-[#111827] hover:bg-[#1F2937] disabled:opacity-60 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 sm:ml-auto"
          >
            {busyKey === 'full' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span>সম্পূর্ণ গল্প পুনরায় তৈরি</span>
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Section 1: Viral Hook */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#0F766E]">01 · প্রথম ৩–৫ সেকেন্ড</p>
            <h3 className="text-lg font-bold text-[#111827]">Viral Hook</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy('hook', story.hook)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6EC] hover:bg-[#F9FAFB] text-[#374151] cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedKey === 'hook' ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'hook' ? 'কপি হয়েছে' : 'কপি'}</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRegenerateSection('hook')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6EC] hover:bg-[#F9FAFB] disabled:opacity-50 text-[#374151] cursor-pointer whitespace-nowrap shrink-0"
            >
              {busyKey === 'hook' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>শুধু Hook পুনরায়</span>
            </button>
          </div>
        </div>
        <p className="text-lg font-medium leading-relaxed text-[#111827] whitespace-pre-wrap">
          {story.hook}
        </p>
      </section>

      {/* Section 2: Main Story */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#0F766E]">02 · মূল স্ক্রিপ্ট</p>
            <h3 className="text-lg font-bold text-[#111827]">Main Story</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy('main', story.mainStory)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6EC] hover:bg-[#F9FAFB] text-[#374151] cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedKey === 'main' ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'main' ? 'কপি হয়েছে' : 'কপি'}</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRegenerateSection('main_story')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6EC] hover:bg-[#F9FAFB] disabled:opacity-50 text-[#374151] cursor-pointer whitespace-nowrap shrink-0"
            >
              {busyKey === 'main_story' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>শুধু Main Story পুনরায়</span>
            </button>
          </div>
        </div>
        <p className="text-base leading-[1.8] text-[#1F2937] whitespace-pre-wrap max-w-[76ch]">
          {story.mainStory}
        </p>
      </section>

      {/* Section 3: Twist / Ending / CTA */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#0F766E]">03 · সমাপ্তি ও কল-টু-অ্যাকশন</p>
            <h3 className="text-lg font-bold text-[#111827]">Twist / Ending / CTA</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleCopy('ending', `${story.ending}${story.cta ? `\n\nCTA: ${story.cta}` : ''}`)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6EC] hover:bg-[#F9FAFB] text-[#374151] cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedKey === 'ending' ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'ending' ? 'কপি হয়েছে' : 'কপি'}</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRegenerateSection('ending')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6EC] hover:bg-[#F9FAFB] disabled:opacity-50 text-[#374151] cursor-pointer whitespace-nowrap shrink-0"
            >
              {busyKey === 'ending' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>শুধু Ending পুনরায়</span>
            </button>
          </div>
        </div>
        <p className="text-base leading-[1.75] text-[#111827] whitespace-pre-wrap max-w-[76ch]">
          {story.ending}
        </p>
        {story.cta && (
          <div className="pt-3 border-t border-[#E2E6EC]">
            <p className="text-xs font-medium text-[#526071] mb-1">Call to Action (CTA)</p>
            <p className="text-sm font-semibold text-[#0F766E]">{story.cta}</p>
          </div>
        )}
      </section>

      {/* Section 4: Scene-by-Scene Breakdown */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0F766E]">04 · প্রোডাকশন শট লিস্ট</p>
            <h3 className="text-xl font-bold text-[#111827]">
              Scene-by-Scene Breakdown ({story.scenes.length}টি দৃশ্য)
            </h3>
          </div>
        </div>

        <div className="space-y-4">
          {story.scenes.map((scene) => {
            const sceneBusy = busyKey === `scene-${scene.sceneNumber}`;
            return (
              <article
                key={`${scene.sceneNumber}-${scene.id ?? scene.sceneTitle}`}
                className="bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#526071] tabular-nums">
                      <span className="font-mono font-semibold text-[#0F766E]">
                        Scene {String(scene.sceneNumber).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{scene.cameraAngle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{scene.visualStyle}</span>
                    </div>
                    <h4 className="text-base font-bold text-[#111827]">{scene.sceneTitle}</h4>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          `scene-${scene.sceneNumber}`,
                          `Scene ${scene.sceneNumber}: ${scene.sceneTitle}\nDescription: ${scene.sceneDescription}\nNarration: ${scene.narration}\nCamera: ${scene.cameraAngle}\nStyle: ${scene.visualStyle}\nMood/Lighting: ${scene.moodLighting}\nImage Prompt: ${scene.imagePrompt}\nVideo Prompt: ${scene.videoPrompt}`,
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6EC] hover:bg-[#F9FAFB] text-[#374151] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedKey === `scene-${scene.sceneNumber}` ? (
                        <Check className="w-3.5 h-3.5 text-[#0F766E]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>দৃশ্য কপি</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onRegenerateSection('scene', scene.sceneNumber)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6EC] hover:bg-[#F9FAFB] disabled:opacity-50 text-[#374151] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {sceneBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span>দৃশ্য পুনরায়</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-[#526071]">দৃশ্যের বিবরণ</p>
                    <p className="text-[#1F2937] leading-relaxed">{scene.sceneDescription}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-[#526071]">ন্যারেশন / স্ক্রিপ্ট</p>
                    <p className="text-[#111827] leading-relaxed font-medium">{scene.narration}</p>
                  </div>
                </div>

                <p className="text-xs text-[#526071]">
                  মুড ও লাইটিং: <span className="text-[#1F2937]">{scene.moodLighting}</span>
                </p>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-[#E2E6EC]">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#111827]">AI Image Prompt</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(`img-${scene.sceneNumber}`, scene.imagePrompt)}
                        className="inline-flex items-center gap-1 text-xs text-[#0F766E] hover:underline cursor-pointer"
                      >
                        {copiedKey === `img-${scene.sceneNumber}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === `img-${scene.sceneNumber}` ? 'কপি হয়েছে' : 'কপি'}</span>
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-[#374151] font-mono bg-[#F6F7F9] rounded-lg p-3">
                      {scene.imagePrompt}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#111827]">AI Video Prompt</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(`vid-${scene.sceneNumber}`, scene.videoPrompt)}
                        className="inline-flex items-center gap-1 text-xs text-[#0F766E] hover:underline cursor-pointer"
                      >
                        {copiedKey === `vid-${scene.sceneNumber}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === `vid-${scene.sceneNumber}` ? 'কপি হয়েছে' : 'কপি'}</span>
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-[#374151] font-mono bg-[#F6F7F9] rounded-lg p-3">
                      {scene.videoPrompt}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Consolidated AI Image & Video Prompt Quick Copy Lists */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold text-[#111827]">সব AI Image Prompts একসাথে</h3>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  'all-img',
                  story.scenes.map((s) => `Scene ${s.sceneNumber}: ${s.imagePrompt}`).join('\n\n'),
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6EC] hover:bg-[#F9FAFB] text-[#374151] cursor-pointer whitespace-nowrap"
            >
              {copiedKey === 'all-img' ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'all-img' ? 'কপি হয়েছে' : 'সব কপি'}</span>
            </button>
          </div>
          <ol className="divide-y divide-[#E2E6EC] text-xs font-mono text-[#374151]">
            {story.scenes.map((s) => (
              <li key={`all-img-${s.sceneNumber}`} className="py-2.5 leading-relaxed">
                <span className="font-semibold text-[#0F766E] mr-2">#{s.sceneNumber}</span>
                {s.imagePrompt}
              </li>
            ))}
          </ol>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold text-[#111827]">সব AI Video Prompts একসাথে</h3>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  'all-vid',
                  story.scenes.map((s) => `Scene ${s.sceneNumber}: ${s.videoPrompt}`).join('\n\n'),
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6EC] hover:bg-[#F9FAFB] text-[#374151] cursor-pointer whitespace-nowrap"
            >
              {copiedKey === 'all-vid' ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'all-vid' ? 'কপি হয়েছে' : 'সব কপি'}</span>
            </button>
          </div>
          <ol className="divide-y divide-[#E2E6EC] text-xs font-mono text-[#374151]">
            {story.scenes.map((s) => (
              <li key={`all-vid-${s.sceneNumber}`} className="py-2.5 leading-relaxed">
                <span className="font-semibold text-[#0F766E] mr-2">#{s.sceneNumber}</span>
                {s.videoPrompt}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
