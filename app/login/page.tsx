'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) { setMsg({ t: 'Supabase غير مربوط بعد.', ok: false }); return; }
    setBusy(true); setMsg(null);
    const supabase = createClient();
    if (mode === 'up') {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setMsg({ t: error.message, ok: false });
      else setMsg({ t: 'تم إنشاء الحساب. راجع بريدك لتأكيد الحساب ثم سجّل الدخول.', ok: true });
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) { setMsg({ t: error.message, ok: false }); }
      else {
        const { data: prof } = await supabase.from('profiles').select('banned').maybeSingle();
        if (prof?.banned) {
          await supabase.auth.signOut();
          setMsg({ t: 'الحساب ده محظور. كلّم الدعم لو في مشكلة.', ok: false });
          setBusy(false);
          return;
        }
        const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        window.location.href = data?.currentLevel === 'aal2' || data?.nextLevel !== 'aal2' ? '/' : '/mfa';
      }
    }
    setBusy(false);
  }

  return (
    <main className="wrap">
      <div className="panel">
        <h2>{mode === 'in' ? 'تسجيل الدخول' : 'حساب جديد'}</h2>
        <form onSubmit={submit}>
          <label htmlFor="email">البريد الإلكتروني</label>
          <input id="email" type="email" dir="ltr" required value={email}
                 onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          <label htmlFor="password">كلمة المرور</label>
          <input id="password" type="password" dir="ltr" required minLength={8} value={password}
                 onChange={(e) => setPassword(e.target.value)}
                 autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button className="btn" type="submit" disabled={busy}>
              {busy ? 'جارٍ...' : mode === 'in' ? 'دخول' : 'إنشاء الحساب'}
            </button>
            <a className="btn ghost" href={mode === 'in' ? '/signup' : '/login'}>
              {mode === 'in' ? 'حساب جديد' : 'لدي حساب'}
            </a>
          </div>
        </form>
        {msg && <div className={msg.ok ? 'msg ok' : 'msg'}>{msg.t}</div>}
        {mode === 'in' && (
          <p className="note" style={{ marginTop: 10 }}>
            <a href="/forgot" style={{ color: 'var(--green)', fontWeight: 700 }}>نسيت كلمة المرور؟</a>
          </p>
        )}
        <p className="note">
          الحماية بخطوتين (Google Authenticator) تُطلب تلقائيًا بعد الدخول إذا كانت مفعّلة على الحساب.
        </p>
      </div>
    </main>
  );
}
