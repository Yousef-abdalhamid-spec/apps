import Link from 'next/link';
import type { Metadata } from 'next';
import { listDevelopers } from '@/lib/apps';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'المطورون', description: 'كل مطوري التطبيقات في المتجر.', alternates: { canonical: '/developer' } };

export default async function DevelopersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Number((await searchParams).page || 1) || 1;
  const { devs, total } = await listDevelopers(page);
  const pages = Math.max(1, Math.ceil(total / 50));
  return (
    <main className="wrap">
      <h1>المطورون</h1>
      <p className="note">{total.toLocaleString('en-US')} مطور</p>
      <div className="grid">
        {devs.map((d) => (
          <article className="card" key={d.name}>
            <h3><Link href={`/developer/${encodeURIComponent(d.name)}`}>{d.name}</Link></h3>
            <span className="meta">{d.apps_count.toLocaleString('en-US')} تطبيق</span>
          </article>
        ))}
      </div>
      {pages > 1 && (
        <nav style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 18 }}>
          {page > 1 && <Link className="btn ghost" href={page === 2 ? '/developer' : `/developer?page=${page - 1}`}>السابق</Link>}
          <span style={{ whiteSpace: 'nowrap' }}>صفحة {page} من {pages}</span>
          {page < pages && <Link className="btn ghost" href={`/developer?page=${page + 1}`}>التالي</Link>}
        </nav>
      )}
    </main>
  );
}
