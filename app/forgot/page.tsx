'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function ForgotPage() {
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { setMsg({ t: 'اكتب بريدًا إلكترونيًا صحيحًا.', ok: false }); return; }
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(em);
    setBusy(false);
    if (error && /rate|limit/i.test(error.message)) { setMsg({ t: 'جرّبت كتير في وقت قصير. استنى دقيقة وجرّب تاني.', ok: false }); return; }
    setStep('code');
    setMsg({ t: 'لو البريد ده مسجّل عندنا، هيوصلك كود ٦ أرقام دلوقتي.', ok: true });
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    const tok = code.replace(/\D/g, '');
    if (tok.length < 6) { setMsg({ t: 'الكود ٦ أرقام.', ok: false }); return; }
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({ type: 'recovery', email: email.trim().toLowerCase(), token: tok });
    setBusy(false);
    if (error) { setMsg({ t: 'الكود غلط أو انتهت صلاحيته.', ok: false }); return; }
    setStep('done');
    setMsg({ t: 'الكود صح. اختار كلمة مرور جديدة.', ok: true });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (p1.length < 8) { setMsg({ t: 'كلمة المرور 8 أحرف على الأقل.', ok: false }); return; }
    if (p1 !== p2) { setMsg({ t: 'الكلمتين مش زي بعض.', ok: false }); return; }
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: p1 });
    setBusy(false);
    if (error) { setMsg({ t: 'تعذّر تغيير كلمة المرور: ' + error.message, ok: false }); return; }
    window.location.href = '/account';
  }

  return (
    <main className="wrap">
      <div className="panel">
        <h2>استعادة كلمة المرور</h2>

        {step === 'email' && (
          <form onSubmit={sendCode}>
            <label htmlFor="email">البريد الإلكتروني</label>
            <input id="email" type="email" dir="ltr" required value={email}
                   onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn coral" type="submit" disabled={busy}>{busy ? 'جارٍ...' : 'ابعت كود الاستعادة'}</button>
              <a className="btn ghost" href="/login">رجوع</a>
            </div>
          </form>
        )}

        {step === 'code' && (
          <form onSubmit={verify}>
            <label htmlFor="code">الكود (٦ أرقام)</label>
            <input id="code" dir="ltr" inputMode="numeric" maxLength={6} required value={code}
                   onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                   style={{ letterSpacing: 8, textAlign: 'center', fontSize: 22, fontWeight: 800 }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn coral" type="submit" disabled={busy}>{busy ? 'جارٍ...' : 'تأكيد الكود'}</button>
              <button className="btn ghost" type="button" onClick={() => { setStep('email'); setMsg(null); }}>غيّر البريد</button>
            </div>
          </form>
        )}

        {step === 'done' && (
          <form onSubmit={save}>
            <label htmlFor="p1">كلمة المرور الجديدة</label>
            <input id="p1" type="password" dir="ltr" required minLength={8} value={p1}
                   onChange={(e) => setP1(e.target.value)} autoComplete="new-password" />
            <label htmlFor="p2">تأكيد كلمة المرور</label>
            <input id="p2" type="password" dir="ltr" required minLength={8} value={p2}
                   onChange={(e) => setP2(e.target.value)} autoComplete="new-password" />
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn coral" type="submit" disabled={busy}>{busy ? 'جارٍ...' : 'حفظ ودخول'}</button>
            </div>
          </form>
        )}

        {msg && <div className={msg.ok ? 'msg ok' : 'msg'}>{msg.t}</div>}
        <p className="note">الكود صالح ١٠ دقايق. لو مش لاقيه، بص في مجلد «الرسائل غير المرغوب فيها».</p>
      </div>
    </main>
  );
}
