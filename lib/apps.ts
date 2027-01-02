import { createStaticClient } from '@/lib/supabase/static';

export const PER_PAGE = 24;

export type AppCard = {
  id: number; name: string; slug: string; developer: string | null;
  rating: number; icon_path: string | null; play_url: string | null; apk_path: string | null; official_url: string | null;
  size_mb?: number | null; created_at?: string | null; categories?: { name: string } | null;
};

const SELECT = 'id,name,slug,developer,rating,icon_path,play_url,apk_path,official_url,size_mb,created_at,categories(name)';

export async function listApps(opts: { page?: number; categoryId?: number | null; developer?: string | null; os?: string | null } = {}) {
  const db = createStaticClient();
  const page = Math.max(1, opts.page || 1);
  const from = (page - 1) * PER_PAGE;
  let q = db.from('apps').select(SELECT, { count: 'exact' }).eq('status', 'published');
  if (opts.categoryId) q = q.eq('category_id', opts.categoryId);
  if (opts.developer) q = q.eq('developer', opts.developer);
  if (opts.os) q = q.eq('os', opts.os);
  const { data, count, error } = await q.order('created_at', { ascending: false }).range(from, from + PER_PAGE - 1);
  if (error) return { apps: [] as AppCard[], total: 0, page };
  return { apps: (data as unknown as AppCard[]) ?? [], total: count ?? 0, page };
}

export async function searchApps(q: string, page = 1) {
  const db = createStaticClient();
  const from = (Math.max(1, page) - 1) * PER_PAGE;
  const term = q.replace(/[%,()]/g, ' ').trim();
  const { data, count, error } = await db
    .from('apps')
    .select(SELECT, { count: 'exact' })
    .eq('status', 'published')
    .or(`name.ilike.%${term}%,developer.ilike.%${term}%`)
    .order('downloads', { ascending: false })
    .range(from, from + PER_PAGE - 1);
  if (error) return { apps: [] as AppCard[], total: 0, page };
  return { apps: (data as unknown as AppCard[]) ?? [], total: count ?? 0, page };
}

export async function getCategories() {
  const db = createStaticClient();
  const { data } = await db.from('categories').select('id,name,slug').eq('enabled', true).order('sort');
  return (data as { id: number; name: string; slug: string }[]) ?? [];
}

export async function getCategory(slug: string) {
  const db = createStaticClient();
  const { data } = await db.from('categories').select('id,name,slug').eq('slug', slug).eq('enabled', true).maybeSingle();
  return (data as { id: number; name: string; slug: string } | null) ?? null;
}

export async function listDevelopers(page = 1, q = '', sort: 'apps' | 'name' = 'apps') {
  const db = createStaticClient();
  const from = (Math.max(1, page) - 1) * 50;
  let query = db.from('developers').select('name,apps_count', { count: 'exact' });
  if (q) query = query.ilike('name', `%${q.replace(/[%,()]/g, ' ')}%`);
  const { data, count } = await query
    .order(sort === 'name' ? 'name' : 'apps_count', { ascending: sort === 'name' })
    .range(from, from + 49);
  return { devs: (data as { name: string; apps_count: number }[]) ?? [], total: count ?? 0, page: Math.max(1, page) };
}

export async function developerTopCategories(name: string) {
  const db = createStaticClient();
  const { data } = await db
    .from('apps')
    .select('categories(name,slug)')
    .eq('status', 'published')
    .eq('developer', name)
    .limit(1000);
  const counts = new Map<string, { name: string; slug: string; count: number }>();
  for (const row of (data as unknown as { categories: { name: string; slug: string } | { name: string; slug: string }[] | null }[]) ?? []) {
    const c = Array.isArray(row.categories) ? row.categories[0] : row.categories;
    if (!c?.name) continue;
    const k = c.slug || c.name;
    const cur = counts.get(k) ?? { name: c.name, slug: c.slug, count: 0 };
    cur.count += 1;
    counts.set(k, cur);
  }
  return Array.from(counts.values()).sort((a, b) => b.count - a.count).slice(0, 6);
}

export async function developerStats(name: string) {
  const db = createStaticClient();
  const { data } = await db.from('developer_stats').select('apps_count,downloads_sum,rating_avg').eq('name', name).maybeSingle();
  const r = data as { apps_count: number; downloads_sum: number; rating_avg: number | null } | null;
  return { apps_count: Number(r?.apps_count || 0), downloads_sum: Number(r?.downloads_sum || 0), rating_avg: r?.rating_avg ?? null };
}
