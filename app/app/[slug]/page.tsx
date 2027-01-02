import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { createClient, isConfigured } from '@/lib/supabase/server';
import { createStaticClient } from '@/lib/supabase/static';
import { getPublicSettings, supportLink } from '@/lib/settings';
import { decodeName } from '@/lib/text';
import Reviews from './Reviews';
import AppActions from './AppActions';

export const dynamic = 'force-dynamic';

type AppRow = {
  id: number; name: string; slug: string; developer: string | null; description: string;
  version: string | null; size_mb: number | null; rating: number; downloads: number;
  icon_path: string | null; play_url: string | null; apk_path: string | null; official_url: string | null;
  min_android: string | null;
  screenshots: string[]; categories: { name: string; slug: string } | null;
};

const SELECT = 'id,name,slug,developer,description,version,size_mb,rating,downloads,icon_path,play_url,apk_path,official_url,screenshots,min_android,categories(name,slug)';

async function db() {
  return process.env.STATIC_DEMO ? createStaticClient() : await createClient();
}

async function load(slug: string): Promise<AppRow | null> {
  if (!isConfigured()) return null;
  const supabase = await db();
  const { data } = await supabase.from('apps').select(SELECT).eq('slug', slug).eq('status', 'published').maybeSingle();
  return (data as unknown as AppRow) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const app = await load((await params).slug);
  if (!app) return { title: 'التطبيق غير موجود' };
  const name = decodeName(app.name);
  return {
    title: `${name} — تحميل مباشر ولينك جوجل بلاي`,
    description: app.description.slice(0, 150),
    alternates: { canonical: `/app/${app.slug}` },
    openGraph: { title: name, description: app.description.slice(0, 150), images: app.icon_path ? [app.icon_path] : [] }
  };
}

function fmt(n: number | null | undefined) {
  return Number(n || 0).toLocaleString('en-US');
}

export default async function AppPage({ params }: { params: Promise<{ slug: string }> }) {
  const app = await load((await params).slug);
  if (!app) notFound();

  const name = decodeName(app.name);
  const dev = decodeName(app.developer) || 'مطور';
  const support = supportLink(await getPublicSettings());

  const supabase = await db();
  const { data: rel } = await supabase
    .from('apps')
    .select('id,name,slug,icon_path')
    .eq('status', 'published')
    .eq('developer', app.developer)
    .neq('id', app.id)
    .limit(8);
  const related = (rel as { id: number; name: string; slug: string; icon_path: string | null }[]) ?? [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name,
    applicationCategory: app.categories?.name || 'Application',
    operatingSystem: 'Android',
    description: app.description,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
  };

  const downloadHref = app.apk_path ? `/api/download/${app.id}` : app.play_url || app.official_url || '#';
  const downloadLabel = app.apk_path ? 'تحميل مباشر (APK)' : app.play_url ? 'تحميل من Google Play' : 'موقع المطور';
  const shots = (app.screenshots || []).filter((s) => /^https:\/\//.test(s)).slice(0, 8);

  return (
    <main className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="apphero">
        {app.icon_path ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="ic" src={app.icon_path} alt={name} width={96} height={96} />
        ) : (
          <div className="ic" aria-hidden />
        )}
        <h1 className="bidi">{name}</h1>
        <div className="dev bidi"><bdi>{dev}</bdi></div>
        <div className="chipsrow">
          {app.rating > 0 && <span className="tag">★ {Number(app.rating).toFixed(1)}</span>}
          {app.size_mb ? <span className="tag">{Number(app.size_mb)} م.ب</span> : null}
          {app.categories?.name ? <span className="tag coral">{app.categories.name}</span> : null}
        </div>
        <a className="dlbtn" href={downloadHref} target={downloadHref.startsWith('/') ? undefined : '_blank'} rel="noopener">
          {downloadLabel}
        </a>
        {app.apk_path && app.play_url ? (
          <a className="dlbtn secondary" href={app.play_url} target="_blank" rel="noopener">جوجل بلاي</a>
        ) : null}
        {support ? <a className="dlbtn secondary" href={support} target="_blank" rel="noopener noreferrer">ادعم المطور</a> : null}
        <AppActions appId={app.id} name={name} slug={app.slug} />
      </section>

      {shots.length > 0 && (
        <section className="section">
          <div className="sechead"><h2>لقطات من التطبيق</h2><span className="note">عرض الكل ‹</span></div>
          <div className="shots">
            {shots.map((s) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={s} src={s} alt={`لقطة من ${name}`} loading="lazy" />
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="sechead"><h2>عن التطبيق</h2></div>
        <div className="about">{app.description || 'مفيش وصف للتطبيق ده لحد دلوقتي.'}</div>
      </section>

      <section className="section">
        <div className="sechead"><h2>معلومات التطبيق</h2></div>
        <div className="inforows">
          <div className="row"><b>{app.version || '—'}</b><span>الإصدار</span></div>
          <div className="row"><b>{app.size_mb ? `${Number(app.size_mb)} م.ب` : '—'}</b><span>الحجم</span></div>
          <div className="row"><b>{fmt(app.downloads)}</b><span>عمليات التنزيل</span></div>
          <div className="row"><b>{app.categories?.name || '—'}</b><span>القسم</span></div>
          <div className="row"><b>{app.min_android || '—'}</b><span>أقل إصدار أندرويد</span></div>
        </div>
      </section>

      <Reviews appId={app.id} initialRating={Number(app.rating) || 0} />

      {related.length > 0 && (
        <section className="section">
          <div className="sechead">
            <h2>المزيد من {dev}</h2>
            <Link href={`/developer/${encodeURIComponent(app.developer || '')}`}>عرض الكل ‹</Link>
          </div>
          <div className="simrow">
            {related.map((r) => (
              <Link className="simcard" key={r.id} href={`/app/${r.slug}`}>
                {r.icon_path ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.icon_path} alt="" width={56} height={56} loading="lazy" />
                ) : (
                  <div className="ph" aria-hidden />
                )}
                <span className="nm bidi">{decodeName(r.name)}</span>
                <span className="go">تحميل</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
