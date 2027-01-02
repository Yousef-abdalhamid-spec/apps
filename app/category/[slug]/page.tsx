import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppGrid from '@/components/AppGrid';
import Pager from '@/components/Pager';
import { getCategory, getCategories, listApps, PER_PAGE } from '@/lib/apps';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const cat = await getCategory((await params).slug);
  if (!cat) return { title: 'قسم غير موجود' };
  return {
    title: `تطبيقات ${cat.name}`,
    description: `تحميل تطبيقات ${cat.name} من متجر التطبيقات — روابط رسمية وملفات مباشرة.`,
    alternates: { canonical: `/category/${cat.slug}` }
  };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string; q?: string }> }) {
  const slug = (await params).slug;
  const cat = await getCategory(slug);
  if (!cat) notFound();
  const sp = await searchParams;
  const page = Number(sp.page || 1) || 1;
  const [{ apps, total }, cats] = await Promise.all([listApps({ page, categoryId: cat.id }), getCategories()]);
  return (
    <main className="wrap">
      <section className="hero-muse" style={{ padding: '18px 16px' }}>
        <div className="txt">
          <h1>قسم {cat.name}</h1>
          <p>{total.toLocaleString('en-US')} تطبيق في القسم — تحميل مباشر أو من جوجل بلاي.</p>
        </div>
      </section>
      <form className="topsearch" action={`/category/${cat.slug}`} method="get" role="search" style={{ display: 'flex', gap: 8, margin: '10px 0' }}>
        <input type="search" name="q" placeholder={`ابحث داخل ${cat.name}...`} aria-label="بحث في القسم" style={{ flex: 1 }} />
        <button className="btn coral" type="submit">بحث</button>
      </form>
      <nav className="chips">
        <a className="chip" href="/new">الكل</a>
        {cats.map((c) => (
          <a className={c.slug === slug ? 'chip on' : 'chip'} key={c.slug} href={`/category/${c.slug}`}>{c.name}</a>
        ))}
      </nav>
      <AppGrid apps={apps} categoryFallback={cat.name} />
      <Pager page={page} total={total} per={PER_PAGE} base={`/category/${cat.slug}`} />
    </main>
  );
}
