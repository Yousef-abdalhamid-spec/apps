'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function MfaPage() {
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [enrolled, setEnrolled] = useState(false);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.mfa.listFactors();
      const verified = data?.totp?.find((f) => f.status === 'verified');
      if (verified) { setFactorId(verified.id); setEnrolled(true); }
    })();
  }, []);

  async function startEnroll() {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) { setMsg({ t: 'Supabase غير مربوط بعد.', ok: false }); return; }
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Google Authenticator' });
    if (error) setMsg({ t: error.message, ok: false });
    else { setFactorId(data.id); setQr(data.totp.qr_code); setSecret(data.totp.secret); }
    setBusy(false);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!factorId) return;
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) { setMsg({ t: 'Supabase غير مربوط بعد.', ok: false }); return; }
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const { data: ch, error: chErr } = await supabase.auth.mfa.challenge({ factorId });
    if (chErr || !ch) { setMsg({ t: chErr?.message || 'تعذّر إنشاء التحدي', ok: false }); setBusy(false); return; }
    const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: ch.id, code });
    if (error) setMsg({ t: error.message, ok: false });
    else { setMsg({ t: 'تم التحقق بنجاح.', ok: true }); window.location.href = '/'; }
    setBusy(false);
  }

  return (
    <main className="wrap">
      <div className="panel">
        <h2>الحماية بخطوتين</h2>
        {!enrolled && !qr && (
          <>
            <p className="note">أضف طبقة حماية ثانية بحساب Google Authenticator.</p>
            <button className="btn" onClick={startEnroll} disabled={busy}>تفعيل الآن</button>
          </>
        )}
        {qr && (
          <>
            <p className="note">امسح الكود بتطبيق Google Authenticator، أو أدخل المفتاح يدويًا:</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR" width={180} height={180} style={{ display: 'block', margin: '8px auto' }} />
            {secret && <div className="msg" dir="ltr">{secret}</div>}
          </>
        )}
        {(qr || enrolled) && (
          <form onSubmit={verify}>
            <label htmlFor="code">الكود المكوّن من 6 أرقام</label>
            <input id="code" inputMode="numeric" dir="ltr" maxLength={6} required value={code}
                   onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoComplete="one-time-code" />
            <button className="btn" type="submit" disabled={busy || code.length !== 6} style={{ marginTop: 16 }}>
              {busy ? 'جارٍ...' : 'تحقّق'}
            </button>
          </form>
        )}
        {msg && <div className={msg.ok ? 'msg ok' : 'msg'}>{msg.t}</div>}
      </div>
    </main>
  );
}
