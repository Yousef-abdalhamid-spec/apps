-- جداول إضافية لإدارة كاملة من لوحة المطور
create table if not exists public.subscribers (
  id bigserial primary key,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.subscribers enable row level security;
alter table public.settings enable row level security;

drop policy if exists "subscribers admin all" on public.subscribers;
create policy "subscribers admin all" on public.subscribers
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "subscribers public insert" on public.subscribers;
create policy "subscribers public insert" on public.subscribers
  for insert with check (true);

drop policy if exists "settings public read" on public.settings;
create policy "settings public read" on public.settings
  for select using (true);

drop policy if exists "settings admin write" on public.settings;
create policy "settings admin write" on public.settings
  for all using (public.is_admin()) with check (public.is_admin());

insert into public.settings (key, value) values
  ('site_name', 'متجر التطبيقات'),
  ('direct_download', 'true'),
  ('allow_requests', 'true')
on conflict (key) do nothing;
