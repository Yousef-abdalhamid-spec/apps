'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function RequestPage() {
  const [appName, setAppName] = useState('');
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (appName.trim().length < 2) { setMsg({ t: 'اكتب اسم التطبيق.', ok: false }); return; }
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const isUrl = /^https?:\/\//i.test(link.trim());
    const { error } = await supabase.from('requests').insert({
      app_name: appName.trim().slice(0, 120),
      play_url: isUrl ? link.trim() : null,
      note: [link.trim() && !isUrl ? `رابط/ملاحظة: ${link.trim()}` : '', note.trim()].filter(Boolean).join('\n').slice(0, 1500) || null,
      contact_email: contact.trim() || null,
      status: 'new',
    });
    setBusy(false);
    if (error) { setMsg({ t: 'تعذّر إرسال الطلب: ' + error.message, ok: false }); return; }
    setDone(true);
  }

  return (
    <main className="wrap">
      <div className="panel">
        <h2>أخبرنا بالتطبيق اللي بتدور عليه</h2>
        {done ? (
          <>
            <div className="msg ok">وصلنا طلبك. هنراجعه ونضيف التطبيق قريبًا.</div>
            <div style={{ marginTop: 14 }}>
              <a className="btn ghost" href="/">رجوع للرئيسية</a>
            </div>
          </>
        ) : (
          <form onSubmit={submit}>
            <label htmlFor="appName">اسم التطبيق *</label>
            <input id="appName" required value={appName} onChange={(e) => setAppName(e.target.value)} />
            <label htmlFor="link">لينك جوجل بلاي أو الموقع (اختياري)</label>
            <input id="link" dir="ltr" value={link} onChange={(e) => setLink(e.target.value)} />
            <label htmlFor="note">ملاحظات (اختياري)</label>
            <textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)}
                      style={{ width: '100%', padding: 11, border: '1px solid var(--line)', borderRadius: 12, font: 'inherit', background: '#fff', resize: 'vertical' }} />
            <label htmlFor="contact">بريدك (اختياري، لو عايز نبلّغك)</label>
            <input id="contact" type="email" dir="ltr" value={contact} onChange={(e) => setContact(e.target.value)} />
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn coral" type="submit" disabled={busy}>{busy ? 'جارٍ...' : 'ابعت الطلب'}</button>
              <a className="btn ghost" href="/">إلغاء</a>
            </div>
          </form>
        )}
        {msg && <div className="msg">{msg.t}</div>}
        <p className="note">الطلبات بتتراجع يدويًا. مش بنضيف أي تطبيق قبل ما نتأكد إنه آمن.</p>
      </div>
    </main>
  );
}
