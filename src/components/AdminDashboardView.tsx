import { useEffect, useState } from 'react';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type {
  AppPage,
  AppSettingsDTO,
  CategoryDTO,
  DurationCode,
  LanguageCode,
  ProfileDTO,
  ToneCode,
} from '../types/story.ts';

interface AdminDashboardViewProps {
  section: Extract<AppPage, 'admin' | 'admin-categories' | 'admin-prompts'>;
  currentProfile: ProfileDTO;
  onCategoriesChanged: () => void;
  onSettingsChanged: (settings: AppSettingsDTO) => void;
}

interface AdminStats {
  totalUsers: number;
  totalStories: number;
  totalCategories: number;
  activeCategories: number;
}

export function AdminDashboardView({
  section,
  currentProfile,
  onCategoriesChanged,
  onSettingsChanged,
}: AdminDashboardViewProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalStories: 0,
    totalCategories: 0,
    activeCategories: 0,
  });
  const [users, setUsers] = useState<ProfileDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [settingsForm, setSettingsForm] = useState<AppSettingsDTO | null>(null);
  const [saving, setSaving] = useState(false);

  // Category Form State
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [catForm, setCatForm] = useState({
    slug: '',
    nameEn: '',
    nameBn: '',
    descriptionBn: '',
    styleSummary: '',
    iconKey: 'film',
    imageUrl: '',
    sortOrder: 10,
    isActive: true,
    systemInstruction:
      'You are a skilled short-form video storyteller creating engaging scripts for Reels, Shorts, and TikTok.',
    storytellingRules: '',
    hookGuidelines: '',
    endingGuidelines: '',
    visualStyleGuide: '',
  });
  const [deleteTargetCat, setDeleteTargetCat] = useState<CategoryDTO | null>(null);

  // Prompt Editor State
  const [selectedPromptCatId, setSelectedPromptCatId] = useState<number | null>(null);
  const [promptForm, setPromptForm] = useState({
    systemInstruction: '',
    storytellingRules: '',
    hookGuidelines: '',
    endingGuidelines: '',
    visualStyleGuide: '',
  });

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/overview');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'অ্যাডমিন ডেটা লোড করা যায়নি।');
      setStats(data.stats);
      setUsers(data.users);
      setCategories(data.categories);
      setSettingsForm(data.settings);
      if (data.categories.length > 0 && !selectedPromptCatId) {
        const first = data.categories[0] as CategoryDTO;
        setSelectedPromptCatId(first.id);
        setPromptForm({
          systemInstruction: first.promptTemplate?.systemInstruction ?? '',
          storytellingRules: first.promptTemplate?.storytellingRules ?? '',
          hookGuidelines: first.promptTemplate?.hookGuidelines ?? '',
          endingGuidelines: first.promptTemplate?.endingGuidelines ?? '',
          visualStyleGuide: first.promptTemplate?.visualStyleGuide ?? '',
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedPromptCatId) return;
    const cat = categories.find((c) => c.id === selectedPromptCatId);
    if (!cat) return;
    setPromptForm({
      systemInstruction: cat.promptTemplate?.systemInstruction ?? '',
      storytellingRules: cat.promptTemplate?.storytellingRules ?? '',
      hookGuidelines: cat.promptTemplate?.hookGuidelines ?? '',
      endingGuidelines: cat.promptTemplate?.endingGuidelines ?? '',
      visualStyleGuide: cat.promptTemplate?.visualStyleGuide ?? '',
    });
  }, [selectedPromptCatId, categories]);

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 2600);
  };

  const handleToggleRole = async (user: ProfileDTO) => {
    setError('');
    const nextRole = user.role === 'admin' ? 'user' : 'admin';
    try {
      const res = await authFetch(`/api/admin/users/${user.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'রোল পরিবর্তন করা যায়নি।');
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, role: nextRole } : u)),
      );
      showToast(`${user.email} এর রোল আপডেট হয়েছে।`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'রোল পরিবর্তন ব্যর্থ হয়েছে।');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    setSaving(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'সেটিংস সেভ করা যায়নি।');
      setSettingsForm(data.settings);
      onSettingsChanged(data.settings);
      showToast('অ্যাপ্লিকেশন সেটিংস সংরক্ষিত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সেটিংস সেভ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCategoryActive = async (cat: CategoryDTO) => {
    setError('');
    try {
      const res = await authFetch(`/api/admin/categories/${cat.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !cat.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'স্ট্যাটাস আপডেট করা যায়নি।');
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, isActive: !c.isActive } : c)),
      );
      onCategoriesChanged();
      showToast(`${cat.nameBn} ${!cat.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'} করা হয়েছে।`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'আপডেট ব্যর্থ হয়েছে।');
    }
  };

  const handleSubmitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingCategoryId) {
        const res = await authFetch(`/api/admin/categories/${editingCategoryId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            slug: catForm.slug.trim(),
            nameEn: catForm.nameEn.trim(),
            nameBn: catForm.nameBn.trim(),
            descriptionBn: catForm.descriptionBn.trim(),
            styleSummary: catForm.styleSummary.trim(),
            iconKey: catForm.iconKey,
            imageUrl: catForm.imageUrl.trim(),
            sortOrder: Number(catForm.sortOrder) || 0,
            isActive: catForm.isActive,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'ক্যাটাগরি আপডেট করা যায়নি।');
        showToast('ক্যাটাগরি সফলভাবে আপডেট হয়েছে।');
      } else {
        const res = await authFetch('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify({
            ...catForm,
            slug: catForm.slug.trim().toLowerCase(),
            nameEn: catForm.nameEn.trim(),
            nameBn: catForm.nameBn.trim(),
            descriptionBn: catForm.descriptionBn.trim(),
            styleSummary: catForm.styleSummary.trim(),
            imageUrl: catForm.imageUrl.trim(),
            sortOrder: Number(catForm.sortOrder) || 10,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'নতুন ক্যাটাগরি তৈরি করা যায়নি।');
        showToast('নতুন ক্যাটাগরি ও প্রম্পট যুক্ত হয়েছে।');
      }
      setShowAddCategory(false);
      setEditingCategoryId(null);
      await loadOverview();
      onCategoriesChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteTargetCat) return;
    setSaving(true);
    setError('');
    try {
      const res = await authFetch(`/api/admin/categories/${deleteTargetCat.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ক্যাটাগরি মুছে ফেলা যায়নি।');
      setDeleteTargetCat(null);
      await loadOverview();
      onCategoriesChanged();
      showToast('ক্যাটাগরি মুছে ফেলা হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'মুছে ফেলা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPromptCatId) return;
    setSaving(true);
    setError('');
    try {
      const res = await authFetch(`/api/admin/prompts/${selectedPromptCatId}`, {
        method: 'PUT',
        body: JSON.stringify(promptForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'প্রম্পট সংরক্ষণ করা যায়নি।');
      setCategories((prev) =>
        prev.map((c) =>
          c.id === selectedPromptCatId ? { ...c, promptTemplate: data.promptTemplate } : c,
        ),
      );
      showToast('ক্যাটাগরির AI প্রম্পট টেমপ্লেট সংরক্ষিত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'প্রম্পট সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const openEditCategory = (cat: CategoryDTO) => {
    setEditingCategoryId(cat.id);
    setCatForm({
      slug: cat.slug,
      nameEn: cat.nameEn,
      nameBn: cat.nameBn,
      descriptionBn: cat.descriptionBn,
      styleSummary: cat.styleSummary,
      iconKey: cat.iconKey,
      imageUrl: cat.imageUrl,
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
      systemInstruction: cat.promptTemplate?.systemInstruction ?? '',
      storytellingRules: cat.promptTemplate?.storytellingRules ?? '',
      hookGuidelines: cat.promptTemplate?.hookGuidelines ?? '',
      endingGuidelines: cat.promptTemplate?.endingGuidelines ?? '',
      visualStyleGuide: cat.promptTemplate?.visualStyleGuide ?? '',
    });
    setShowAddCategory(true);
  };

  const openNewCategory = () => {
    setEditingCategoryId(null);
    setCatForm({
      slug: '',
      nameEn: '',
      nameBn: '',
      descriptionBn: '',
      styleSummary: '',
      iconKey: 'film',
      imageUrl: '',
      sortOrder: categories.length + 1,
      isActive: true,
      systemInstruction:
        'You are a master short-form video storyteller creating original, engaging stories for Facebook Reels, YouTube Shorts, and TikTok.',
      storytellingRules: '',
      hookGuidelines: 'Capture attention within the first 3–5 seconds.',
      endingGuidelines: 'Provide a memorable payoff and concise call-to-action.',
      visualStyleGuide: 'Vertical 9:16 framing with consistent character appearance and setting.',
    });
    setShowAddCategory(true);
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-8 space-y-3 animate-pulse">
        <div className="h-5 bg-[#EEF1F5] rounded w-1/3" />
        <div className="h-24 bg-[#EEF1F5] rounded w-full" />
        <div className="h-24 bg-[#EEF1F5] rounded w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-[#0F766E]/30 bg-[#0F766E]/10 px-4 py-3 text-sm font-medium text-[#0F766E]">
          {notice}
        </div>
      )}

      {/* ADMIN OVERVIEW, USERS & SETTINGS */}
      {section === 'admin' && (
        <>
          <section className="bg-white border border-[#E2E6EC] rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-[#E2E6EC]">
            <div className="px-5 py-4 space-y-0.5">
              <p className="text-xs text-[#526071]">মোট ব্যবহারকারী</p>
              <p className="font-mono text-2xl font-semibold tabular-nums">{stats.totalUsers}</p>
            </div>
            <div className="px-5 py-4 space-y-0.5">
              <p className="text-xs text-[#526071]">মোট তৈরি গল্প</p>
              <p className="font-mono text-2xl font-semibold tabular-nums">{stats.totalStories}</p>
            </div>
            <div className="px-5 py-4 space-y-0.5">
              <p className="text-xs text-[#526071]">মোট ক্যাটাগরি</p>
              <p className="font-mono text-2xl font-semibold tabular-nums">{stats.totalCategories}</p>
            </div>
            <div className="px-5 py-4 space-y-0.5">
              <p className="text-xs text-[#526071]">সক্রিয় ক্যাটাগরি</p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#0F766E]">
                {stats.activeCategories}
              </p>
            </div>
          </section>

          <section className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E6EC]">
              <h3 className="text-base font-bold text-[#111827]">নিবন্ধিত ব্যবহারকারীগণ</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#526071]">
                    <th className="py-3 px-6">ব্যবহারকারী</th>
                    <th className="py-3 px-4">রোল</th>
                    <th className="py-3 px-4 text-right">তৈরি গল্প</th>
                    <th className="py-3 px-6 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-6">
                        <p className="text-sm font-semibold text-[#111827]">
                          {u.displayName || u.email.split('@')[0]}
                        </p>
                        <p className="text-xs text-[#526071]">{u.email}</p>
                      </td>
                      <td className="py-3 px-4 text-sm text-[#374151]">
                        {u.role === 'admin' ? 'অ্যাডমিন' : 'ব্যবহারকারী'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-sm tabular-nums text-[#374151]">
                        {u.storyCount ?? 0}
                      </td>
                      <td className="py-3 px-6 text-right">
                        <button
                          type="button"
                          disabled={u.id === currentProfile.id}
                          onClick={() => handleToggleRole(u)}
                          className="text-xs font-semibold text-[#0F766E] hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer"
                        >
                          {u.role === 'admin' ? 'User করুন' : 'Admin করুন'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {settingsForm && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-5"
            >
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#111827]">জেনারেশন সেটিংস</h3>
                <p className="text-xs text-[#526071]">
                  ডিফল্ট ভাষা, সময়কাল, টোন ও পুনরাবৃত্তি এড়াতে হিস্ট্রি চেক সীমা নির্ধারণ করুন।
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#526071]">ডিফল্ট ভাষা</label>
                  <select
                    value={settingsForm.defaultLanguage}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        defaultLanguage: e.target.value as LanguageCode,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm bg-white"
                  >
                    <option value="bn">বাংলা</option>
                    <option value="en">English</option>
                    <option value="banglish">Banglish</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#526071]">ডিফল্ট সময়কাল</label>
                  <select
                    value={settingsForm.defaultDuration}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        defaultDuration: e.target.value as DurationCode,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm bg-white"
                  >
                    <option value="30">৩০ সেকেন্ড</option>
                    <option value="60">৬০ সেকেন্ড</option>
                    <option value="90">৯০ সেকেন্ড</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#526071]">ডিফল্ট টোন</label>
                  <select
                    value={settingsForm.defaultTone}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        defaultTone: e.target.value as ToneCode,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm bg-white"
                  >
                    <option value="serious">সিরিয়াস</option>
                    <option value="emotional">ইমোশনাল</option>
                    <option value="suspenseful">সাসপেন্সফুল</option>
                    <option value="casual">ক্যাজুয়াল</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#526071]">
                    হিস্ট্রি ডুপ্লিকেট চেক সংখ্যা
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={settingsForm.historyDedupeCount}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        historyDedupeCount: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>সেটিংস সংরক্ষণ করুন</span>
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {/* CATEGORY MANAGEMENT */}
      {section === 'admin-categories' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#111827]">
                ক্যাটাগরি ম্যানেজমেন্ট
              </h2>
              <p className="text-sm text-[#526071]">
                নতুন ক্যাটাগরি যুক্ত করুন, এডিট করুন বা সক্রিয়/নিষ্ক্রিয় করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={openNewCategory}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#0D625B] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন ক্যাটাগরি</span>
            </button>
          </div>

          <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#526071]">
                    <th className="py-3 px-5">ক্রম</th>
                    <th className="py-3 px-4">ক্যাটাগরি নাম</th>
                    <th className="py-3 px-4 hidden md:table-cell">Slug</th>
                    <th className="py-3 px-4">অবস্থা</th>
                    <th className="py-3 px-5 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td className="py-3.5 px-5 font-mono text-sm tabular-nums text-[#526071]">
                        {cat.sortOrder}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-sm font-semibold text-[#111827]">{cat.nameBn}</p>
                        <p className="text-xs text-[#526071]">{cat.nameEn}</p>
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell font-mono text-xs text-[#526071]">
                        {cat.slug}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleCategoryActive(cat)}
                          className={`text-xs font-semibold cursor-pointer ${
                            cat.isActive ? 'text-[#0F766E]' : 'text-[#6B7280]'
                          }`}
                        >
                          {cat.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() => openEditCategory(cat)}
                          className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                        >
                          এডিট
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetCat(cat)}
                          className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                        >
                          মুছুন
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {showAddCategory && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
              <form
                onSubmit={handleSubmitCategory}
                className="bg-white border border-[#E2E6EC] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl"
              >
                <h3 className="text-lg font-bold text-[#111827]">
                  {editingCategoryId ? 'ক্যাটাগরি এডিট করুন' : 'নতুন ক্যাটাগরি যুক্ত করুন'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#526071]">বাংলা নাম</label>
                    <input
                      required
                      value={catForm.nameBn}
                      onChange={(e) => setCatForm({ ...catForm, nameBn: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#526071]">English Name</label>
                    <input
                      required
                      value={catForm.nameEn}
                      onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#526071]">Slug (lowercase)</label>
                    <input
                      required
                      value={catForm.slug}
                      onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                      placeholder="islamic-stories"
                      className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#526071]">আইকন</label>
                    <select
                      value={catForm.iconKey}
                      onChange={(e) => setCatForm({ ...catForm, iconKey: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm bg-white"
                    >
                      <option value="film">Film</option>
                      <option value="heart">Heart</option>
                      <option value="moon">Moon</option>
                      <option value="compass">Compass</option>
                      <option value="atom">Atom</option>
                      <option value="smile">Smile</option>
                      <option value="shield">Shield</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#526071]">Sort Order</label>
                    <input
                      type="number"
                      min={0}
                      value={catForm.sortOrder}
                      onChange={(e) =>
                        setCatForm({ ...catForm, sortOrder: Number(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#526071]">সংক্ষিপ্ত বিবরণ (বাংলা)</label>
                  <input
                    value={catForm.descriptionBn}
                    onChange={(e) => setCatForm({ ...catForm, descriptionBn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#526071]">স্টোরি স্টাইল সারসংক্ষেপ</label>
                    <input
                      value={catForm.styleSummary}
                      onChange={(e) => setCatForm({ ...catForm, styleSummary: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#526071]">কভার ছবির URL (ঐচ্ছিক)</label>
                    <input
                      value={catForm.imageUrl}
                      onChange={(e) => setCatForm({ ...catForm, imageUrl: e.target.value })}
                      placeholder="/src/assets/images/..."
                      className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                    />
                  </div>
                </div>

                {!editingCategoryId && (
                  <div className="space-y-1 pt-2 border-t border-[#E2E6EC]">
                    <label className="text-xs font-medium text-[#526071]">
                      প্রাথমিক AI System Instruction
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={catForm.systemInstruction}
                      onChange={(e) =>
                        setCatForm({ ...catForm, systemInstruction: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#D4DAE3] text-sm"
                    />
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddCategory(false)}
                    className="px-4 py-2 rounded-lg border border-[#D4DAE3] text-sm font-medium text-[#374151] cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                  >
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>সংরক্ষণ করুন</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {deleteTargetCat && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
              <div className="bg-white border border-[#E2E6EC] rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-[#111827]">ক্যাটাগরি মুছে ফেলবেন?</h3>
                  <p className="text-sm text-[#526071]">
                    “{deleteTargetCat.nameBn}” ক্যাটাগরি এবং এর প্রম্পট টেমপ্লেট মুছে যাবে। পূর্বের তৈরি গল্পগুলো অক্ষত থাকবে।
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDeleteTargetCat(null)}
                    className="px-4 py-2 rounded-lg border border-[#D4DAE3] text-sm font-medium text-[#374151] cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDeleteCategory}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>মুছে ফেলুন</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* PROMPT MANAGEMENT */}
      {section === 'admin-prompts' && (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#111827]">
              AI প্রম্পট ম্যানেজমেন্ট
            </h2>
            <p className="text-sm text-[#526071]">
              প্রতিটি ক্যাটাগরির সিস্টেম প্রম্পট, হুক গাইডলাইন, এন্ডিং রুল ও ভিজ্যুয়াল স্টাইল পরিবর্তন করুন।
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedPromptCatId(cat.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedPromptCatId === cat.id
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-white border border-[#E2E6EC] text-[#374151] hover:bg-[#F9FAFB]'
                }`}
              >
                {cat.nameBn}
              </button>
            ))}
          </div>

          {selectedPromptCatId && (
            <form
              onSubmit={handleSavePrompt}
              className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-5"
            >
              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-[#111827]">
                  System Instruction (মূল গল্প বলার নির্দেশনা)
                </label>
                <textarea
                  required
                  rows={5}
                  value={promptForm.systemInstruction}
                  onChange={(e) =>
                    setPromptForm({ ...promptForm, systemInstruction: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] text-sm leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-[#111827]">
                  Storytelling Rules
                </label>
                <textarea
                  rows={3}
                  value={promptForm.storytellingRules}
                  onChange={(e) =>
                    setPromptForm({ ...promptForm, storytellingRules: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-bold text-[#111827]">
                    Hook Guidelines (প্রথম ৩–৫ সেকেন্ড)
                  </label>
                  <textarea
                    rows={3}
                    value={promptForm.hookGuidelines}
                    onChange={(e) =>
                      setPromptForm({ ...promptForm, hookGuidelines: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-sm font-bold text-[#111827]">
                    Ending & CTA Guidelines
                  </label>
                  <textarea
                    rows={3}
                    value={promptForm.endingGuidelines}
                    onChange={(e) =>
                      setPromptForm({ ...promptForm, endingGuidelines: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-[#111827]">
                  Visual Style & Character Consistency Guide
                </label>
                <textarea
                  rows={3}
                  value={promptForm.visualStyleGuide}
                  onChange={(e) =>
                    setPromptForm({ ...promptForm, visualStyleGuide: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] text-sm"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>প্রম্পট টেমপ্লেট সংরক্ষণ করুন</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
