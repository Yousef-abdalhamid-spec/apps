import { createStaticClient } from '@/lib/supabase/static';

export const PER_PAGE = 24;

export type AppCard = {
  id: number; name: string; slug: string; developer: string | null;
  rating: number; icon_path: string | null; play_url: string | null; apk_path: string | null; official_url: string | null;
};

const SELECT = 'id,name,slug,developer,rating,icon_path,play_url,apk_path,official_url';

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
  return { apps: (data as AppCard[]) ?? [], total: count ?? 0, page };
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
  return { apps: (data as AppCard[]) ?? [], total: count ?? 0, page };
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

export async function listDevelopers(page = 1) {
  const db = createStaticClient();
  const from = (Math.max(1, page) - 1) * 50;
  const { data, count } = await db.from('developers').select('name,apps_count', { count: 'exact' }).order('apps_count', { ascending: false }).range(from, from + 49);
  return { devs: (data as { name: string; apps_count: number }[]) ?? [], total: count ?? 0, page: Math.max(1, page) };
}
