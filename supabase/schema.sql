-- AI Reels Story Generator — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Note: This file mirrors the live PostgreSQL Drizzle schema in src/db/schema.ts
-- for direct deployment to Supabase PostgreSQL if migrating or self-hosting.

create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id serial primary key,
  uid text not null unique, -- auth.uid()::text or Firebase UID
  email text not null,
  display_name text not null default '',
  photo_url text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_profiles_email on public.profiles (email);

-- 2. Categories (dynamically managed by Admin)
create table if not exists public.categories (
  id serial primary key,
  slug text not null unique,
  name_en text not null,
  name_bn text not null,
  description_bn text not null default '',
  style_summary text not null default '',
  icon_key text not null default 'film',
  image_url text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_categories_active_order on public.categories (is_active, sort_order);

-- 3. Prompt Templates (per-category AI system prompts)
create table if not exists public.prompt_templates (
  id serial primary key,
  category_id integer not null unique references public.categories(id) on delete cascade,
  system_instruction text not null,
  storytelling_rules text not null default '',
  hook_guidelines text not null default '',
  ending_guidelines text not null default '',
  visual_style_guide text not null default '',
  updated_by text not null default 'system',
  updated_at timestamptz not null default now()
);

-- 4. Stories
create table if not exists public.stories (
  id serial primary key,
  user_id integer not null references public.profiles(id) on delete cascade,
  category_id integer references public.categories(id) on delete set null,
  category_name_bn text not null default '',
  category_name_en text not null default '',
  title text not null,
  language text not null check (language in ('bn', 'en', 'banglish')),
  duration text not null check (duration in ('30', '60', '90')),
  tone text not null check (tone in ('serious', 'emotional', 'suspenseful', 'casual')),
  custom_topic text not null default '',
  hook text not null,
  main_story text not null,
  ending text not null,
  cta text not null default '',
  is_saved boolean not null default false,
  word_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_stories_user_created on public.stories (user_id, created_at desc);
create index if not exists idx_stories_user_saved on public.stories (user_id, is_saved);
create index if not exists idx_stories_category on public.stories (category_id);

-- 5. Story Scenes (shot-by-shot visual & video prompts)
create table if not exists public.story_scenes (
  id serial primary key,
  story_id integer not null references public.stories(id) on delete cascade,
  scene_number integer not null,
  scene_title text not null,
  scene_description text not null,
  narration text not null,
  image_prompt text not null,
  video_prompt text not null,
  camera_angle text not null,
  visual_style text not null,
  mood_lighting text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_story_scenes_story_num on public.story_scenes (story_id, scene_number);

-- 6. App Settings
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.prompt_templates enable row level security;
alter table public.stories enable row level security;
alter table public.story_scenes enable row level security;
alter table public.app_settings enable row level security;

-- Helper: Check if current Supabase user is Admin
create or replace function public.is_admin()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.profiles
    where uid = auth.uid()::text and role = 'admin'
  );
$$;

-- RLS Policies
create policy "Users can view own profile" on public.profiles
  for select using (uid = auth.uid()::text or public.is_admin());

create policy "Users can update own profile name" on public.profiles
  for update using (uid = auth.uid()::text)
  with check (uid = auth.uid()::text and role = (select role from public.profiles where uid = auth.uid()::text));

create policy "Anyone signed in can read active categories" on public.categories
  for select using (is_active = true or public.is_admin());

create policy "Admins manage categories" on public.categories
  for all using (public.is_admin());

create policy "Admins manage prompt templates" on public.prompt_templates
  for all using (public.is_admin());

create policy "Users manage own stories" on public.stories
  for all using (
    exists (
      select 1 from public.profiles p
      where p.id = stories.user_id and p.uid = auth.uid()::text
    )
    or public.is_admin()
  );

create policy "Users manage own story scenes" on public.story_scenes
  for all using (
    exists (
      select 1 from public.stories s
      join public.profiles p on p.id = s.user_id
      where s.id = story_scenes.story_id and p.uid = auth.uid()::text
    )
    or public.is_admin()
  );

create policy "Authenticated users read settings" on public.app_settings
  for select using (auth.role() = 'authenticated' or public.is_admin());

create policy "Admins manage settings" on public.app_settings
  for all using (public.is_admin());
