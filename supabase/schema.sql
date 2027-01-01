-- ============================================================
-- متجر التطبيقات — المخطط الكامل (Postgres / Supabase)
-- شغّل هذا الملف في: Supabase Dashboard -> SQL Editor
-- ============================================================
create extension if not exists "pgcrypto";

-- ---------- الأنواع ----------
do $$ begin
  create type app_status as enum ('pending', 'published', 'hidden');
exception when duplicate_object then null; end $$;

-- ---------- الملفات الشخصية ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- الأقسام ----------
create table if not exists public.categories (
  id serial primary key,
  name text not null unique,
  slug text not null unique,
  sort int not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- التطبيقات ----------
create table if not exists public.apps (
  id bigserial primary key,
  name text not null,
  slug text not null unique,
  package_name text unique,
  category_id int references public.categories(id) on delete set null,
  developer text,
  description text not null default '',
  version text,
  size_mb numeric(10,2),
  min_android text,
  icon_path text,               -- مسار داخل R2 (مش رابط كامل)
  screenshots text[] not null default '{}',
  play_url text check (play_url is null or play_url ~ '^https://play\.google\.com/'),
  apk_path text,                -- مسار ملف APK داخل R2
  apk_sha256 text,
  status app_status not null default 'pending',
  featured boolean not null default false,
  downloads bigint not null default 0,
  rating numeric(2,1) not null default 0 check (rating >= 0 and rating <= 5),
  owner_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint apps_has_source check (apk_path is not null or play_url is not null)
);
create index if not exists apps_status_created_idx on public.apps (status, created_at desc);
create index if not exists apps_category_idx on public.apps (category_id) where status = 'published';
create index if not exists apps_featured_idx on public.apps (featured) where status = 'published';

-- ---------- المفضلة ----------
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  app_id bigint not null references public.apps(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, app_id)
);

-- ---------- التقييمات ----------
create table if not exists public.reviews (
  id bigserial primary key,
  app_id bigint not null references public.apps(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null default '',
  created_at timestamptz not null default now(),
  unique (app_id, user_id)
);

-- ---------- طلبات الإضافة ----------
create table if not exists public.requests (
  id bigserial primary key,
  app_name text not null,
  play_url text,
  file_path text,
  note text,
  contact_email text,
  status text not null default 'new' check (status in ('new', 'accepted', 'rejected')),
  created_at timestamptz not null default now()
);

-- ---------- المدراء ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------- التحديث التلقائي لـ updated_at ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists apps_touch on public.apps;
create trigger apps_touch before update on public.apps
for each row execute function public.touch_updated_at();

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
for each row execute function public.touch_updated_at();

-- ---------- إنشاء ملف شخصي تلقائيًا عند التسجيل ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- دالة مساعدة: هل المستخدم مدير؟ ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid())
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

-- ---------- عدّاد التحميلات ----------
create or replace function public.bump_downloads(p_app bigint) returns void
language sql security definer set search_path = public as $$
  update public.apps set downloads = downloads + 1
  where id = p_app and status = 'published';
$$;
grant execute on function public.bump_downloads(bigint) to anon, authenticated;

-- ---------- بيانات أولية ----------
insert into public.categories (name, slug, sort) values
  ('ألعاب', 'games', 1),
  ('أدوات', 'tools', 2),
  ('تعليم', 'education', 3),
  ('إنتاجية', 'productivity', 4),
  ('صور وفيديو', 'media', 5)
on conflict (slug) do nothing;
