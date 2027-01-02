import { headers } from 'next/headers';

/**
 * الدومين الأساسي بيتحسب من الطلب نفسه (الهوست الفعلي)، ومش محفور في الكود.
 * لو الطلب جاي من دومين مخصص بعد التحويل، كل الـcanonical والـsitemap هيتبعوه تلقائيًا.
 * NEXT_PUBLIC_SITE_URL بيبقى احتياطي بس (مثلاً في البناء أو لو الهيدر مش موجود).
 */
export async function siteBase(): Promise<string> {
  try {
    const h = await headers();
    const host = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim();
    if (host && /^[a-z0-9.\-:]+$/i.test(host) && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
      const proto = (h.get('x-forwarded-proto') || 'https').split(',')[0].trim();
      return `${proto === 'http' ? 'http' : 'https'}://${host}`;
    }
    if (host) return `http://${host}`;
  } catch {
    /* خارج سياق الطلب */
  }
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
}
