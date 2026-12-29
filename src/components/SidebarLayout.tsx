import { useState, type ReactNode } from 'react';
import {
  Bookmark,
  Film,
  FolderCog,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PenLine,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { AppPage, ProfileDTO } from '../types/story.ts';

interface SidebarLayoutProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  profile: ProfileDTO;
  onLogout: () => void;
  pageTitle: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

interface NavItem {
  id: AppPage;
  label: string;
  icon: typeof LayoutDashboard;
}

const MAIN_NAV: NavItem[] = [
  { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: LayoutDashboard },
  { id: 'generator', label: 'নতুন গল্প তৈরি', icon: PenLine },
  { id: 'history', label: 'গল্পের হিস্ট্রি', icon: History },
  { id: 'saved', label: 'সেভ করা গল্প', icon: Bookmark },
];

const ADMIN_NAV: NavItem[] = [
  { id: 'admin', label: 'অ্যাডমিন ওভারভিউ', icon: ShieldCheck },
  { id: 'admin-categories', label: 'ক্যাটাগরি ম্যানেজমেন্ট', icon: FolderCog },
  { id: 'admin-prompts', label: 'প্রম্পট ম্যানেজমেন্ট', icon: SlidersHorizontal },
];

export function SidebarLayout({
  currentPage,
  onNavigate,
  profile,
  onLogout,
  pageTitle,
  headerAction,
  children,
}: SidebarLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeNavId: AppPage =
    currentPage === 'result' || currentPage === 'editor' ? 'history' : currentPage;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E6EC]">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#E2E6EC] shrink-0">
        <button
          type="button"
          onClick={() => {
            onNavigate('dashboard');
            setDrawerOpen(false);
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Film className="w-5 h-5 text-[#0F766E] shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-[#111827]">
            Reels Story Studio
          </span>
        </button>
        <button
          type="button"
          aria-label="মেনু বন্ধ করুন"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-[#526071] hover:bg-[#F3F4F6]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div className="space-y-1">
          <p className="px-3 pb-1.5 text-xs font-medium text-[#6B7280]">প্রধান মেনু</p>
          {MAIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeNavId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setDrawerOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F766E]/10 text-[#0F766E]'
                    : 'text-[#374151] hover:bg-[#F3F4F6] hover:text-[#111827]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {profile.role === 'admin' && (
          <div className="space-y-1 pt-4 border-t border-[#E2E6EC]">
            <p className="px-3 pb-1.5 text-xs font-medium text-[#6B7280]">অ্যাডমিন প্যানেল</p>
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setDrawerOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0F766E]/10 text-[#0F766E]'
                      : 'text-[#374151] hover:bg-[#F3F4F6] hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-[#E2E6EC] shrink-0">
        <div className="flex items-center gap-3 px-2 py-2">
          {profile.photoUrl ? (
            <img
              src={profile.photoUrl}
              alt={profile.displayName || profile.email}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#E2E6EC]"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center text-sm font-semibold shrink-0">
              {(profile.displayName || profile.email || 'U').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#111827] truncate">
              {profile.displayName || profile.email.split('@')[0]}
            </p>
            <p className="text-xs text-[#526071] truncate">
              {profile.role === 'admin' ? 'অ্যাডমিন' : 'ব্যবহারকারী'}
            </p>
          </div>
          <button
            type="button"
            title="লগআউট"
            aria-label="লগআউট"
            onClick={onLogout}
            className="p-2 rounded-lg text-[#526071] hover:bg-[#F3F4F6] hover:text-[#DC2626] transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[82vw] h-full">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-[#E2E6EC] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="মেনু খুলুন"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#374151] hover:bg-[#F3F4F6]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-[#111827] truncate">{pageTitle}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerAction}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
