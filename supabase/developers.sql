-- قائمة المطورين مجمّعة (للصفحات العامة)
create or replace view public.developers as
select
  developer as name,
  count(*)::int as apps_count,
  max(updated_at) as updated_at
from public.apps
where status = 'published' and coalesce(btrim(developer), '') <> ''
group by developer;

grant select on public.developers to anon, authenticated;
