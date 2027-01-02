import Link from 'next/link';
import type { AppCard } from '@/lib/apps';
import { decodeName } from '@/lib/text';

function since(iso?: string | null) {
  if (!iso) return '';
  const d = Date.now() - new Date(iso).getTime();
  const day = 86400000;
  if (d < day) return 'اليوم';
  if (d < 2 * day) return 'منذ يوم';
  if (d < 30 * day) return `منذ ${Math.floor(d / day)} يوم`;
  return '';
}

export default function AppRows({ apps }: { apps: AppCard[] }) {
  if (!apps.length) return <p className="note">لا توجد تطبيقات هنا بعد.</p>;
  return (
    <div className="rows">
      {apps.map((a) => {
        const fresh = a.created_at ? Date.now() - new Date(a.created_at).getTime() < 7 * 86400000 : false;
        const href = a.apk_path ? `/api/download/${a.id}` : a.play_url || a.official_url || `/app/${a.slug}`;
        return (
          <article className="rowcard" key={a.id}>
            <Link href={`/app/${a.slug}`}>
              {a.icon_path ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="ic" src={a.icon_path} alt="" width={60} height={60} loading="lazy" />
              ) : (
                <div className="ic letter" aria-hidden>{decodeName(a.name).trim().charAt(0)}</div>
              )}
            </Link>
            <div className="tx">
              <Link href={`/app/${a.slug}`} className="nm bidi">{decodeName(a.name)}</Link>
              <div className="sub bidi">
                <span>{decodeName(a.developer) || 'مطور'}</span>
                {since(a.created_at) && <span>· {since(a.created_at)}</span>}
                {fresh && <span className="badge">جديد</span>}
              </div>
            </div>
            <a className="dl" href={href} target={href.startsWith('/') ? undefined : '_blank'} rel="noopener">تحميل</a>
          </article>
        );
      })}
    </div>
  );
}
