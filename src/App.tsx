import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Loader2, PenLine } from 'lucide-react';
import { auth, authFetch, logOut } from './lib/firebase.ts';
import { AuthScreen } from './components/AuthScreen.tsx';
import { SidebarLayout } from './components/SidebarLayout.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { GeneratorView } from './components/GeneratorView.tsx';
import { StoryResultView } from './components/StoryResultView.tsx';
import { StoryEditorView } from './components/StoryEditorView.tsx';
import { StoryListView } from './components/StoryListView.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import type {
  AppPage,
  AppSettingsDTO,
  CategoryDTO,
  DurationCode,
  LanguageCode,
  ProfileDTO,
  StoryDTO,
  StorySceneDTO,
  StorySummaryDTO,
  ToneCode,
} from './types/story.ts';

const DEFAULT_SETTINGS_CLIENT: AppSettingsDTO = {
  platforms: ['Facebook Reels', 'YouTube Shorts', 'TikTok'],
  historyDedupeCount: 12,
  defaultLanguage: 'bn',
  defaultDuration: '60',
  defaultTone: 'emotional',
  enabledLanguages: ['bn', 'en', 'banglish'],
  enabledDurations: ['30', '60', '90'],
  enabledTones: ['serious', 'emotional', 'suspenseful', 'casual'],
};

