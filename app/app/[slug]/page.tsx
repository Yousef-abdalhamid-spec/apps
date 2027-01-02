import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createClient, isConfigured } from '@/lib/supabase/server';
import { createStaticClient } from '@/lib/supabase/static';
import { getPublicSettings, supportLink } from '@/lib/settings';

export const dynamic = 'force-dynamic';



type AppRow = {
  id: number; name: string; slug: string; developer: string | null; description: string;
  version: string | null; size_mb: number | null; rating: number; downloads: number;
  icon_path: string | null; play_url: string | null; apk_path: string | null; official_url: string | null;
  screenshots: string[]; categories: { name: string } | null;
};

async function load(slug: string): Promise<AppRow | null> {
  if (!isConfigured()) return null;
  const supabase = process.env.STATIC_DEMO ? createStaticClient() : await createClient();
  const { data } = await supabase
    .from('apps')
    .select('id,name,slug,developer,description,version,size_mb,rating,downloads,icon_path,play_url,apk_path,official_url,screenshots,categories(name)')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  return (data as unknown as AppRow) ?? null;
}

export async function generateStaticParams() {
  if (!process.env.STATIC_DEMO || !isConfigured()) return [];
  const supabase = createStaticClient();
  const { data } = await supabase.from('apps').select('slug').eq('status', 'published').limit(200);
  return (data ?? []).map((r: { slug: string }) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const app = await load((await params).slug);
  if (!app) return { title: 'التطبيق غير موجود' };
  return {
    title: `${app.name} — تحميل مباشر ولينك جوجل بلاي`,
    description: app.description.slice(0, 150),
    alternates: { canonical: `/app/${app.slug}` },
    openGraph: { title: app.name, description: app.description.slice(0, 150), images: app.icon_path ? [app.icon_path] : [] }
  };
}

export default async function AppPage({ params }: { params: Promise<{ slug: string }> }) {
  const app = await load((await params).slug);
  if (!app) notFound();
  const support = supportLink(await getPublicSettings());

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: app.name,
    applicationCategory: app.categories?.name || 'Application',
    operatingSystem: 'Android',
    description: app.description,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
  };

  return (
    <main className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="hero" style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        {app.icon_path && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="ic" src={app.icon_path} alt="" width={72} height={72} />
        )}
        <div>
          <h1 style={{ marginBottom: 4 }}>{app.name}</h1>
          <p>{app.developer} · {app.categories?.name || 'تطبيقات'} · {app.size_mb ? `${app.size_mb} ميجابايت` : ''}</p>
        </div>
      </section>

      <div style={{ display: 'flex', gap: 10, margin: '18px 0' }}>
        {app.apk_path && <a className="btn" href={`/api/download/${app.id}`}>تحميل مباشر</a>}
        {app.play_url && <a className="btn ghost" href={app.play_url} target="_blank" rel="noopener">جوجل بلاي</a>}
        {!app.play_url && app.official_url && <a className="btn ghost" href={app.official_url} target="_blank" rel="noopener">موقع المطور</a>}
        {support && <a className="btn ghost" href={support} target="_blank" rel="noopener noreferrer">ادعم المطور</a>}
      </div>

      <p style={{ lineHeight: 1.9, whiteSpace: 'pre-wrap' }}>{app.description}</p>

      {app.screenshots?.length > 0 && (
        <div className="grid">
          {app.screenshots.slice(0, 6).map((s) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={s} src={s} alt="" style={{ width: '100%', borderRadius: 12 }} />
          ))}
        </div>
      )}
    </main>
  );
}
