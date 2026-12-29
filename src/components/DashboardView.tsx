import { ArrowRight, PenLine } from 'lucide-react';
import {
  DURATION_LABELS,
  LANGUAGE_LABELS,
  type CategoryDTO,
  type StorySummaryDTO,
} from '../types/story.ts';
import { CategoryVisual } from './CategoryVisual.tsx';

interface DashboardViewProps {
  stats: {
    totalStories: number;
    savedStories: number;
    activeCategories: number;
  };
  categories: CategoryDTO[];
  recentStories: StorySummaryDTO[];
  onStartGenerate: (categoryId?: number) => void;
  onOpenStory: (storyId: number) => void;
  onViewHistory: () => void;
}

function formatDateBn(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export function DashboardView({
  stats,
  categories,
  recentStories,
  onStartGenerate,
  onOpenStory,
  onViewHistory,
}: DashboardViewProps) {
  return (
    <div className="space-y-10">
      {/* Studio Lead + KPIs */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-7 space-y-2.5">
          <p className="text-sm font-medium text-[#0F766E]">
            Facebook Reels · YouTube Shorts · TikTok
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] text-balance">
            আপনার পরবর্তী ভাইরাল রিলস স্টোরি তৈরি করুন
          </h2>
          <p className="text-sm sm:text-base text-[#526071] max-w-[62ch]">
            যেকোনো একটি ক্যাটাগরি বেছে নিন অথবা কাস্টম আইডিয়া লিখুন—AI সঙ্গে সঙ্গে হুক, সম্পূর্ণ গল্প, এন্ডিং এবং শট-বাই-শট ইমেজ ও ভিডিও প্রম্পট সাজিয়ে দেবে।
          </p>
        </div>
        <div className="lg:col-span-5 flex lg:justify-end">
          <button
            type="button"
            onClick={() => onStartGenerate()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#0D625B] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <PenLine className="w-4 h-4" />
            <span>নতুন গল্প জেনারেট করুন</span>
          </button>
        </div>
      </section>

      {/* Clean Single-Row Metrics (Unboxed hairline dividers, tabular figures) */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E6EC]">
        <div className="px-6 py-5 space-y-1">
          <p className="text-xs font-medium text-[#526071]">মোট তৈরি গল্প</p>
          <p className="font-mono text-2xl font-semibold text-[#111827] tabular-nums">
            {stats.totalStories}
          </p>
        </div>
        <div className="px-6 py-5 space-y-1">
          <p className="text-xs font-medium text-[#526071]">সেভ করা স্ক্রিপ্ট</p>
          <p className="font-mono text-2xl font-semibold text-[#111827] tabular-nums">
            {stats.savedStories}
          </p>
        </div>
        <div className="px-6 py-5 space-y-1">
          <p className="text-xs font-medium text-[#526071]">সক্রিয় ক্যাটাগরি</p>
          <p className="font-mono text-2xl font-semibold text-[#111827] tabular-nums">
            {stats.activeCategories}
          </p>
        </div>
      </section>

      {/* Dynamic Category Cards */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold text-[#111827]">স্টোরি ক্যাটাগরি নির্বাচন করুন</h3>
            <p className="text-sm text-[#526071]">
              প্রতিটি ক্যাটাগরির জন্য রয়েছে আলাদা AI স্টোরিটেলিং রুলস ও ভিজ্যুয়াল স্টাইল।
            </p>
          </div>
        </div>

        {categories.length === 0 ? (
          <div className="bg-white border border-[#E2E6EC] rounded-xl p-8 text-center text-sm text-[#526071]">
            বর্তমানে কোনো সক্রিয় ক্যাটাগরি নেই। অ্যাডমিন প্যানেল থেকে ক্যাটাগরি যুক্ত করুন।
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onStartGenerate(cat.id)}
                className="group text-left bg-white border border-[#E2E6EC] hover:border-[#0F766E]/60 rounded-xl overflow-hidden transition-colors flex flex-col cursor-pointer"
              >
                <div className="relative h-40 overflow-hidden bg-[#EEF1F5]">
                  <CategoryVisual
                    imageUrl={cat.imageUrl}
                    alt={cat.nameBn}
                    iconKey={cat.iconKey}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                  <p className="absolute bottom-3 left-4 right-4 text-xs font-medium text-white/90 truncate">
                    {cat.nameEn}
                  </p>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-[#111827] group-hover:text-[#0F766E] transition-colors">
                      {cat.nameBn}
                    </h4>
                    <p className="text-sm text-[#526071] line-clamp-2">{cat.descriptionBn}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                    <span>এই ক্যাটাগরিতে গল্প তৈরি</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Recent Story History */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-bold text-[#111827]">সাম্প্রতিক তৈরি গল্পসমূহ</h3>
          {recentStories.length > 0 && (
            <button
              type="button"
              onClick={onViewHistory}
              className="text-sm font-medium text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              সব হিস্ট্রি দেখুন
            </button>
          )}
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
          {recentStories.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-3">
              <p className="text-sm text-[#526071]">
                আপনি এখনো কোনো গল্প জেনারেট করেননি। প্রথম গল্পটি তৈরি করে শুরু করুন।
              </p>
              <button
                type="button"
                onClick={() => onStartGenerate()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0D625B] text-white text-sm font-medium cursor-pointer"
              >
                <PenLine className="w-4 h-4" />
                <span>প্রথম গল্প তৈরি করুন</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#526071]">
                    <th className="py-3 px-5">শিরোনাম</th>
                    <th className="py-3 px-4 hidden md:table-cell">ক্যাটাগরি</th>
                    <th className="py-3 px-4 hidden sm:table-cell">ভাষা ও সময়</th>
                    <th className="py-3 px-4 text-right hidden lg:table-cell">তারিখ</th>
                    <th className="py-3 px-5 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {recentStories.map((story) => (
                    <tr
                      key={story.id}
                      onClick={() => onOpenStory(story.id)}
                      className="hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5">
                        <p className="text-sm font-semibold text-[#111827] truncate max-w-[300px]">
                          {story.title}
                        </p>
                        <p className="text-xs text-[#526071] md:hidden truncate max-w-[260px]">
                          {story.categoryNameBn} · {LANGUAGE_LABELS[story.language]?.label}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-sm text-[#526071] hidden md:table-cell whitespace-nowrap">
                        {story.categoryNameBn}
                      </td>
                      <td className="py-3.5 px-4 text-sm text-[#526071] hidden sm:table-cell whitespace-nowrap tabular-nums">
                        {LANGUAGE_LABELS[story.language]?.label} · {DURATION_LABELS[story.duration]?.label}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs text-[#526071] hidden lg:table-cell whitespace-nowrap tabular-nums">
                        {formatDateBn(story.createdAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenStory(story.id);
                          }}
                          className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                        >
                          খুলুন
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
