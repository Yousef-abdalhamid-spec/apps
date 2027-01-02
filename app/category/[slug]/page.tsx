import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppGrid from '@/components/AppGrid';
import Pager from '@/components/Pager';
import { getCategory, listApps, PER_PAGE } from '@/lib/apps';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const cat = await getCategory((await params).slug);
  if (!cat) return { title: 'قسم غير موجود' };
  return {
    title: `تطبيقات ${cat.name}`,
    description: `تحميل تطبيقات ${cat.name} من متجر التطبيقات.`,
    alternates: { canonical: `/category/${cat.slug}` }
  };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }) {
  const cat = await getCategory((await params).slug);
  if (!cat) notFound();
  const page = Number((await searchParams).page || 1) || 1;
  const { apps, total } = await listApps({ page, categoryId: cat.id });
  return (
    <main className="wrap">
      <h1>قسم {cat.name}</h1>
      <p className="note">{total.toLocaleString('en-US')} تطبيق في القسم.</p>
      <AppGrid apps={apps} />
      <Pager page={page} total={total} per={PER_PAGE} base={`/category/${cat.slug}`} />
    </main>
  );
}
