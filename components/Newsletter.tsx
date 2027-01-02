'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function Newsletter({ title }: { title?: string }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { setMsg({ t: 'اكتب بريدًا صحيحًا.', ok: false }); return; }
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const { error } = await supabase.from('subscribers').insert({ email: em });
    setBusy(false);
    if (error && !/duplicate|unique/i.test(error.message)) { setMsg({ t: 'تعذّر الاشتراك دلوقتي، جرّب تاني.', ok: false }); return; }
    setEmail('');
    setMsg({ t: 'اشتركت. هنبعتلك الجديد أول ما ينزل.', ok: true });
  }

  return (
    <section className="section">
      <div style={{ background: 'linear-gradient(160deg,#eef6f1,#f7f0e6)', border: '1px solid var(--line)', borderRadius: 22, padding: 16 }}>
        <h3 style={{ margin: '0 0 6px', fontFamily: 'Cairo, sans-serif', fontSize: 17, color: 'var(--green)' }}>{title || 'اشترك في متابعة التطبيقات'}</h3>
        <p className="note" style={{ marginTop: 0 }}>نبعتلك رسالة لما ينزل تطبيق جديد. من غير سبام، وتقدر توقف في أي وقت.</p>
        <form onSubmit={submit} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          <input type="email" dir="ltr" required placeholder="بريدك الإلكتروني" value={email}
                 onChange={(e) => setEmail(e.target.value)}
                 style={{ flex: '1 1 200px', minWidth: 0, padding: '11px 12px', border: '1px solid var(--line)', borderRadius: 12, font: 'inherit', background: '#fff' }} />
          <button className="btn coral" type="submit" disabled={busy}>{busy ? 'جارٍ...' : 'اشترك'}</button>
        </form>
        {msg && <div className={msg.ok ? 'msg ok' : 'msg'}>{msg.t}</div>}
      </div>
    </section>
  );
}
