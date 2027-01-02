'use client';
import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type Review = { id: number; rating: number; body: string | null; created_at: string; user_id: string; profiles?: { display_name: string | null } | null };

function Stars({ value, onPick, size = 22 }: { value: number; onPick?: (n: number) => void; size?: number }) {
  return (
    <div style={{ display: 'flex', gap: 4, direction: 'ltr' }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} نجوم`}
          onClick={onPick ? () => onPick(n) : undefined}
          style={{
            background: 'none', border: 0, padding: 0, cursor: onPick ? 'pointer' : 'default',
            fontSize: size, lineHeight: 1, color: n <= value ? '#F2A93B' : '#D9D2C4',
          }}
        >★</button>
      ))}
    </div>
  );
}

export default function Reviews({ appId, initialRating }: { appId: number; initialRating: number }) {
  const [rows, setRows] = useState<Review[]>([]);
  const [mine, setMine] = useState<Review | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [avg, setAvg] = useState(initialRating || 0);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    setUserId(user?.id ?? null);
    const { data } = await supabase
      .from('reviews')
      .select('id, rating, body, created_at, user_id, profiles(display_name)')
      .eq('app_id', appId)
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(30);
    const list = (data as unknown as Review[]) || [];
    setRows(list);
    if (list.length) setAvg(Math.round((list.reduce((s, r) => s + r.rating, 0) / list.length) * 10) / 10);
    if (user) {
      const { data: m } = await supabase.from('reviews').select('id, rating, body, created_at, user_id')
        .eq('app_id', appId).eq('user_id', user.id).maybeSingle();
      setMine((m as Review) || null);
      if (m) { setRating(m.rating); setBody(m.body || ''); }
    }
    setLoaded(true);
  }, [appId]);

  useEffect(() => { load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) { window.location.href = '/login'; return; }
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const payload = { app_id: appId, user_id: userId, rating, body: body.trim().slice(0, 1000) };
    const { error } = mine
      ? await supabase.from('reviews').update({ rating: payload.rating, body: payload.body, status: 'pending' }).eq('id', mine.id)
      : await supabase.from('reviews').insert(payload);
    setBusy(false);
    if (error) { setMsg({ t: 'تعذّر إرسال التقييم: ' + error.message, ok: false }); return; }
    setMsg({ t: 'وصلنا تقييمك، هيظهر بعد المراجعة.', ok: true });
    load();
  }

  const count = rows.length;

  return (
    <section className="section">
      <div className="sechead">
        <h2>التقييمات</h2>
        <span className="note" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Stars value={Math.round(avg)} size={15} />
          {avg ? `${avg} من 5` : 'لسه مفيش تقييم'} · {count} تقييم
        </span>
      </div>

      <form onSubmit={submit} style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 18, padding: 14, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>تقييمك:</span>
          <Stars value={rating} onPick={setRating} />
        </div>
        <label htmlFor="revbody" style={{ display: 'block', fontSize: 13, margin: '10px 0 4px', color: 'var(--muted)' }}>رأيك (اختياري)</label>
        <textarea id="revbody" value={body} onChange={(e) => setBody(e.target.value)} rows={3} maxLength={1000}
                  style={{ width: '100%', padding: 11, border: '1px solid var(--line)', borderRadius: 12, font: 'inherit', background: '#fff', resize: 'vertical' }} />
        <div style={{ marginTop: 10 }}>
          <button className="btn coral" type="submit" disabled={busy}>{busy ? 'جارٍ...' : mine ? 'حدّث تقييمك' : 'ابعت التقييم'}</button>
          {!userId && <span className="note" style={{ marginInlineStart: 10 }}>لازم تسجّل دخول الأول.</span>}
        </div>
        {msg && <div className={msg.ok ? 'msg ok' : 'msg'}>{msg.t}</div>}
      </form>

      {!loaded ? (
        <p className="note">جارٍ التحميل...</p>
      ) : rows.length === 0 ? (
        <p className="note">مفيش تقييمات منشورة للتطبيق ده لحد دلوقتي.</p>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {rows.map((r) => (
            <div key={r.id} style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 13.5 }}>{r.profiles?.display_name || 'مستخدم'}</strong>
                <Stars value={r.rating} size={14} />
              </div>
              {r.body && <p style={{ margin: '6px 0 0', fontSize: 13.5, lineHeight: 1.8 }}>{r.body}</p>}
              <div className="note" style={{ marginTop: 4 }}>{r.created_at.slice(0, 10)}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
