import { createClient, isConfigured } from '@/lib/supabase/server';
import { createStaticClient } from '@/lib/supabase/static';
import { getPublicSettings, supportLink } from '@/lib/settings';
import { getCategories } from '@/lib/apps';
import type { Metadata } from 'next';
import { siteBase } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const base = await siteBase();
  return {
    alternates: { canonical: base + '/' },
    openGraph: { url: base + '/', title: 'متجر التطبيقات', description: 'تحميل التطبيقات والألعاب — مباشر من الموقع ورابط جوجل بلاي.' }
  };
}

export const dynamic = 'force-dynamic';







type AppRow = {
  id: number; name: string; developer: string | null; rating: number;
  icon_path: string | null; play_url: string | null; apk_path: string | null;
};

async function getApps(): Promise<AppRow[]> {
  if (!isConfigured()) return [];
  try {
    const supabase = process.env.STATIC_DEMO ? createStaticClient() : await createClient();
    const { data } = await supabase
      .from('apps')
      .select('id,name,developer,rating,icon_path,play_url,apk_path')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(24);
    return (data as AppRow[]) ?? [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const apps = await getApps();
  const support = supportLink(await getPublicSettings());
  const cats = await getCategories();
  return (
    <main className="wrap">
      <section className="hero-muse">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="art" src="/muse/hero-character.png" alt="" width={190} height={285} />
        <div className="txt">
          <h1>حمّل، اكتشف واستمتع بكل جديد!</h1>
          <p>آلاف التطبيقات والألعاب في مكان واحد — تحميل مباشر أو من جوجل بلاي.</p>
          <a className="btn coral" href="/new" style={{ marginTop: 12 }}>تصفح الآن</a>
        </div>
      </section>

      {support && (
        <section className="card" style={{ marginTop: 14 }}>
          <h3>ادعم المطور</h3>
          <p className="meta">لو التطبيقات فادتك، تقدر تدعم استمرار الموقع والتطبيقات.</p>
          <a className="btn" href={support} target="_blank" rel="noopener noreferrer">ادعم المطور</a>
        </section>
      )}

      <nav className="chips" aria-label="الأقسام" id="cats">
        <a className="chip on" href="/new">الكل</a>
        {cats.map((c) => (
          <a className="chip" key={c.slug} href={`/category/${c.slug}`}>{c.name}</a>
        ))}
      </nav>

      {!isConfigured() && (
        <div className="msg">
          لم يتم ربط Supabase بعد. أضف <code>NEXT_PUBLIC_SUPABASE_URL</code> و
          <code> NEXT_PUBLIC_SUPABASE_ANON_KEY</code> في ملف <code>.env.local</code> ثم أعد التشغيل.
        </div>
      )}

      {isConfigured() && apps.length === 0 && (
        <div className="msg ok">متصل بقاعدة البيانات — لا توجد تطبيقات منشورة بعد.</div>
      )}

      <div className="sechead" style={{ marginTop: 18 }}>
        <h2>تطبيقات جديدة</h2>
        <a href="/new">عرض الكل ‹</a>
      </div>
      <div className="grid">
        {apps.map((a) => (
          <article className="card" key={a.id}>
            {a.icon_path ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="ic" src={a.icon_path} alt="" width={56} height={56} />
            ) : (
              <div className="ic" aria-hidden />
            )}
            <h3>{a.name}</h3>
            <span className="meta">{a.developer || 'مطور'}</span>
            <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
              {a.apk_path && <a className="btn" href={a.apk_path}>تحميل</a>}
              {a.play_url && <a className="btn ghost" href={a.play_url} target="_blank" rel="noopener">جوجل بلاي</a>}
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
