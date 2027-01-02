'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type Fav = { app_id: string; apps: { name: string; slug: string; icon_path: string | null } | null };

export default function AccountPage() {
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [joined, setJoined] = useState('');
  const [favs, setFavs] = useState<Fav[]>([]);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { window.location.href = '/login'; return; }
      setEmail(user.email || '');
      setJoined((user.created_at || '').slice(0, 10));
      const { data: prof } = await supabase.from('profiles').select('display_name').eq('id', user.id).maybeSingle();
      setName(prof?.display_name || (user.user_metadata?.display_name as string) || '');
      const { data: f } = await supabase
        .from('favorites')
        .select('app_id, apps(name, slug, icon_path)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);
      setFavs((f as unknown as Fav[]) || []);
      setLoading(false);
    })();
  }, []);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = '/';
  }

  async function removeFav(appId: string) {
    const supabase = createClient();
    await supabase.from('favorites').delete().eq('app_id', appId);
    setFavs((x) => x.filter((f) => f.app_id !== appId));
  }

  async function deleteAccount() {
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const { error } = await supabase.rpc('delete_my_account');
    setBusy(false);
    if (error) { setMsg({ t: 'تعذّر حذف الحساب: ' + error.message, ok: false }); return; }
    await supabase.auth.signOut();
    window.location.href = '/';
  }

  if (loading) return <main className="wrap"><div className="panel"><p className="note">جارٍ التحميل...</p></div></main>;

  return (
    <main className="wrap">
      <div className="panel">
        <h2>حسابي</h2>
        <div style={{ fontSize: 14, lineHeight: 2 }}>
          <div><span style={{ color: 'var(--muted)' }}>الاسم: </span>{name || '—'}</div>
          <div><span style={{ color: 'var(--muted)' }}>البريد: </span><span dir="ltr">{email}</span></div>
          <div><span style={{ color: 'var(--muted)' }}>عضو من: </span>{joined || '—'}</div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          <button className="btn ghost" type="button" onClick={signOut}>تسجيل الخروج</button>
          <button className="btn ghost" type="button" onClick={() => setConfirmDel((v) => !v)}>
            {confirmDel ? 'إلغاء' : 'حذف الحساب'}
          </button>
        </div>
        {confirmDel && (
          <div className="msg" style={{ marginTop: 12 }}>
            حذف الحساب نهائي ومش ممكن الرجوع فيه، وهيتشال معاه المفضلة والتقييمات.
            <div style={{ marginTop: 10 }}>
              <button className="btn" style={{ background: '#B3261E' }} type="button" onClick={deleteAccount} disabled={busy}>
                {busy ? 'جارٍ الحذف...' : 'أيوه، احذف حسابي'}
              </button>
            </div>
          </div>
        )}
        {msg && <div className="msg">{msg.t}</div>}
      </div>

      <section className="section">
        <div className="sechead"><h2>المفضلة</h2></div>
        {favs.length === 0 ? (
          <p className="note">مفيش تطبيقات في المفضلة لحد دلوقتي.</p>
        ) : (
          <div className="rows">
            {favs.map((f) => (
              <div className="rowcard" key={f.app_id}>
                <img className="ic" src={f.apps?.icon_path || '/icon.png'} alt="" loading="lazy" />
                <div className="tx">
                  <a className="nm" href={`/app/${f.apps?.slug || ''}`}>{f.apps?.name || 'تطبيق'}</a>
                </div>
                <button className="btn ghost" type="button" onClick={() => removeFav(f.app_id)}>شيل</button>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
