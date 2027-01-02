'use client';
import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function SignupPage() {
  const [step, setStep] = useState<'form' | 'code'>('form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  function startCooldown(sec: number) {
    setCooldown(sec);
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1 && timer.current) clearInterval(timer.current);
        return c > 0 ? c - 1 : 0;
      });
    }, 1000);
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    const em = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { setMsg({ t: 'اكتب بريدًا إلكترونيًا صحيحًا.', ok: false }); return; }
    if (password.length < 8) { setMsg({ t: 'كلمة المرور 8 أحرف على الأقل.', ok: false }); return; }
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: em,
      password,
      options: { data: { display_name: name.trim() || null } },
    });
    setBusy(false);
    if (error) {
      const t = error.message || '';
      if (/already|registered|exists/i.test(t)) setMsg({ t: 'البريد ده مسجّل قبل كده. جرّب «دخول».', ok: false });
      else if (/rate|limit/i.test(t)) setMsg({ t: 'جرّبت كتير في وقت قصير. استنى دقيقة وجرّب تاني.', ok: false });
      else setMsg({ t: 'تعذّر إنشاء الحساب: ' + t, ok: false });
      return;
    }
    if (data.session) { window.location.href = '/account'; return; }
    setStep('code');
    startCooldown(60);
    setMsg({ t: 'بعتنا كود ٦ أرقام على ' + em + '. اكتبه تحت.', ok: true });
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    const tok = code.replace(/\D/g, '');
    if (tok.length < 6) { setMsg({ t: 'الكود ٦ أرقام.', ok: false }); return; }
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({ type: 'signup', email: email.trim().toLowerCase(), token: tok });
    setBusy(false);
    if (error) {
      const t = error.message || '';
      if (/expired|invalid/i.test(t)) setMsg({ t: 'الكود غلط أو انتهت صلاحيته. اطلب كود جديد.', ok: false });
      else setMsg({ t: 'تعذّر التأكيد: ' + t, ok: false });
      return;
    }
    window.location.href = '/account';
  }

  async function resend() {
    if (cooldown > 0 || busy) return;
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase() });
    setBusy(false);
    if (error) setMsg({ t: 'تعذّر إرسال كود جديد دلوقتي. جرّب بعد شوية.', ok: false });
    else { startCooldown(60); setMsg({ t: 'بعتنا كود جديد.', ok: true }); }
  }

  return (
    <main className="wrap">
      <div className="panel">
        <h2>{step === 'form' ? 'إنشاء حساب جديد' : 'تأكيد البريد'}</h2>

        {step === 'form' ? (
          <form onSubmit={sendCode}>
            <label htmlFor="name">الاسم</label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            <label htmlFor="email">البريد الإلكتروني</label>
            <input id="email" type="email" dir="ltr" required value={email}
                   onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <label htmlFor="password">كلمة المرور</label>
            <input id="password" type="password" dir="ltr" required minLength={8} value={password}
                   onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn coral" type="submit" disabled={busy}>{busy ? 'جارٍ...' : 'ابعت كود التأكيد'}</button>
              <a className="btn ghost" href="/login">لدي حساب</a>
            </div>
          </form>
        ) : (
          <form onSubmit={verify}>
            <label htmlFor="code">كود التأكيد (٦ أرقام)</label>
            <input id="code" dir="ltr" inputMode="numeric" maxLength={6} required value={code}
                   onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                   style={{ letterSpacing: 8, textAlign: 'center', fontSize: 22, fontWeight: 800 }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
              <button className="btn coral" type="submit" disabled={busy}>{busy ? 'جارٍ...' : 'تأكيد ودخول'}</button>
              <button className="btn ghost" type="button" onClick={resend} disabled={cooldown > 0 || busy}>
                {cooldown > 0 ? `ابعت تاني بعد ${cooldown}ث` : 'ابعت الكود تاني'}
              </button>
            </div>
            <p className="note">لو الكود مجاش، بص في مجلد «الرسائل غير المرغوب فيها». الكود صالح ١٠ دقايق.</p>
          </form>
        )}

        {msg && <div className={msg.ok ? 'msg ok' : 'msg'}>{msg.t}</div>}
      </div>
    </main>
  );
}
