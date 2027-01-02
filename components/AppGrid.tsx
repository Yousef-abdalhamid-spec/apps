import Link from 'next/link';
import type { AppCard } from '@/lib/apps';

export default function AppGrid({ apps }: { apps: AppCard[] }) {
  if (!apps.length) return <p className="note">لا توجد تطبيقات هنا بعد.</p>;
  return (
    <div className="grid">
      {apps.map((a) => (
        <article className="card" key={a.id}>
          {a.icon_path ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="ic" src={a.icon_path} alt="" width={56} height={56} />
          ) : (
            <div className="ic" aria-hidden />
          )}
          <h3><Link href={`/app/${a.slug}`}>{a.name}</Link></h3>
          <span className="meta">{a.developer || 'مطور'}</span>
          <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
            {a.apk_path && <a className="btn" href={`/api/download/${a.id}`}>تحميل</a>}
            {a.play_url && <a className="btn ghost" href={a.play_url} target="_blank" rel="noopener">جوجل بلاي</a>}
            {!a.play_url && a.official_url && <a className="btn ghost" href={a.official_url} target="_blank" rel="noopener">موقع المطور</a>}
          </div>
        </article>
      ))}
    </div>
  );
}
