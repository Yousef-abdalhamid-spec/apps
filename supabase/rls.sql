-- ============================================================
-- سياسات أمان الصفوف (RLS) — كل جدول مقفول افتراضيًا
-- شغّل هذا الملف بعد schema.sql
-- ============================================================

alter table public.profiles  enable row level security;
alter table public.categories enable row level security;
alter table public.apps      enable row level security;
alter table public.favorites enable row level security;
alter table public.reviews   enable row level security;
alter table public.requests  enable row level security;
alter table public.admins    enable row level security;

-- ---------- profiles ----------
drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ---------- categories ----------
drop policy if exists "categories public read" on public.categories;
create policy "categories public read" on public.categories
  for select using (enabled = true or public.is_admin());

drop policy if exists "categories admin write" on public.categories;
create policy "categories admin write" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------- apps ----------
drop policy if exists "apps public read published" on public.apps;
create policy "apps public read published" on public.apps
  for select using (status = 'published' or public.is_admin() or owner_id = auth.uid());

drop policy if exists "apps owner insert" on public.apps;
create policy "apps owner insert" on public.apps
  for insert with check (auth.uid() = owner_id and status = 'pending');

drop policy if exists "apps owner update pending" on public.apps;
create policy "apps owner update pending" on public.apps
  for update using (auth.uid() = owner_id and status = 'pending')
  with check (auth.uid() = owner_id and status = 'pending');

drop policy if exists "apps admin all" on public.apps;
create policy "apps admin all" on public.apps
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------- favorites ----------
drop policy if exists "favorites own read" on public.favorites;
create policy "favorites own read" on public.favorites
  for select using (auth.uid() = user_id);

drop policy if exists "favorites own write" on public.favorites;
create policy "favorites own write" on public.favorites
  for insert with check (auth.uid() = user_id);

drop policy if exists "favorites own delete" on public.favorites;
create policy "favorites own delete" on public.favorites
  for delete using (auth.uid() = user_id);

-- ---------- reviews ----------
drop policy if exists "reviews public read" on public.reviews;
create policy "reviews public read" on public.reviews
  for select using (true);

drop policy if exists "reviews own write" on public.reviews;
create policy "reviews own write" on public.reviews
  for insert with check (auth.uid() = user_id);

drop policy if exists "reviews own update" on public.reviews;
create policy "reviews own update" on public.reviews
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "reviews own delete" on public.reviews;
create policy "reviews own delete" on public.reviews
  for delete using (auth.uid() = user_id or public.is_admin());

-- ---------- requests ----------
drop policy if exists "requests anyone insert" on public.requests;
create policy "requests anyone insert" on public.requests
  for insert with check (status = 'new');

drop policy if exists "requests admin read" on public.requests;
create policy "requests admin read" on public.requests
  for select using (public.is_admin());

drop policy if exists "requests admin update" on public.requests;
create policy "requests admin update" on public.requests
  for update using (public.is_admin()) with check (public.is_admin());

-- ---------- admins ----------
drop policy if exists "admins read own" on public.admins;
create policy "admins read own" on public.admins
  for select using (user_id = auth.uid() or public.is_admin());

-- ---------- منع تعديل الأعمدة الحساسة من صاحب التطبيق ----------
create or replace function public.guard_app_columns() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.status := old.status;
    new.featured := old.featured;
    new.downloads := old.downloads;
    new.rating := old.rating;
    new.owner_id := old.owner_id;
  end if;
  return new;
end $$;

drop trigger if exists apps_guard on public.apps;
create trigger apps_guard before update on public.apps
for each row execute function public.guard_app_columns();
