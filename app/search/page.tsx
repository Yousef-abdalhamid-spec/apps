import type { Metadata } from 'next';
import AppGrid from '@/components/AppGrid';
import Pager from '@/components/Pager';
import { searchApps, PER_PAGE } from '@/lib/apps';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }): Promise<Metadata> {
  const q = ((await searchParams).q || '').trim();
  return {
    title: q ? `بحث: ${q}` : 'البحث',
    description: q ? `نتائج البحث عن ${q} في متجر التطبيقات.` : 'ابحث عن تطبيق أو مطور في متجر التطبيقات.',
    alternates: { canonical: q ? `/search?q=${encodeURIComponent(q)}` : '/search' },
    robots: { index: false, follow: true }
  };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q || '').trim().slice(0, 60);
  const page = Number(sp.page || 1) || 1;
  const { apps, total } = q ? await searchApps(q, page) : { apps: [], total: 0 };
  return (
    <main className="wrap">
      <h1>البحث</h1>
      <form action="/search" method="get" role="search" style={{ display: 'flex', gap: 8, margin: '10px 0' }}>
        <input type="search" name="q" defaultValue={q} placeholder="اسم التطبيق أو المطور" aria-label="بحث" style={{ flex: 1 }} />
        <button className="btn" type="submit">بحث</button>
      </form>
      {q ? (
        <>
          <p className="note">{total.toLocaleString('en-US')} نتيجة عن «{q}»</p>
          {total === 0 ? (
            <div className="hero" style={{ textAlign: 'center' }}>
              <h2 style={{ margin: '0 0 6px' }}>مفيش نتائج لـ«{q}»</h2>
              <p className="note">جرّب كلمة أقصر، أو اسم المطور، أو ابدأ من الأقسام:</p>
              <p style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 10 }}>
                <a className="btn coral" href="/new">أحدث التطبيقات</a>
                <a className="btn ghost" href="/developer">المطورون</a>
              </p>
            </div>
          ) : <AppGrid apps={apps} />}
          <Pager page={page} total={total} per={PER_PAGE} base={`/search?q=${encodeURIComponent(q)}`} />
        </>
      ) : (
        <p className="note">اكتب اسم تطبيق أو مطور فوق.</p>
      )}
    </main>
  );
}
