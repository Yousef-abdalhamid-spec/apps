'use client';
import { useEffect, useState } from 'react';

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: string }> };

export default function InstallPrompt() {
  const [evt, setEvt] = useState<PromptEvent | null>(null);
  const [hidden, setHidden] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem('pwa_hidden') === '1') setHidden(true);
    } catch { /* ignore */ }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as PromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    const ua = navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/.test(ua);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (isIos && !standalone) setIosHint(true);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  function dismiss() {
    setHidden(true);
    try { localStorage.setItem('pwa_hidden', '1'); } catch { /* ignore */ }
  }

  async function install() {
    if (!evt) return;
    await evt.prompt();
    dismiss();
  }

  if (hidden || (!evt && !iosHint)) return null;

  return (
    <section className="section" aria-label="تثبيت الموقع">
      <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 20, padding: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <img src="/icons/icon-192.png" alt="" width={44} height={44} style={{ borderRadius: 12 }} />
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          <strong style={{ display: 'block', fontSize: 14.5 }}>ثبّت الموقع على شاشتك</strong>
          <span className="note">
            {iosHint ? 'من سفاري: زرار المشاركة ⤴ ثم «إضافة إلى الشاشة الرئيسية».' : 'وصول أسرع من غير ما تفتح المتصفح كل مرة.'}
          </span>
        </div>
        {evt && <button className="btn coral" type="button" onClick={install} style={{ width: 'auto' }}>تثبيت</button>}
        <button className="btn ghost" type="button" onClick={dismiss} style={{ width: 'auto' }}>مش دلوقتي</button>
      </div>
    </section>
  );
}
