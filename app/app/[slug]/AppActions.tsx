'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function AppActions({ appId, name, slug }: { appId: number; name: string; slug: string }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [fav, setFav] = useState(false);
  const [dark, setDark] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    try { setDark(document.documentElement.classList.contains('dark')); } catch { /* ignore */ }
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id ?? null);
      if (user) {
        const { data } = await supabase.from('favorites').select('app_id').eq('app_id', appId).eq('user_id', user.id).maybeSingle();
        setFav(!!data);
      }
    })();
  }, [appId]);

  async function toggleFav() {
    if (!userId) { window.location.href = '/login'; return; }
    const supabase = createClient();
    if (fav) {
      await supabase.from('favorites').delete().eq('app_id', appId).eq('user_id', userId);
      setFav(false); setMsg('اتشال من المفضلة');
    } else {
      const { error } = await supabase.from('favorites').insert({ app_id: appId, user_id: userId });
      if (error) { setMsg('تعذّر الحفظ، جرّب تاني'); return; }
      setFav(true); setMsg('اتضاف للمفضلة');
    }
    setTimeout(() => setMsg(null), 2500);
  }

  async function share() {
    const url = `${location.origin}/app/${slug}`;
    try {
      if (navigator.share) { await navigator.share({ title: name, url }); return; }
      await navigator.clipboard.writeText(url);
      setMsg('اتنسخ لينك التطبيق');
      setTimeout(() => setMsg(null), 2500);
    } catch { /* المستخدم قفل المشاركة */ }
  }

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* ignore */ }
  }

  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
      <button className={fav ? 'btn coral' : 'btn ghost'} type="button" onClick={toggleFav} style={{ width: 'auto' }}>
        {fav ? '♥ في المفضلة' : '♡ أضف للمفضلة'}
      </button>
      <button className="btn ghost" type="button" onClick={share} style={{ width: 'auto' }}>شارك التطبيق</button>
      <button className="btn ghost" type="button" onClick={toggleTheme} style={{ width: 'auto' }}>
        {dark ? '☀ الوضع الفاتح' : '☾ الوضع الليلي'}
      </button>
      <a className="btn ghost" href="/support" style={{ width: 'auto' }}>أبلغ عن مشكلة</a>
      {msg && <span className="note" style={{ color: 'var(--green)', fontWeight: 700 }}>{msg}</span>}
    </div>
  );
}
