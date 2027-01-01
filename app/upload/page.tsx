'use client';
import { useState } from 'react';

export default function UploadPage() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [apk, setApk] = useState<File | null>(null);
  const [icon, setIcon] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [play, setPlay] = useState('');

  async function upload(file: File, kind: 'apk' | 'img') {
    const res = await fetch('/api/upload', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind, name: file.name, type: file.type || 'application/octet-stream', size: file.size })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.uploadUrl) throw new Error(j.error || 'upload_failed');
    const put = await fetch(j.uploadUrl, { method: 'PUT', body: file, headers: { 'content-type': file.type } });
    if (!put.ok) throw new Error('r2_put_failed');
    return j.key as string;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      if (play && !/^https:\/\/play\.google\.com\//.test(play)) throw new Error('bad_play');
      const apkKey = apk ? await upload(apk, 'apk') : null;
      const iconKey = icon ? await upload(icon, 'img') : null;
      const res = await fetch('/api/requests', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ app_name: name, play_url: play || null, file_path: apkKey, note: iconKey ? `[icon]${iconKey}` : '' })
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'request_failed');
      setMsg({ t: 'تم استلام تطبيقك وسيُراجع قبل النشر.', ok: true });
      setName(''); setPlay(''); setApk(null); setIcon(null);
    } catch (err) {
      const m = (err as Error).message;
      setMsg({
        t: m === 'bad_play' ? 'رابط جوجل بلاي غير صحيح.'
          : m === 'too_large' ? 'حجم الملف أكبر من 500 ميجابايت.'
          : m === 'bad_type' ? 'نوع الملف غير مسموح (APK أو صورة فقط).'
          : 'تعذّر إتمام الرفع. تأكد من تسجيل الدخول وحاول مرة أخرى.',
        ok: false
      });
    }
    setBusy(false);
  }

  return (
    <main className="wrap">
      <div className="panel">
        <h2>ارفع تطبيقك</h2>
        <form onSubmit={submit}>
          <label htmlFor="n">اسم التطبيق</label>
          <input id="n" required value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />

          <label htmlFor="p">رابط Google Play (اختياري)</label>
          <input id="p" dir="ltr" value={play} onChange={(e) => setPlay(e.target.value)} placeholder="https://play.google.com/store/apps/details?id=..." />

          <label htmlFor="a">ملف APK (اختياري)</label>
          <input id="a" type="file" accept=".apk,application/vnd.android.package-archive" onChange={(e) => setApk(e.target.files?.[0] ?? null)} />

          <label htmlFor="i">أيقونة التطبيق (اختياري)</label>
          <input id="i" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setIcon(e.target.files?.[0] ?? null)} />

          <button className="btn" type="submit" disabled={busy} style={{ marginTop: 16 }}>
            {busy ? 'جارٍ الرفع...' : 'إرسال للمراجعة'}
          </button>
        </form>
        {msg && <div className={msg.ok ? 'msg ok' : 'msg'}>{msg.t}</div>}
        <p className="note">الملفات تُرفع مباشرة إلى R2 بروابط موقّعة مؤقتة، والتطبيق لا يظهر إلا بعد موافقة الإدارة.</p>
      </div>
    </main>
  );
}
