import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppGrid from '@/components/AppGrid';
import Pager from '@/components/Pager';
import { listApps, PER_PAGE } from '@/lib/apps';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const name = decodeURIComponent((await params).name);
  return {
    title: `تطبيقات ${name}`,
    description: `كل تطبيقات ${name} في متجر التطبيقات.`,
    alternates: { canonical: `/developer/${encodeURIComponent(name)}` }
  };
}

export default async function DeveloperPage({ params, searchParams }: { params: Promise<{ name: string }>; searchParams: Promise<{ page?: string }> }) {
  const name = decodeURIComponent((await params).name);
  const page = Number((await searchParams).page || 1) || 1;
  const { apps, total } = await listApps({ page, developer: name });
  if (!total) notFound();
  return (
    <main className="wrap">
      <h1>{name}</h1>
      <p className="note">{total.toLocaleString('en-US')} تطبيق</p>
      <AppGrid apps={apps} />
      <Pager page={page} total={total} per={PER_PAGE} base={`/developer/${encodeURIComponent(name)}`} />
    </main>
  );
}
