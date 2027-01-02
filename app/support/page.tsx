import type { Metadata } from 'next';
import { getPublicSettings } from '@/lib/settings';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'الدعم', alternates: { canonical: '/support' } };

export default async function SupportPage() {
  const s = await getPublicSettings();
  const email = (s.support_email || '').trim();
  return (
    <main className="wrap">
      <h1>الدعم</h1>
      <p>لو عندك مشكلة في تطبيق، أو عايز تحذف تطبيقك، أو عندك اقتراح — كلمنا.</p>
      {email ? (
        <p><a className="btn" href={`mailto:${email}`} dir="ltr">{email}</a></p>
      ) : (
        <p className="note">قناة التواصل هتتضاف من لوحة المطور قريبًا.</p>
      )}
      <h2>أسئلة متكررة</h2>
      <p><strong>إزاي أضيف تطبيقي؟</strong> من صفحة <a href="/upload">أضف تطبيقك</a>، وبيراجعه المطور قبل النشر.</p>
      <p><strong>ليه تطبيقي اتأخر؟</strong> كل الطلبات بتتراجع يدويًا؛ التطبيقات المكررة أو اللي مش من حق صاحبها بتترفض.</p>
    </main>
  );
}
