import { useMemo, useState } from 'react';
import { Bookmark, Loader2, PenLine, Search, Trash2 } from 'lucide-react';
import {
  DURATION_LABELS,
  LANGUAGE_LABELS,
  type CategoryDTO,
  type StorySummaryDTO,
} from '../types/story.ts';

interface StoryListViewProps {
  mode: 'history' | 'saved';
  stories: StorySummaryDTO[];
  categories: CategoryDTO[];
  loading: boolean;
  onOpenStory: (storyId: number) => void;
  onToggleSave: (story: StorySummaryDTO) => void;
  onDeleteStory: (storyId: number) => Promise<void>;
  onStartGenerate: () => void;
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

export function StoryListView({
  mode,
  stories,
  categories,
  loading,
  onOpenStory,
  onToggleSave,
  onDeleteStory,
  onStartGenerate,
}: StoryListViewProps) {
  const [search, setSearch] = useState('');
  const [filterCatId, setFilterCatId] = useState<number | 'all'>('all');
  const [confirmDelete, setConfirmDelete] = useState<StorySummaryDTO | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stories.filter((s) => {
      if (filterCatId !== 'all' && s.categoryId !== filterCatId) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.categoryNameBn.toLowerCase().includes(q) ||
        s.categoryNameEn.toLowerCase().includes(q) ||
        s.hook.toLowerCase().includes(q)
      );
    });
  }, [stories, search, filterCatId]);

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeletingId(confirmDelete.id);
    try {
      await onDeleteStory(confirmDelete.id);
      setConfirmDelete(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold text-[#111827]">
            {mode === 'saved' ? 'সেভ করা গল্পসমূহ' : 'গল্পের সম্পূর্ণ হিস্ট্রি'}
          </h2>
          <p className="text-sm text-[#526071] tabular-nums">
            মোট {filtered.length}টি গল্প পাওয়া গেছে
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#8A96A6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="শিরোনাম বা হুক খুঁজুন..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-[#D4DAE3] bg-white text-sm text-[#111827] placeholder:text-[#8A96A6] focus:border-[#0F766E]"
          />
        </div>
      </div>

      {/* Interactive Category Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterCatId('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            filterCatId === 'all'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-[#E2E6EC] text-[#526071] hover:text-[#111827]'
          }`}
        >
          সব ক্যাটাগরি
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setFilterCatId(cat.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filterCatId === cat.id
                ? 'bg-[#0F766E] text-white'
                : 'bg-white border border-[#E2E6EC] text-[#526071] hover:text-[#111827]'
            }`}
          >
            {cat.nameBn}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-12 bg-[#F1F3F6] rounded-lg" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-3">
            <p className="text-sm text-[#526071]">
              {mode === 'saved'
                ? 'এখনো কোনো গল্প সেভ করা হয়নি। গল্প ওপেন করে “গল্প সেভ করুন” বাটনে ক্লিক করুন।'
                : 'কোনো গল্প পাওয়া যায়নি। নতুন গল্প জেনারেট করে শুরু করুন।'}
            </p>
            <button
              type="button"
              onClick={onStartGenerate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0D625B] text-white text-sm font-medium cursor-pointer"
            >
              <PenLine className="w-4 h-4" />
              <span>নতুন গল্প তৈরি করুন</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#526071]">
                  <th className="py-3 px-5">শিরোনাম ও হুক</th>
                  <th className="py-3 px-4 hidden md:table-cell">ক্যাটাগরি</th>
                  <th className="py-3 px-4 hidden sm:table-cell">ভাষা / সময়</th>
                  <th className="py-3 px-4 text-right hidden lg:table-cell">তারিখ</th>
                  <th className="py-3 px-5 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                {filtered.map((story) => (
                  <tr
                    key={story.id}
                    onClick={() => onOpenStory(story.id)}
                    className="hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5 max-w-[360px]">
                      <p className="text-sm font-semibold text-[#111827] truncate">
                        {story.title}
                      </p>
                      <p className="text-xs text-[#526071] truncate mt-0.5">{story.hook}</p>
                    </td>
                    <td className="py-3.5 px-4 text-sm text-[#526071] hidden md:table-cell whitespace-nowrap">
                      {story.categoryNameBn}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#526071] hidden sm:table-cell whitespace-nowrap tabular-nums">
                      {LANGUAGE_LABELS[story.language]?.label} · {DURATION_LABELS[story.duration]?.label} · {story.sceneCount} দৃশ্য
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-[#526071] hidden lg:table-cell whitespace-nowrap tabular-nums">
                      {formatDateBn(story.createdAt)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          title={story.isSaved ? 'সেভ তালিকা থেকে সরান' : 'সেভ করুন'}
                          aria-label={story.isSaved ? 'সেভ তালিকা থেকে সরান' : 'সেভ করুন'}
                          onClick={() => onToggleSave(story)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            story.isSaved
                              ? 'text-[#0F766E] bg-[#0F766E]/10'
                              : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]'
                          }`}
                        >
                          <Bookmark className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="মুছে ফেলুন"
                          aria-label="মুছে ফেলুন"
                          onClick={() => setConfirmDelete(story)}
                          className="p-1.5 rounded-lg text-[#6B7280] hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white border border-[#E2E6EC] rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-[#111827]">গল্পটি মুছে ফেলবেন?</h3>
              <p className="text-sm text-[#526071]">
                “{confirmDelete.title}” গল্পটি এবং এর সব দৃশ্যের প্রম্পট স্থায়ীভাবে মুছে যাবে।
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-lg border border-[#D4DAE3] text-sm font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
              >
                {deletingId !== null && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>হ্যাঁ, মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
