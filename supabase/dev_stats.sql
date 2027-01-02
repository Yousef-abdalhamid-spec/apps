create or replace view public.developer_stats as
select developer as name,
       count(*)::int as apps_count,
       coalesce(sum(downloads),0)::bigint as downloads_sum,
       round(avg(nullif(rating,0))::numeric, 1) as rating_avg
from public.apps
where status = 'published' and coalesce(btrim(developer),'') <> ''
group by developer;
grant select on public.developer_stats to anon, authenticated;
