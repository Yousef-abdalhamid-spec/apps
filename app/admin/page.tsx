import { redirect } from 'next/navigation';
import { createClient, isConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (!isConfigured()) {
    return <main className="wrap"><div className="msg">Supabase غير مربوط بعد.</div></main>;
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: admin } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!admin) {
    return <main className="wrap"><div className="msg">هذه الصفحة للمدراء فقط.</div></main>;
  }

  const { data: pending } = await supabase
    .from('requests')
    .select('id,app_name,play_url,file_path,note,created_at')
    .eq('status', 'new')
    .order('created_at', { ascending: true })
    .limit(50);

  return (
    <main className="wrap">
      <h2 style={{ fontFamily: 'Cairo, sans-serif', color: 'var(--green)' }}>طلبات بانتظار المراجعة</h2>
      {(!pending || pending.length === 0) && <div className="msg ok">لا توجد طلبات جديدة.</div>}
      <div style={{ display: 'grid', gap: 10 }}>
        {(pending ?? []).map((r) => (
          <div className="card" key={r.id}>
            <h3>{r.app_name}</h3>
            <span className="meta">{r.play_url || r.file_path || '—'}</span>
            <form action={`/api/admin/requests/${r.id}`} method="post" style={{ display: 'flex', gap: 8 }}>
              <button className="btn" name="action" value="accept">قبول</button>
              <button className="btn ghost" name="action" value="reject">رفض</button>
            </form>
          </div>
        ))}
      </div>
    </main>
  );
}
