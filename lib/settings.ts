import { createStaticClient } from '@/lib/supabase/static';

export type PublicSettings = Record<string, string>;

/** قراءة إعدادات الموقع العامة (RLS بيسمح بالقراءة للكل). */
export async function getPublicSettings(): Promise<PublicSettings> {
  try {
    const db = createStaticClient();
    const { data } = await db.from('settings').select('key,value');
    const out: PublicSettings = {};
    for (const r of (data as { key: string; value: string }[]) ?? []) out[r.key] = r.value;
    return out;
  } catch {
    return {};
  }
}

/** الدعم بيظهر بس لو المدفوعات مفعّلة واللينك موجود وصالح. */
export function supportLink(s: PublicSettings): string | null {
  if (s.payments_enabled !== 'true') return null;
  const url = (s.gumroad_url || '').trim();
  if (!/^https:\/\/([a-z0-9-]+\.)?gumroad\.com\//i.test(url)) return null;
  return url;
}
