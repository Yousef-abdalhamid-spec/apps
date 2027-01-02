import Link from 'next/link';
import type { Metadata } from 'next';
import { listDevelopers } from '@/lib/apps';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'المطورون', description: 'كل مطوري التطبيقات في المتجر.', alternates: { canonical: '/developer' } };

export default async function DevelopersPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string; sort?: string }> }) {
  const sp = await searchParams;
  const page = Number(sp.page || 1) || 1;
  const q = (sp.q || '').trim();
  const sort = sp.sort === 'name' ? 'name' : 'apps';
  const { devs, total } = await listDevelopers(page, q, sort);
  const pages = Math.max(1, Math.ceil(total / 50));
  return (
    <main className="wrap">
      <h1 style={{ fontFamily: 'Cairo, sans-serif', color: 'var(--green)' }}>المطورون</h1>
      <form className="topsearch" action="/developer" method="get" role="search" style={{ display: 'flex', gap: 8, margin: '10px 0' }}>
        <input type="search" name="q" defaultValue={q} placeholder="ابحث عن مطور..." aria-label="بحث عن مطور" style={{ flex: 1 }} />
        <button className="btn coral" type="submit">بحث</button>
      </form>
      <section className="banner">
        <div>
          <h2 style={{ margin: '0 0 4px', fontFamily: 'Cairo, sans-serif', fontSize: 18, color: 'var(--green)' }}>للمطورين</h2>
          <p className="note" style={{ margin: 0 }}>ارفع تطبيقك للمتجر، وبيراجعه المطور قبل النشر.</p>
        </div>
        <a className="btn coral" href="/upload">أضف تطبيقك</a>
      </section>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '8px 0' }}>
        <span className="note" style={{ margin: 0 }}>{total.toLocaleString('en-US')} مطور</span>
        <a className={sort === 'apps' ? 'chip on' : 'chip'} href="/developer">الأكثر تطبيقات</a>
        <a className={sort === 'name' ? 'chip on' : 'chip'} href="/developer?sort=name">أبجدي</a>
      </div>
      <div className="rows">
        {devs.map((d) => (
          <Link className="rowcard" key={d.name} href={`/developer/${encodeURIComponent(d.name)}`}>
            <span className="avatar">{d.name.trim().charAt(0)}</span>
            <div className="tx">
              <span className="nm bidi">{d.name}</span>
              <div className="sub">{d.apps_count.toLocaleString('en-US')} تطبيق</div>
            </div>
            <span className="dl">تطبيقاته</span>
          </Link>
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
