import Link from 'next/link';
import type { AppCard } from '@/lib/apps';
import { decodeName } from '@/lib/text';

export default function AppGrid({ apps, categoryFallback }: { apps: AppCard[]; categoryFallback?: string }) {
  if (!apps.length) return <p className="note">لا توجد تطبيقات هنا بعد.</p>;
  return (
    <div className="grid">
      {apps.map((a) => (
        <article className="card" key={a.id}>
          {a.icon_path ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="ic" src={a.icon_path} alt="" width={72} height={72} loading="lazy" />
          ) : (
            <div className="ic letter" aria-hidden>{decodeName(a.name).trim().charAt(0)}</div>
          )}
          <h3 className="bidi"><Link href={`/app/${a.slug}`}>{decodeName(a.name)}</Link></h3>
          <span className="meta bidi">{decodeName(a.developer) || 'مطور'}</span>
          <span className="meta2">{[Array.isArray(a.categories) ? a.categories[0]?.name : a.categories?.name ?? categoryFallback, a.size_mb ? `${Number(a.size_mb)} م.ب` : ''].filter(Boolean).join(' · ')}</span>
          <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
            {a.apk_path ? (
              <a className="btn coral" href={`/api/download/${a.id}`}>تحميل مباشر</a>
            ) : a.play_url ? (
              <a className="btn coral" href={a.play_url} target="_blank" rel="noopener">تحميل <span aria-hidden>⤓</span></a>
            ) : a.official_url ? (
              <a className="btn coral" href={a.official_url} target="_blank" rel="noopener">موقع المطور</a>
            ) : (
              <span className="btn ghost" aria-disabled>التحميل غير متاح</span>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
