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

export default async function NewPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Number((await searchParams).page || 1) || 1;
  const { apps, total } = await listApps({ page });
  return (
    <main className="wrap">
      <h1>أحدث التطبيقات</h1>
      <p className="note">{total.toLocaleString('en-US')} تطبيق — مرتبة من الأحدث.</p>
      <AppGrid apps={apps} />
      <Pager page={page} total={total} per={PER_PAGE} base="/new" />
    </main>
  );
}
