import type { Metadata } from 'next';
import AppGrid from '@/components/AppGrid';
import Pager from '@/components/Pager';
import { listApps, PER_PAGE } from '@/lib/apps';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ page?: string }> }): Promise<Metadata> {
  const p = Number((await searchParams).page || 1) || 1;
  return {
    title: p > 1 ? `أحدث التطبيقات — صفحة ${p}` : 'أحدث التطبيقات',
    description: 'أحدث التطبيقات المضافة للمتجر، مرتبة من الأحدث.',
    alternates: { canonical: p > 1 ? `/new?page=${p}` : '/new' }
  };
}

export default async function NewPage({ searchParams }: { searchParams: Promise<{ page?: string; os?: string }> }) {
  const sp = await searchParams;
  const page = Number(sp.page || 1) || 1;
  const os = sp.os === 'ios' ? 'آيفون' : sp.os === 'android' ? 'أندرويد' : null;
  const { apps, total } = await listApps({ page, os });
  return (
    <main className="wrap">
      <h1>أحدث التطبيقات</h1>
      <nav style={{ display: 'flex', gap: 8, margin: '10px 0', flexWrap: 'wrap' }}>
        <a className={os ? 'btn ghost' : 'btn'} href="/new">الكل</a>
        <a className={os === 'أندرويد' ? 'btn' : 'btn ghost'} href="/new?os=android">أندرويد</a>
        <a className={os === 'آيفون' ? 'btn' : 'btn ghost'} href="/new?os=ios">آيفون</a>
      </nav>
      <p className="note">
        {total.toLocaleString('en-US')} تطبيق — مرتبة من الأحدث.
        {os === 'آيفون' && total === 0 ? ' مفيش تطبيقات آيفون في المتجر لحد دلوقتي — كل المعروض أندرويد.' : ''}
      </p>
      <AppGrid apps={apps} />
      <Pager page={page} total={total} per={PER_PAGE} base="/new" />
    </main>
  );
}
