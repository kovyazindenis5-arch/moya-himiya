-- МОЯ ХИМИЯ | ЕГЭ, ОГЭ 2027 — Supabase PostgreSQL Schema
-- Выполните этот скрипт в Supabase Dashboard -> SQL Editor

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  contact_handle text default '',
  provider text default 'email',
  role text not null default 'student' check (role in ('student', 'admin')),
  course_track text not null default 'EGE_11' check (course_track in ('EGE_11', 'EGE_10', 'OGE_9', 'ALL')),
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_track text not null check (course_track in ('EGE_11', 'EGE_10', 'OGE_9')),
  module text not null default 'Основной модуль',
  title text not null,
  description text default '',
  duration text default '45 мин',
  video_url text default '',
  video_type text default 'placeholder',
  thumbnail_url text default '/images/class-laptop.jpg',
  homework_title text default '',
  published_at date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  course_track text not null check (course_track in ('EGE_11', 'EGE_10', 'OGE_9')),
  exam_number text not null,
  topic text not null,
  type text not null default 'multi' check (type in ('single', 'multi')),
  question text not null,
  options jsonb not null default '[]'::jsonb,
  correct_indices jsonb not null default '[0]'::jsonb,
  explanation text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.leaderboard (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  handle text default '',
  course_track text not null check (course_track in ('EGE_11', 'EGE_10', 'OGE_9')),
  mock_name text not null default 'Пробник',
  score integer not null default 0,
  max_score integer not null default 100,
  grade integer,
  delta text default '+0',
  lessons_done integer not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  role text default 'Ученик курса 2027',
  course_track text not null default 'EGE_11',
  rating integer not null default 5 check (rating between 1 and 5),
  text text not null,
  screenshot_url text,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.lessons enable row level security;
alter table public.tasks enable row level security;
alter table public.leaderboard enable row level security;
alter table public.reviews enable row level security;

-- Read policies
create policy "Public read reviews" on public.reviews for select using (true);
create policy "Authenticated read lessons" on public.lessons for select to authenticated using (true);
create policy "Authenticated read tasks" on public.tasks for select to authenticated using (true);
create policy "Authenticated read leaderboard" on public.leaderboard for select to authenticated using (true);
create policy "Users read own profile" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id);
create policy "Authenticated post reviews" on public.reviews for insert to authenticated with check (true);

-- Admin write policies (users with role = 'admin' in profiles)
create policy "Admin manage lessons" on public.lessons for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
create policy "Admin manage tasks" on public.tasks for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
create policy "Admin manage leaderboard" on public.leaderboard for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
create policy "Admin delete reviews" on public.reviews for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Storage buckets for videos & thumbnails
insert into storage.buckets (id, name, public)
values ('lesson-videos', 'lesson-videos', true), ('lesson-thumbnails', 'lesson-thumbnails', true)
on conflict (id) do nothing;
