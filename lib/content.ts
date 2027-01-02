import { createClient, isConfigured } from '@/lib/supabase/server';
import { createStaticClient } from '@/lib/supabase/static';

export type ContentMap = Record<string, string>;

export const CONTENT_DEFAULTS: ContentMap = {
  hero_title: 'حمّل، اكتشف واستمتع بكل جديد!',
  hero_sub: 'آلاف التطبيقات والألعاب في مكان واحد — تحميل مباشر أو من جوجل بلاي.',
  hero_cta: 'تصفح الآن',
  sec_featured: 'مميزة',
  sec_new: 'تطبيقات جديدة',
  sec_top: 'الأكثر تحميلاً',
  sec_guides: 'شروحات بالصور',
  sec_suggest: 'مش لاقي تطبيق؟',
  news_title: 'اشترك في متابعة التطبيقات',
  color_green: '#00785A',
  color_coral: '#FB6436',
  color_bg: '#FCFAEE',
};

export async function getContent(): Promise<ContentMap> {
  if (!isConfigured()) return { ...CONTENT_DEFAULTS };
  try {
    const supabase = process.env.STATIC_DEMO ? createStaticClient() : await createClient();
    const { data } = await supabase.from('site_content').select('key,value');
    const map: ContentMap = { ...CONTENT_DEFAULTS };
    for (const row of (data as { key: string; value: string | null }[]) ?? []) {
      if (row.value) map[row.key] = row.value;
    }
    return map;
  } catch {
    return { ...CONTENT_DEFAULTS };
  }
}
