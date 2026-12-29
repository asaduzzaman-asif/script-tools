import { useState } from 'react';
import { ArrowLeft, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import type { StoryDTO, StorySceneDTO } from '../types/story.ts';

interface StoryEditorViewProps {
  story: StoryDTO;
  saving: boolean;
  error: string;
  onCancel: () => void;
  onSave: (patch: {
    title: string;
    hook: string;
    mainStory: string;
    ending: string;
    cta: string;
    scenes: StorySceneDTO[];
  }) => void;
}

export function StoryEditorView({
  story,
  saving,
  error,
  onCancel,
  onSave,
}: StoryEditorViewProps) {
  const [title, setTitle] = useState(story.title);
  const [hook, setHook] = useState(story.hook);
  const [mainStory, setMainStory] = useState(story.mainStory);
  const [ending, setEnding] = useState(story.ending);
  const [cta, setCta] = useState(story.cta);
  const [scenes, setScenes] = useState<StorySceneDTO[]>(
    story.scenes.map((s, idx) => ({ ...s, sceneNumber: idx + 1 })),
  );

  const updateScene = (index: number, field: keyof StorySceneDTO, value: string) => {
    setScenes((prev) =>
      prev.map((scene, idx) => (idx === index ? { ...scene, [field]: value } : scene)),
    );
  };

  const addScene = () => {
    setScenes((prev) => [
      ...prev,
      {
        sceneNumber: prev.length + 1,
        sceneTitle: `নতুন দৃশ্য ${prev.length + 1}`,
        sceneDescription: 'দৃশ্যের সংক্ষিপ্ত বিবরণ লিখুন',
        narration: 'ন্যারেশন লিখুন',
        imagePrompt: 'Vertical 9:16 cinematic frame matching story continuity',
        videoPrompt: 'Slow smooth camera push-in, natural ambient movement',
        cameraAngle: 'Medium shot',
        visualStyle: 'Cinematic 35mm',
        moodLighting: 'Natural soft light',
      },
    ]);
  };

  const removeScene = (index: number) => {
    setScenes((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((s, idx) => ({ ...s, sceneNumber: idx + 1 })),
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      title: title.trim(),
      hook: hook.trim(),
      mainStory: mainStory.trim(),
      ending: ending.trim(),
      cta: cta.trim(),
      scenes: scenes.map((s, idx) => ({ ...s, sceneNumber: idx + 1 })),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#526071] hover:text-[#111827] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ফলাফল পেজে ফিরুন</span>
        </button>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>পরিবর্তন সংরক্ষণ করুন</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <label className="block text-sm font-bold text-[#111827]">গল্পের শিরোনাম</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] text-sm text-[#111827] focus:border-[#0F766E]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-bold text-[#111827]">Viral Hook</label>
          <textarea
            rows={3}
            required
            value={hook}
            onChange={(e) => setHook(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] text-sm text-[#111827] focus:border-[#0F766E]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-bold text-[#111827]">Main Story</label>
          <textarea
            rows={7}
            required
            value={mainStory}
            onChange={(e) => setMainStory(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] text-sm leading-relaxed text-[#111827] focus:border-[#0F766E]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-bold text-[#111827]">Twist / Ending</label>
            <textarea
              rows={3}
              required
              value={ending}
              onChange={(e) => setEnding(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] text-sm text-[#111827] focus:border-[#0F766E]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-bold text-[#111827]">Call to Action (CTA)</label>
            <textarea
              rows={3}
              value={cta}
              onChange={(e) => setCta(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] text-sm text-[#111827] focus:border-[#0F766E]"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-bold text-[#111827]">
            দৃশ্যসমূহ এডিট করুন ({scenes.length}টি)
          </h3>
          <button
            type="button"
            onClick={addScene}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4DAE3] bg-white hover:bg-[#F9FAFB] text-sm font-medium text-[#111827] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন দৃশ্য যুক্ত করুন</span>
          </button>
        </div>

        {scenes.map((scene, idx) => (
          <div
            key={`edit-scene-${idx}`}
            className="bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-sm font-semibold text-[#0F766E]">
                Scene {String(idx + 1).padStart(2, '0')}
              </span>
              {scenes.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeScene(idx)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>মুছে ফেলুন</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#526071]">Scene Title</label>
                <input
                  type="text"
                  required
                  value={scene.sceneTitle}
                  onChange={(e) => updateScene(idx, 'sceneTitle', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#526071]">Camera Angle</label>
                <input
                  type="text"
                  required
                  value={scene.cameraAngle}
                  onChange={(e) => updateScene(idx, 'cameraAngle', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#526071]">Visual Style</label>
                <input
                  type="text"
                  required
                  value={scene.visualStyle}
                  onChange={(e) => updateScene(idx, 'visualStyle', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#526071]">Mood & Lighting</label>
                <input
                  type="text"
                  required
                  value={scene.moodLighting}
                  onChange={(e) => updateScene(idx, 'moodLighting', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#526071]">Scene Description</label>
                <textarea
                  rows={2}
                  required
                  value={scene.sceneDescription}
                  onChange={(e) => updateScene(idx, 'sceneDescription', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#526071]">Narration / Script</label>
                <textarea
                  rows={2}
                  required
                  value={scene.narration}
                  onChange={(e) => updateScene(idx, 'narration', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#526071]">AI Image Prompt</label>
                <textarea
                  rows={3}
                  required
                  value={scene.imagePrompt}
                  onChange={(e) => updateScene(idx, 'imagePrompt', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#526071]">AI Video Prompt</label>
                <textarea
                  rows={3}
                  required
                  value={scene.videoPrompt}
                  onChange={(e) => updateScene(idx, 'videoPrompt', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-xs font-mono"
                />
              </div>
            </div>
          </div>
        ))}
      </section>
    </form>
  );
}
