import type { MetadataRoute } from 'next';
import { createStaticClient } from '@/lib/supabase/static';

export const revalidate = 3600;
export const dynamic = 'force-dynamic';

const BASE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://matjar-v2.matjaryousef.workers.dev').replace(/\/+$/, '');
const MAX_URLS = 45000;
const PAGE = 1000;

type Row = { slug: string; updated_at?: string | null; developer?: string | null };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = createStaticClient();
  // صفحات موجودة فعلًا في v2 دلوقتي: الرئيسية + نموذج الرفع + صفحات التطبيقات.
  // /new و/category و/developer لسه مش متبنية في v2 — تتضاف هنا أول ما تتبني.
  const out: MetadataRoute.Sitemap = [
    { url: BASE + '/', changeFrequency: 'daily', priority: 1 },
    { url: BASE + '/new', changeFrequency: 'daily', priority: 0.9 },
    { url: BASE + '/developer', changeFrequency: 'weekly', priority: 0.7 },
    { url: BASE + '/upload', changeFrequency: 'monthly', priority: 0.6 }
  ];

  const { data: cats } = await db.from('categories').select('slug').eq('enabled', true).order('sort');
  for (const c of (cats as { slug: string }[]) ?? []) out.push({ url: BASE + '/category/' + c.slug, changeFrequency: 'daily', priority: 0.8 });

  const { data: devs } = await db.from('developers').select('name').order('apps_count', { ascending: false }).limit(5000);
  for (const d of (devs as { name: string }[]) ?? []) out.push({ url: BASE + '/developer/' + encodeURIComponent(d.name), changeFrequency: 'weekly', priority: 0.4 });

  for (let from = 0; from < MAX_URLS; from += PAGE) {
    const { data, error } = await db
      .from('apps')
      .select('slug,updated_at,developer')
      .eq('status', 'published')
      .order('updated_at', { ascending: false })
      .range(from, from + PAGE - 1);
    if (error || !data || !data.length) break;
    for (const r of data as Row[]) {
      out.push({ url: BASE + '/app/' + r.slug, lastModified: r.updated_at ? new Date(r.updated_at) : undefined, changeFrequency: 'weekly', priority: 0.5 });
    }
    if (data.length < PAGE) break;
  }
  return out;
}
