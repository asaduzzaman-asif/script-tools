import { useEffect, useState } from 'react';
import { Loader2, PenLine } from 'lucide-react';
import {
  DURATION_LABELS,
  LANGUAGE_LABELS,
  TONE_LABELS,
  type AppSettingsDTO,
  type CategoryDTO,
  type DurationCode,
  type LanguageCode,
  type ToneCode,
} from '../types/story.ts';
import { CategoryVisual } from './CategoryVisual.tsx';

interface GeneratorViewProps {
  categories: CategoryDTO[];
  settings: AppSettingsDTO;
  initialCategoryId?: number | null;
  generating: boolean;
  error: string;
  onGenerate: (params: {
    categoryId: number;
    language: LanguageCode;
    duration: DurationCode;
    tone: ToneCode;
    customTopic: string;
  }) => void;
}

const LANGUAGES: LanguageCode[] = ['bn', 'en', 'banglish'];
const DURATIONS: DurationCode[] = ['30', '60', '90'];
const TONES: ToneCode[] = ['serious', 'emotional', 'suspenseful', 'casual'];

export function GeneratorView({
  categories,
  settings,
  initialCategoryId,
  generating,
  error,
  onGenerate,
}: GeneratorViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(
    initialCategoryId ?? categories[0]?.id ?? 0,
  );
  const [language, setLanguage] = useState<LanguageCode>(settings.defaultLanguage || 'bn');
  const [duration, setDuration] = useState<DurationCode>(settings.defaultDuration || '60');
  const [tone, setTone] = useState<ToneCode>(settings.defaultTone || 'emotional');
  const [customTopic, setCustomTopic] = useState('');

  useEffect(() => {
    if (initialCategoryId) {
      setSelectedCategoryId(initialCategoryId);
    } else if (!selectedCategoryId && categories[0]) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [initialCategoryId, categories, selectedCategoryId]);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId) ?? categories[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory) return;
    onGenerate({
      categoryId: selectedCategory.id,
      language,
      duration,
      tone,
      customTopic: customTopic.trim(),
    });
  };

  const activeDuration = DURATION_LABELS[duration];

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="space-y-1.5">
        <h2 className="font-display text-2xl font-bold text-[#111827]">
          এআই রিলস স্টোরি জেনারেটর
        </h2>
        <p className="text-sm text-[#526071]">
          {settings.platforms.join(' · ')} এর জন্য সম্পূর্ণ স্ক্রিপ্ট ও সিন-বাই-সিন ভিজ্যুয়াল প্রম্পট তৈরি করুন।
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 1. Category Selection */}
      <section className="space-y-3.5">
        <div className="flex items-baseline justify-between gap-4">
          <label className="text-sm font-bold text-[#111827]">১. ক্যাটাগরি নির্বাচন করুন</label>
          {selectedCategory && (
            <span className="text-xs text-[#526071] truncate">{selectedCategory.styleSummary}</span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => {
            const active = selectedCategory?.id === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                disabled={generating}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`text-left rounded-xl border overflow-hidden transition-colors cursor-pointer bg-white ${
                  active
                    ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20'
                    : 'border-[#E2E6EC] hover:border-[#B6C0CE]'
                }`}
              >
                <div className="relative h-28 overflow-hidden bg-[#EEF1F5]">
                  <CategoryVisual
                    imageUrl={cat.imageUrl}
                    alt={cat.nameBn}
                    iconKey={cat.iconKey}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <p className="absolute bottom-2 left-3 right-3 text-xs text-white/90 truncate">
                    {cat.nameEn}
                  </p>
                </div>
                <div className="p-3.5 space-y-0.5">
                  <p
                    className={`text-sm font-bold ${
                      active ? 'text-[#0F766E]' : 'text-[#111827]'
                    }`}
                  >
                    {cat.nameBn}
                  </p>
                  <p className="text-xs text-[#526071] line-clamp-1">{cat.descriptionBn}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Parameters Panel */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Language */}
          <div className="space-y-2.5">
            <label className="block text-sm font-bold text-[#111827]">২. ভাষা (Language)</label>
            <div className="grid grid-cols-3 gap-2 p-1 bg-[#F1F3F6] rounded-lg">
              {LANGUAGES.filter((l) => settings.enabledLanguages.includes(l)).map((code) => {
                const active = language === code;
                return (
                  <button
                    key={code}
                    type="button"
                    disabled={generating}
                    onClick={() => setLanguage(code)}
                    className={`py-2 px-2 rounded-md text-center transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#0F766E] font-semibold shadow-xs'
                        : 'text-[#526071] hover:text-[#111827]'
                    }`}
                  >
                    <span className="block text-sm leading-tight">{LANGUAGE_LABELS[code].label}</span>
                    <span className="block text-[11px] opacity-75">{LANGUAGE_LABELS[code].sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duration */}
          <div className="space-y-2.5">
            <label className="block text-sm font-bold text-[#111827]">
              ৩. ভিডিও সময়কাল (Video Duration)
            </label>
            <div className="grid grid-cols-3 gap-2 p-1 bg-[#F1F3F6] rounded-lg">
              {DURATIONS.filter((d) => settings.enabledDurations.includes(d)).map((code) => {
                const active = duration === code;
                return (
                  <button
                    key={code}
                    type="button"
                    disabled={generating}
                    onClick={() => setDuration(code)}
                    className={`py-2 px-2 rounded-md text-center transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#0F766E] font-semibold shadow-xs'
                        : 'text-[#526071] hover:text-[#111827]'
                    }`}
                  >
                    <span className="block text-sm leading-tight tabular-nums">
                      {DURATION_LABELS[code].label}
                    </span>
                    <span className="block text-[11px] opacity-75 tabular-nums">
                      {DURATION_LABELS[code].words}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tone */}
        <div className="space-y-2.5">
          <label className="block text-sm font-bold text-[#111827]">৪. গল্পের টোন / স্টাইল</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 bg-[#F1F3F6] rounded-lg">
            {TONES.filter((t) => settings.enabledTones.includes(t)).map((code) => {
              const active = tone === code;
              return (
                <button
                  key={code}
                  type="button"
                  disabled={generating}
                  onClick={() => setTone(code)}
                  className={`py-2 px-3 rounded-md text-sm transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#0F766E] font-semibold shadow-xs'
                      : 'text-[#526071] hover:text-[#111827]'
                  }`}
                >
                  {TONE_LABELS[code].label}{' '}
                  <span className="text-xs opacity-70">({TONE_LABELS[code].en})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Custom Topic */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="custom-topic" className="text-sm font-bold text-[#111827]">
              ৫. কাস্টম টপিক / আইডিয়া (ঐচ্ছিক)
            </label>
            <span className="text-xs text-[#526071]">খালি রাখলে AI নিজেই মৌলিক গল্প তৈরি করবে</span>
          </div>
          <textarea
            id="custom-topic"
            rows={3}
            maxLength={400}
            disabled={generating}
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder="যেমন: গ্রামের একজন বৃদ্ধ পোস্টমাস্টারের শেষ চিঠি যেটা ২০ বছর পর পৌঁছাল..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] bg-white text-sm text-[#111827] placeholder:text-[#8A96A6] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 resize-y"
          />
          <p className="text-xs text-[#526071] tabular-nums">
            প্রত্যাশিত দৈর্ঘ্য: {activeDuration.words} · আনুমানিক দৃশ্য সংখ্যা: {activeDuration.scenes}টি
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E2E6EC]">
          <p className="text-xs text-[#526071]">
            পূর্ববর্তী হিস্ট্রি ব্যবহার করে পুনরাবৃত্ত গল্প এড়ানোর চেষ্টা করা হয়।
          </p>
          <button
            type="submit"
            disabled={generating || !selectedCategory}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-65 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>AI গল্প ও সিন তৈরি হচ্ছে...</span>
              </>
            ) : (
              <>
                <PenLine className="w-4 h-4" />
                <span>গল্প জেনারেট করুন</span>
              </>
            )}
          </button>
        </div>
      </section>

      {generating && (
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-3 text-sm font-semibold text-[#111827]">
            <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />
            <span>
              Viral Hook, সম্পূর্ণ গল্প, Twist/Ending এবং {activeDuration.scenes}টি দৃশ্যের AI Image ও Video Prompt প্রস্তুত হচ্ছে...
            </span>
          </div>
          <div className="space-y-2.5 animate-pulse">
            <div className="h-4 bg-[#EEF1F5] rounded w-3/5" />
            <div className="h-3.5 bg-[#EEF1F5] rounded w-full" />
            <div className="h-3.5 bg-[#EEF1F5] rounded w-11/12" />
            <div className="h-3.5 bg-[#EEF1F5] rounded w-4/5" />
          </div>
        </div>
      )}
    </form>
  );
}
