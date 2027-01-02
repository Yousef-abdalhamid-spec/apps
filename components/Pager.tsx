import Link from 'next/link';

export default function Pager({ page, total, per, base }: { page: number; total: number; per: number; base: string }) {
  const pages = Math.max(1, Math.ceil(total / per));
  if (pages <= 1) return null;
  const href = (n: number) => (n === 1 ? base : `${base}${base.includes('?') ? '&' : '?'}page=${n}`);
  return (
    <nav className="pager" style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center', marginTop: 18, flexWrap: 'wrap' }}>
      {page > 1 ? <Link className="btn ghost" href={href(page - 1)}>السابق</Link> : null}
      <span style={{ whiteSpace: 'nowrap' }}>صفحة {page} من {pages}</span>
      {page < pages ? <Link className="btn ghost" href={href(page + 1)}>التالي</Link> : null}
    </nav>
  );
}
