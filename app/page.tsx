import { createClient, isConfigured } from '@/lib/supabase/server';
import { createStaticClient } from '@/lib/supabase/static';
import { getPublicSettings, supportLink } from '@/lib/settings';
import { getCategories } from '@/lib/apps';
import AppGrid from '@/components/AppGrid';
import Newsletter from '@/components/Newsletter';
import { getContent } from '@/lib/content';
import InstallPrompt from '@/components/InstallPrompt';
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
  id: number; name: string; slug: string; developer: string | null; rating: number;
  icon_path: string | null; play_url: string | null; apk_path: string | null;
};

async function getFeatured(): Promise<AppRow[]> {
  if (!isConfigured()) return [];
  try {
    const supabase = process.env.STATIC_DEMO ? createStaticClient() : await createClient();
    const { data } = await supabase
      .from('apps')
      .select('id,name,slug,developer,rating,icon_path,play_url,apk_path')
      .eq('status', 'published').eq('featured', true)
      .order('downloads', { ascending: false })
      .limit(12);
    return (data as AppRow[]) ?? [];
  } catch { return []; }
}

async function getWeekly(): Promise<AppRow[]> {
  if (!isConfigured()) return [];
  try {
    const supabase = process.env.STATIC_DEMO ? createStaticClient() : await createClient();
    const { data } = await supabase
      .from('top_weekly')
      .select('id,name,slug,developer,rating,icon_path,play_url,apk_path')
      .limit(12);
    return (data as AppRow[]) ?? [];
  } catch { return []; }
}

async function getTop(): Promise<AppRow[]> {
  if (!isConfigured()) return [];
  try {
    const supabase = process.env.STATIC_DEMO ? createStaticClient() : await createClient();
    const { data } = await supabase
      .from('apps')
      .select('id,name,slug,developer,rating,icon_path,play_url,apk_path')
      .eq('status', 'published')
      .order('downloads', { ascending: false })
      .limit(12);
    return (data as AppRow[]) ?? [];
  } catch { return []; }
}

async function getApps(): Promise<AppRow[]> {
  if (!isConfigured()) return [];
  try {
    const supabase = process.env.STATIC_DEMO ? createStaticClient() : await createClient();
    const { data } = await supabase
      .from('apps')
      .select('id,name,slug,developer,rating,icon_path,play_url,apk_path')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(24);
    return (data as AppRow[]) ?? [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [apps, featured, top, weekly, c] = await Promise.all([getApps(), getFeatured(), getTop(), getWeekly(), getContent()]);
  const support = supportLink(await getPublicSettings());
  const cats = await getCategories();
  return (
    <main className="wrap">
      <section className="hero-muse">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="art" src="/muse/hero-character.png" alt="" width={190} height={285} />
        <div className="txt">
          <h1>{c.hero_title}</h1>
          <p>{c.hero_sub}</p>
          <a className="btn coral" href="/new" style={{ marginTop: 12 }}>{c.hero_cta}</a>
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

      {featured.length > 0 && (
        <>
          <div className="sechead" style={{ marginTop: 18 }}>
            <h2>{c.sec_featured}</h2>
            <a href="/new">عرض الكل ‹</a>
          </div>
          <AppGrid apps={featured.map((a) => ({ ...a, slug: a.slug, official_url: null }))} />
        </>
      )}

      <div className="sechead" style={{ marginTop: 18 }}>
        <h2>{c.sec_new}</h2>
        <a href="/new">عرض الكل ‹</a>
      </div>
      <AppGrid apps={apps.map((a) => ({ ...a, slug: a.slug, official_url: null }))} />

      {weekly.length > 0 ? (
        <>
          <div className="sechead" style={{ marginTop: 18 }}>
            <h2>الأكثر تحميلاً الأسبوع ده</h2>
            <a href="/new">عرض الكل ‹</a>
          </div>
          <AppGrid apps={weekly.map((a) => ({ ...a, slug: a.slug, official_url: null }))} />
        </>
      ) : top.length > 0 && (
        <>
          <div className="sechead" style={{ marginTop: 18 }}>
            <h2>{c.sec_top}</h2>
            <a href="/new">عرض الكل ‹</a>
          </div>
          <AppGrid apps={top.map((a) => ({ ...a, slug: a.slug, official_url: null }))} />
        </>
      )}

      <section className="section">
        <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 22, padding: 16 }}>
          <h3 style={{ margin: '0 0 6px', fontFamily: 'Cairo, sans-serif', fontSize: 17, color: 'var(--green)' }}>هل لديك تطبيق؟</h3>
          <p className="note" style={{ marginTop: 0 }}>ارفع تطبيقك على المتجر ووصّل للمستخدمين من غير تعقيد.</p>
          <a className="btn coral" href="/upload" style={{ width: 'auto' }}>أضف تطبيقك</a>
        </div>
      </section>

      <section className="section">
        <div className="sechead"><h2>{c.sec_guides}</h2><a href="/guides">كل الشروحات ‹</a></div>
        <p className="note" style={{ marginTop: 0 }}>تثبيت التطبيقات بأمان، تحديثها، وإنشاء حساب — خطوة بخطوة بالصور.</p>
        <a className="btn ghost" href="/guides">افتح الشروحات</a>
      </section>

      <section className="section">
        <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 22, padding: 16 }}>
          <h3 style={{ margin: '0 0 6px', fontFamily: 'Cairo, sans-serif', fontSize: 17, color: 'var(--green)' }}>{c.sec_suggest}</h3>
          <p className="note" style={{ marginTop: 0 }}>قولنا اسمه وهنحاول نجيبه ونضيفه.</p>
          <a className="btn ghost" href="/request">اقترح تطبيقًا</a>
        </div>
      </section>

      <InstallPrompt />

      <Newsletter title={c.news_title} />
    </main>
  );
}