const PAGE_TITLES: Record<AppPage, string> = {
  dashboard: 'ড্যাশবোর্ড',
  generator: 'নতুন গল্প তৈরি',
  result: 'জেনারেটেড গল্পের ফলাফল',
  history: 'গল্পের হিস্ট্রি',
  saved: 'সেভ করা গল্প',
  editor: 'স্টোরি এডিটর',
  admin: 'অ্যাডমিন ড্যাশবোর্ড',
  'admin-categories': 'ক্যাটাগরি ম্যানেজমেন্ট',
  'admin-prompts': 'প্রম্পট ম্যানেজমেন্ট',
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [profile, setProfile] = useState<ProfileDTO | null>(null);
  const [stats, setStats] = useState({ totalStories: 0, savedStories: 0, activeCategories: 0 });
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [settings, setSettings] = useState<AppSettingsDTO>(DEFAULT_SETTINGS_CLIENT);
  const [stories, setStories] = useState<StorySummaryDTO[]>([]);
  const [loadingStories, setLoadingStories] = useState(false);
  const [currentPage, setCurrentPage] = useState<AppPage>('dashboard');
  const [selectedCategoryForGen, setSelectedCategoryForGen] = useState<number | null>(null);
  const [activeStory, setActiveStory] = useState<StoryDTO | null>(null);
  const [globalError, setGlobalError] = useState('');
  const [genBusy, setGenBusy] = useState(false);
  const [genError, setGenError] = useState('');
  const [resultBusyKey, setResultBusyKey] = useState<string | null>(null);
  const [resultError, setResultError] = useState('');
  const [editorSaving, setEditorSaving] = useState(false);
  const [editorError, setEditorError] = useState('');

  const loadWorkspaceData = useCallback(async () => {
    setGlobalError('');
    try {
      const [meRes, catRes, settingsRes, storiesRes] = await Promise.all([
        authFetch('/api/me'),
        authFetch('/api/categories'),
        authFetch('/api/settings'),
        authFetch('/api/stories?limit=100'),
      ]);

      if (!meRes.ok) {
        const errData = await meRes.json().catch(() => ({}));
        throw new Error(errData.error || 'অ্যাকাউন্ট তথ্য লোড করা যায়নি।');
      }
      const meData = await meRes.json();
      setProfile(meData.profile);
      setStats(meData.stats);

      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData.categories || []);
      }
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        if (settingsData.settings) setSettings(settingsData.settings);
      }
      if (storiesRes.ok) {
        const storiesData = await storiesRes.json();
        setStories(storiesData.stories || []);
      }
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'ডেটা লোড করতে সমস্যা হয়েছে।');
    }
  }, []);

  const refreshStoriesAndStats = useCallback(async () => {
    setLoadingStories(true);
    try {
      const [meRes, storiesRes] = await Promise.all([
        authFetch('/api/me'),
        authFetch('/api/stories?limit=100'),
      ]);
      if (meRes.ok) {
        const meData = await meRes.json();
        setStats(meData.stats);
      }
      if (storiesRes.ok) {
        const storiesData = await storiesRes.json();
        setStories(storiesData.stories || []);
      }
    } finally {
      setLoadingStories(false);
    }
  }, []);

  const refreshCategories = useCallback(async () => {
    const res = await authFetch('/api/categories');
    if (res.ok) {
      const data = await res.json();
      setCategories(data.categories || []);
    }
    const meRes = await authFetch('/api/me');
    if (meRes.ok) {
      const meData = await meRes.json();
      setStats(meData.stats);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setIsSignedIn(true);
        await loadWorkspaceData();
      } else {
        setIsSignedIn(false);
        setProfile(null);
        setActiveStory(null);
        setStories([]);
        setCurrentPage('dashboard');
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [loadWorkspaceData]);

  const handleNavigate = (page: AppPage) => {
    if (
      (page === 'admin' || page === 'admin-categories' || page === 'admin-prompts') &&
      profile?.role !== 'admin'
    ) {
      return;
    }
    setResultError('');
    setGenError('');
    setEditorError('');
    setCurrentPage(page);
    if (page === 'history' || page === 'saved' || page === 'dashboard') {
      void refreshStoriesAndStats();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartGenerate = (categoryId?: number) => {
    setSelectedCategoryForGen(categoryId ?? categories[0]?.id ?? null);
    setGenError('');
    setCurrentPage('generator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateStory = async (params: {
    categoryId: number;
    language: LanguageCode;
    duration: DurationCode;
    tone: ToneCode;
    customTopic: string;
  }) => {
    setGenBusy(true);
    setGenError('');
    try {
      const res = await authFetch('/api/stories/generate', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'গল্প তৈরি করতে সমস্যা হয়েছে।');
      setActiveStory(data.story);
      setCurrentPage('result');
      void refreshStoriesAndStats();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'গল্প তৈরি করতে সমস্যা হয়েছে।');
    } finally {
      setGenBusy(false);
    }
  };

  const handleOpenStory = async (storyId: number) => {
    setResultError('');
    try {
      const res = await authFetch(`/api/stories/${storyId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'গল্পটি লোড করা যায়নি।');
      setActiveStory(data.story);
      setCurrentPage('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'গল্পটি লোড করা যায়নি।');
    }
  };

  const handleToggleSaveActive = async () => {
    if (!activeStory) return;
    setResultBusyKey('save');
    setResultError('');
    try {
      const res = await authFetch(`/api/stories/${activeStory.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isSaved: !activeStory.isSaved }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'সেভ অবস্থা পরিবর্তন করা যায়নি।');
      setActiveStory(data.story);
      void refreshStoriesAndStats();
    } catch (err) {
      setResultError(err instanceof Error ? err.message : 'সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setResultBusyKey(null);
    }
  };

  const handleToggleSaveSummary = async (summary: StorySummaryDTO) => {
    try {
      const res = await authFetch(`/api/stories/${summary.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isSaved: !summary.isSaved }),
      });
      if (!res.ok) return;
      await refreshStoriesAndStats();
      if (activeStory && activeStory.id === summary.id) {
        setActiveStory({ ...activeStory, isSaved: !summary.isSaved });
      }
    } catch {
      // Ignore silently
    }
  };

  const handleDeleteStory = async (storyId: number) => {
    const res = await authFetch(`/api/stories/${storyId}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setGlobalError(data.error || 'গল্পটি মুছে ফেলা যায়নি।');
      return;
    }
    if (activeStory && activeStory.id === storyId) {
      setActiveStory(null);
    }
    await refreshStoriesAndStats();
  };

  const handleRegenerateFull = async () => {
    if (!activeStory || !activeStory.categoryId) return;
    setResultBusyKey('full');
    setResultError('');
    try {
      const res = await authFetch('/api/stories/generate', {
        method: 'POST',
        body: JSON.stringify({
          categoryId: activeStory.categoryId,
          language: activeStory.language,
          duration: activeStory.duration,
          tone: activeStory.tone,
          customTopic: activeStory.customTopic,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'সম্পূর্ণ গল্প পুনরায় তৈরি করা যায়নি।');
      setActiveStory(data.story);
      void refreshStoriesAndStats();
    } catch (err) {
      setResultError(err instanceof Error ? err.message : 'পুনরায় তৈরি করতে সমস্যা হয়েছে।');
    } finally {
      setResultBusyKey(null);
    }
  };

  const handleRegenerateSection = async (
    section: 'hook' | 'main_story' | 'ending' | 'scene',
    sceneNumber?: number,
  ) => {
    if (!activeStory) return;
    const key = section === 'scene' ? `scene-${sceneNumber}` : section;
    setResultBusyKey(key);
    setResultError('');
    try {
      const res = await authFetch('/api/stories/regenerate-section', {
        method: 'POST',
        body: JSON.stringify({
          storyId: activeStory.id,
          section,
          sceneNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'অংশটি পুনরায় তৈরি করা যায়নি।');
      setActiveStory(data.story);
      void refreshStoriesAndStats();
    } catch (err) {
      setResultError(err instanceof Error ? err.message : 'পুনরায় তৈরি করতে সমস্যা হয়েছে।');
    } finally {
      setResultBusyKey(null);
    }
  };

  const handleSaveEditedStory = async (patch: {
    title: string;
    hook: string;
    mainStory: string;
    ending: string;
    cta: string;
    scenes: StorySceneDTO[];
  }) => {
    if (!activeStory) return;
    setEditorSaving(true);
    setEditorError('');
    try {
      const res = await authFetch(`/api/stories/${activeStory.id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'পরিবর্তন সংরক্ষণ করা যায়নি।');
      setActiveStory(data.story);
      setCurrentPage('result');
      void refreshStoriesAndStats();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'পরিবর্তন সংরক্ষণ করা যায়নি।');
    } finally {
      setEditorSaving(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#526071]">
          <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />
          <span>লোড হচ্ছে...</span>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return <AuthScreen />;
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 max-w-md w-full space-y-4 text-center">
          {globalError ? (
            <>
              <p className="text-sm text-red-700">{globalError}</p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void loadWorkspaceData()}
                  className="px-4 py-2 rounded-lg bg-[#0F766E] text-white text-sm font-medium cursor-pointer"
                >
                  আবার চেষ্টা করুন
                </button>
                <button
                  type="button"
                  onClick={() => void logOut()}
                  className="px-4 py-2 rounded-lg border border-[#D4DAE3] text-sm font-medium text-[#374151] cursor-pointer"
                >
                  লগআউট
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center gap-2.5 text-sm text-[#526071]">
              <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />
              <span>আপনার স্টুডিও প্রস্তুত হচ্ছে...</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <SidebarLayout
      currentPage={currentPage}
      onNavigate={handleNavigate}
      profile={profile}
      onLogout={() => void logOut()}
      pageTitle={PAGE_TITLES[currentPage]}
      headerAction={
        currentPage !== 'generator' ? (
          <button
            type="button"
            onClick={() => handleStartGenerate()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0D625B] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <PenLine className="w-4 h-4" />
            <span className="hidden sm:inline">নতুন গল্প তৈরি</span>
            <span className="sm:hidden">নতুন গল্প</span>
          </button>
        ) : undefined
      }
    >
      {globalError && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-4">
          <span>{globalError}</span>
          <button
            type="button"
            onClick={() => setGlobalError('')}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      {currentPage === 'dashboard' && (
        <DashboardView
          stats={stats}
          categories={categories}
          recentStories={stories.slice(0, 6)}
          onStartGenerate={handleStartGenerate}
          onOpenStory={(id) => void handleOpenStory(id)}
          onViewHistory={() => handleNavigate('history')}
        />
      )}

      {currentPage === 'generator' && (
        <GeneratorView
          categories={categories}
          settings={settings}
          initialCategoryId={selectedCategoryForGen}
          generating={genBusy}
          error={genError}
          onGenerate={(params) => void handleGenerateStory(params)}
        />
      )}

      {currentPage === 'result' && activeStory && (
        <StoryResultView
          story={activeStory}
          busyKey={resultBusyKey}
          error={resultError}
          onToggleSave={() => void handleToggleSaveActive()}
          onEdit={() => {
            setEditorError('');
            setCurrentPage('editor');
          }}
          onRegenerateFull={() => void handleRegenerateFull()}
          onRegenerateSection={(section, sceneNum) =>
            void handleRegenerateSection(section, sceneNum)
          }
        />
      )}

      {currentPage === 'editor' && activeStory && (
        <StoryEditorView
          story={activeStory}
          saving={editorSaving}
          error={editorError}
          onCancel={() => setCurrentPage('result')}
          onSave={(patch) => void handleSaveEditedStory(patch)}
        />
      )}

      {(currentPage === 'history' || currentPage === 'saved') && (
        <StoryListView
          mode={currentPage}
          stories={currentPage === 'saved' ? stories.filter((s) => s.isSaved) : stories}
          categories={categories}
          loading={loadingStories}
          onOpenStory={(id) => void handleOpenStory(id)}
          onToggleSave={(story) => void handleToggleSaveSummary(story)}
          onDeleteStory={handleDeleteStory}
          onStartGenerate={() => handleStartGenerate()}
        />
      )}

      {(currentPage === 'admin' ||
        currentPage === 'admin-categories' ||
        currentPage === 'admin-prompts') &&
        profile.role === 'admin' && (
          <AdminDashboardView
            section={currentPage}
            currentProfile={profile}
            onCategoriesChanged={() => void refreshCategories()}
            onSettingsChanged={(next) => setSettings(next)}
          />
        )}
    </SidebarLayout>
  );
}
