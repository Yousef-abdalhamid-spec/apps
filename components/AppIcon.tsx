'use client';
import { useState } from 'react';

/** أيقونة التطبيق: لو الرابط فشل بيتحول لحرف الاسم الأول بدل مربع فاضي. */
export default function AppIcon({ src, name, size = 72, className = 'ic' }: { src: string | null; name: string; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const letter = (name || '?').trim().charAt(0);
  if (!src || failed) {
    return <div className={`${className} letter`} aria-hidden>{letter}</div>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={src} alt="" width={size} height={size} loading="lazy" onError={() => setFailed(true)} />
  );
}
