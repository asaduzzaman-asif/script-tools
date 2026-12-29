import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Film, Loader2 } from 'lucide-react';
import { registerWithEmail, signInWithEmail, signInWithGoogle } from '../lib/firebase.ts';
import type { CategoryDTO } from '../types/story.ts';
import { CategoryVisual } from './CategoryVisual.tsx';

interface AuthScreenProps {
  initialMode?: 'login' | 'register';
}

const PREVIEW_FALLBACK = [
  {
    id: 1,
    slug: 'emotional-village',
    nameBn: 'গ্রামীণ ও ইমোশনাল গল্প',
    nameEn: 'Emotional / Village Stories',
    imageUrl: '/src/assets/images/cat_emotional_village_1798524857177.jpg',
    iconKey: 'heart',
  },
  {
    id: 2,
    slug: 'horror-mystery',
    nameBn: 'হরর ও রহস্য',
    nameEn: 'Horror & Mystery',
    imageUrl: '/src/assets/images/cat_horror_mystery_1798524856457.jpg',
    iconKey: 'moon',
  },
  {
    id: 3,
    slug: 'motivational-growth',
    nameBn: 'মোটিভেশনাল ও লাইফ লেসন',
    nameEn: 'Motivational & Self-Growth',
    imageUrl: '/src/assets/images/cat_motivational_growth_1798524857897.jpg',
    iconKey: 'compass',
  },
  {
    id: 4,
    slug: 'science-tech-facts',
    nameBn: 'সায়েন্স, টেক ও ফ্যাক্টস',
    nameEn: 'Science, Tech & Facts',
    imageUrl: '/src/assets/images/cat_science_tech_facts_1798524857081.jpg',
    iconKey: 'atom',
  },
];

function formatAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('popup-closed-by-user')) {
    return 'সাইন-ইন উইন্ডোটি বন্ধ করা হয়েছে। আবার চেষ্টা করুন।';
  }
  if (msg.includes('operation-not-allowed')) {
    return 'এই লগইন পদ্ধতিটি এখনো Firebase Console-এ চালু করা হয়নি। অনুগ্রহ করে Google দিয়ে সাইন ইন করুন।';
  }
  if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
    return 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।';
  }
  if (msg.includes('email-already-in-use')) {
    return 'এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট তৈরি করা আছে। লগইন করুন।';
  }
  if (msg.includes('weak-password')) {
    return 'পাসওয়ার্ডটি অন্তত ৬ অক্ষরের হতে হবে।';
  }
  return 'সাইন ইন করতে সমস্যা হয়েছে। অনুগ্রহ করে Google দিয়ে চেষ্টা করুন।';
}

