import type { Metadata } from 'next';
import AppRows from '@/components/AppRows';
import Pager from '@/components/Pager';
import { listApps, PER_PAGE, getCategories } from '@/lib/apps';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ page?: string }> }): Promise<Metadata> {
  const p = Number((await searchParams).page || 1) || 1;
  return {
    title: p > 1 ? `الجديد هذا الأسبوع — صفحة ${p}` : 'الجديد هذا الأسبوع',
    description: 'أحدث التطبيقات المضافة لمتجر التطبيقات، مرتبة من الأحدث.',
    alternates: { canonical: p > 1 ? `/new?page=${p}` : '/new' }
  };
}

export default async function NewPage({ searchParams }: { searchParams: Promise<{ page?: string; os?: string }> }) {
  const sp = await searchParams;
  const page = Number(sp.page || 1) || 1;
  const os = sp.os === 'ios' ? 'آيفون' : sp.os === 'android' ? 'أندرويد' : null;
  const [{ apps, total }, cats] = await Promise.all([listApps({ page, os }), getCategories()]);
  return (
    <main className="wrap">
      <h1 style={{ fontFamily: 'Cairo, sans-serif', color: 'var(--green)' }}>الجديد هذا الأسبوع</h1>
      <form className="topsearch" action="/search" method="get" role="search" style={{ display: 'flex', gap: 8, margin: '10px 0' }}>
        <input type="search" name="q" placeholder="ابحث عن تطبيق..." aria-label="بحث" style={{ flex: 1 }} />
        <button className="btn coral" type="submit">بحث</button>
      </form>
      <nav className="chips">
        <a className="chip on" href="/new">الكل</a>
        {cats.map((c) => <a className="chip" key={c.slug} href={`/category/${c.slug}`}>{c.name}</a>)}
      </nav>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '6px 0 2px', flexWrap: 'wrap' }}>
        <span className="badge">آخر 7 أيام</span>
        <span className="note" style={{ margin: 0 }}>{total.toLocaleString('en-US')} تطبيق</span>
        <a className="chip" href="/new?os=android">أندرويد</a>
        <a className="chip" href="/new?os=ios">آيفون</a>
      </div>
      {os === 'آيفون' && total === 0 ? (
        <p className="note">مفيش تطبيقات آيفون في المتجر لحد دلوقتي — كل المعروض أندرويد.</p>
      ) : (
        <AppRows apps={apps} />
      )}
      <Pager page={page} total={total} per={PER_PAGE} base="/new" />
    </main>
  );
}
