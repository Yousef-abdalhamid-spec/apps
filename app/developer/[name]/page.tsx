import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppRows from '@/components/AppRows';
import Pager from '@/components/Pager';
import { listApps, developerStats, developerTopCategories, PER_PAGE } from '@/lib/apps';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const name = decodeURIComponent((await params).name);
  return {
    title: `تطبيقات ${name}`,
    description: `كل تطبيقات ${name} في متجر التطبيقات — تحميل مباشر وروابط رسمية.`,
    alternates: { canonical: `/developer/${encodeURIComponent(name)}` }
  };
}

export default async function DeveloperPage({ params, searchParams }: { params: Promise<{ name: string }>; searchParams: Promise<{ page?: string }> }) {
  const name = decodeURIComponent((await params).name);
  const page = Number((await searchParams).page || 1) || 1;
  const [{ apps, total }, stats, topCats] = await Promise.all([listApps({ page, developer: name }), developerStats(name), developerTopCategories(name)]);
  if (!total) notFound();
  return (
    <main className="wrap">
      <section className="apphero">
        <div className="avatar" style={{ width: 76, height: 76, fontSize: 28, margin: '0 auto' }}>{name.trim().charAt(0)}</div>
        <h1 className="bidi">{name}</h1>
        <div className="dev">مطور تطبيقات</div>
        <div className="devstats">
          <div><b>{stats.apps_count.toLocaleString('en-US')}</b><span>تطبيق</span></div>
          <div><b>{stats.downloads_sum.toLocaleString('en-US')}</b><span>تنزيل</span></div>
          <div><b>{stats.rating_avg ? `${stats.rating_avg} ★` : '—'}</b><span>متوسط التقييم</span></div>
        </div>
        <a className="dlbtn secondary" href="#apps">شوف تطبيقاته</a>
      </section>
      {topCats.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div className="sechead"><h2>أهم تصنيفاته</h2></div>
          <nav className="chips">
            {topCats.map((c) => (
              <a className="chip" key={c.slug || c.name} href={c.slug ? `/category/${c.slug}` : '/new'}>
                {c.name} <b style={{ color: 'var(--muted)', fontWeight: 600 }}>{c.count}</b>
              </a>
            ))}
          </nav>
        </div>
      )}
      <div className="sechead" id="apps" style={{ marginTop: 18 }}>
        <h2>تطبيقات المطور</h2>
        <span className="note">{total.toLocaleString('en-US')} تطبيق</span>
      </div>
      <AppRows apps={apps} />
      <Pager page={page} total={total} per={PER_PAGE} base={`/developer/${encodeURIComponent(name)}`} />
    </main>
  );
}