export function AuthScreen({ initialMode = 'login' }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<Array<{ id: number; slug: string; nameBn: string; nameEn: string; imageUrl: string; iconKey: string }>>(PREVIEW_FALLBACK);

  useEffect(() => {
    let active = true;
    fetch('/api/public/categories')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.categories?.length) {
          setCategories(data.categories.slice(0, 4) as CategoryDTO[]);
        }
      })
      .catch(() => {
        // Keep bundled fallback images silently on unauthenticated cold preview
      });
    return () => {
      active = false;
    };
  }, []);

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email.trim(), password);
      } else {
        await registerWithEmail(name.trim(), email.trim(), password);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col">
      <header className="w-full max-w-[1320px] mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-[#E2E6EC]">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <Film className="w-5 h-5 text-[#0F766E]" />
          <span className="font-display text-lg font-bold tracking-tight text-[#111827]">
            AI Reels Story Generator
          </span>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#EAECEF] rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'login' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#526071] hover:text-[#111827]'
            }`}
          >
            লগইন
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'register' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#526071] hover:text-[#111827]'
            }`}
          >
            রেজিস্ট্রেশন
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1320px] mx-auto px-6 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Editorial Left Showcase */}
        <section className="lg:col-span-7 space-y-8">
          <div className="space-y-4">
            <p className="text-sm font-medium text-[#0F766E]">
              Facebook Reels · YouTube Shorts · TikTok
            </p>
            <h1 className="font-display text-[clamp(2rem,3.6vw,3.15rem)] font-bold leading-[1.18] tracking-tight text-[#111827] text-balance">
              ভাইরাল শর্ট ভিডিওর সম্পূর্ণ গল্প ও সিন প্রম্পট তৈরি করুন মুহূর্তেই
            </h1>
            <p className="text-base leading-relaxed text-[#526071] max-w-[60ch]">
              বাংলা, English বা Banglish ভাষায় ৩০, ৬০ ও ৯০ সেকেন্ডের আকর্ষণীয় স্ক্রিপ্ট—সাথে Viral Hook, Twist/Ending এবং শট-বাই-শট AI Image ও Video Prompt একসাথে।
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {categories.map((cat) => (
              <div
                key={cat.slug}
                className="group bg-white border border-[#E2E6EC] rounded-xl overflow-hidden"
              >
                <div className="relative h-32 sm:h-36 overflow-hidden">
                  <CategoryVisual
                    imageUrl={cat.imageUrl}
                    alt={cat.nameBn}
                    iconKey={cat.iconKey}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 text-white">
                    <p className="text-sm font-semibold leading-snug">{cat.nameBn}</p>
                    <p className="text-xs text-white/80 truncate">{cat.nameEn}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-[#526071] pt-1">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
              ৬টি ডাইনামিক ক্যাটাগরি ও কাস্টম প্রম্পট
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
              TXT ও DOCX এক্সপোর্ট
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
              আলাদা সেকশন রিজেনারেট
            </span>
          </div>
        </section>

        {/* Auth Card */}
        <section className="lg:col-span-5">
          <div className="bg-white border border-[#E2E6EC] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold text-[#111827]">
                {mode === 'login' ? 'অ্যাকাউন্টে লগইন করুন' : 'নতুন অ্যাকাউন্ট তৈরি করুন'}
              </h2>
              <p className="text-sm text-[#526071]">
                আপনার তৈরি গল্প, হিস্ট্রি ও সেভ করা স্ক্রিপ্ট নিরাপদে সংরক্ষণ করতে সাইন ইন করুন।
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.24-.92 2.29-1.97 3l3.18 2.47c1.86-1.71 2.93-4.23 2.93-7.24 0-.42-.04-.82-.11-1.21h-.12z"
                  />
                  <path
                    fill="currentColor"
                    d="M12.17 21c2.66 0 4.89-.88 6.52-2.39l-3.18-2.47c-.88.59-2.01.94-3.34.94-2.57 0-4.74-1.73-5.52-4.06H3.36v2.55A9.83 9.83 0 0 0 12.17 21z"
                  />
                  <path
                    fill="currentColor"
                    d="M6.65 13.02A5.9 5.9 0 0 1 6.34 11c0-.7.12-1.38.31-2.02V6.43H3.36A9.83 9.83 0 0 0 2.34 11c0 1.59.38 3.09 1.02 4.57l3.29-2.55z"
                  />
                  <path
                    fill="currentColor"
                    d="M12.17 4.92c1.45 0 2.75.5 3.77 1.48l2.83-2.83C17.05 1.98 14.82 1 12.17 1A9.83 9.83 0 0 0 3.36 6.43l3.29 2.55c.78-2.33 2.95-4.06 5.52-4.06z"
                  />
                </svg>
              )}
              <span>Google দিয়ে {mode === 'login' ? 'লগইন করুন' : 'রেজিস্ট্রেশন করুন'}</span>
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#E2E6EC]" />
              <span className="shrink-0 mx-3 text-xs text-[#526071]">অথবা ইমেইল দিয়ে</span>
              <div className="flex-grow border-t border-[#E2E6EC]" />
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {mode === 'register' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-name" className="block text-sm font-medium text-[#111827]">
                    আপনার নাম
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="যেমন: আসিফ রহমান"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] bg-white text-sm text-[#111827] placeholder:text-[#8A96A6] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-sm font-medium text-[#111827]">
                  ইমেইল ঠিকানা
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] bg-white text-sm text-[#111827] placeholder:text-[#8A96A6] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-sm font-medium text-[#111827]">
                  পাসওয়ার্ড
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="কমপক্ষে ৬ অক্ষর"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DAE3] bg-white text-sm text-[#111827] placeholder:text-[#8A96A6] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#111827] bg-[#111827] hover:bg-[#1F2937] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{mode === 'login' ? 'ইমেইল দিয়ে লগইন' : 'অ্যাকাউন্ট তৈরি করুন'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="text-xs text-[#526071] text-center">
              {mode === 'login' ? 'নতুন ব্যবহারকারী?' : 'ইতিমধ্যে অ্যাকাউন্ট আছে?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
                className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
              >
                {mode === 'login' ? 'এখনই রেজিস্ট্রেশন করুন' : 'লগইন করুন'}
              </button>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
