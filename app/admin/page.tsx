import { redirect } from 'next/navigation';
import { createClient, isConfigured } from '@/lib/supabase/server';
import {
  setAppStatus, toggleFeatured, deleteApp, saveApp,
  saveCategory, deleteCategory, setRequestStatus,
  deleteSubscriber, addAdmin, removeAdmin, saveSetting
} from './actions';

export const dynamic = 'force-dynamic';

const TABS = [
  ['apps', 'التطبيقات'],
  ['categories', 'الأقسام'],
  ['requests', 'الطلبات'],
  ['subscribers', 'المشتركون'],
  ['admins', 'الأدمنة'],
  ['settings', 'الإعدادات']
] as const;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  if (!isConfigured()) return <main className="wrap"><div className="msg">Supabase غير مربوط بعد.</div></main>;
  const sp = await searchParams;
  const tab = (sp.tab || 'apps') as typeof TABS[number][0];
  const q = (sp.q || '').trim();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: admin } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!admin) return <main className="wrap"><div className="msg">هذه الصفحة للمدراء فقط.</div></main>;

  let rows: Record<string, unknown>[] = [];
  if (tab === 'apps') {
    let rq = supabase.from('apps').select('id,name,slug,developer,status,featured,play_url,size_mb,description,downloads,created_at').order('id', { ascending: false }).limit(50);
    if (q) rq = rq.or(`name.ilike.%${q}%,slug.ilike.%${q}%`);
    rows = (await rq).data ?? [];
  } else if (tab === 'categories') {
    rows = (await supabase.from('categories').select('id,name,slug,enabled,sort').order('sort')).data ?? [];
  } else if (tab === 'requests') {
    rows = (await supabase.from('requests').select('id,app_name,play_url,file_path,note,status,created_at').order('created_at', { ascending: false }).limit(50)).data ?? [];
  } else if (tab === 'subscribers') {
    rows = (await supabase.from('subscribers').select('id,email,created_at').order('created_at', { ascending: false }).limit(100)).data ?? [];
  } else if (tab === 'admins') {
    rows = (await supabase.from('admins').select('user_id,created_at')).data ?? [];
  } else {
    rows = (await supabase.from('settings').select('key,value,updated_at').order('key')).data ?? [];
  }

  return (
    <main className="wrap">
      <h1 style={{ fontFamily: 'Cairo, sans-serif', color: 'var(--green)' }}>لوحة المطور</h1>
      <nav style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
        {TABS.map(([k, label]) => (
          <a key={k} className={k === tab ? 'btn' : 'btn ghost'} href={`/admin?tab=${k}`}>{label}</a>
        ))}
      </nav>

      {tab === 'apps' && (
        <>
          <form method="get" action="/admin" style={{ display: 'flex', gap: 8, margin: '12px 0' }}>
            <input type="hidden" name="tab" value="apps" />
            <input name="q" defaultValue={q} placeholder="ابحث بالاسم أو الـslug" />
            <button className="btn" type="submit">بحث</button>
          </form>
          <p className="note">{rows.length} صف (آخر 50)</p>
          <div style={{ display: 'grid', gap: 10 }}>
            {rows.map((a) => (
              <div className="card" key={String(a.id)}>
                <form action={saveApp} style={{ display: 'grid', gap: 6 }}>
                  <input type="hidden" name="id" value={String(a.id)} />
                  <input name="name" defaultValue={String(a.name)} aria-label="الاسم" />
                  <input name="developer" defaultValue={String(a.developer ?? '')} aria-label="المطور" />
                  <input name="play_url" defaultValue={String(a.play_url ?? '')} dir="ltr" aria-label="رابط بلاي" />
                  <input name="size_mb" defaultValue={String(a.size_mb ?? '')} dir="ltr" aria-label="الحجم" />
                  <textarea name="description" defaultValue={String(a.description ?? '')} rows={2} aria-label="الوصف" />
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button className="btn" type="submit">حفظ</button>
                    <span className="meta">الحالة: {String(a.status)}</span>
                  </div>
                </form>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                  <form action={setAppStatus}><input type="hidden" name="id" value={String(a.id)} /><input type="hidden" name="status" value="published" /><button className="btn ghost">نشر</button></form>
                  <form action={setAppStatus}><input type="hidden" name="id" value={String(a.id)} /><input type="hidden" name="status" value="hidden" /><button className="btn ghost">إخفاء</button></form>
                  <form action={toggleFeatured}><input type="hidden" name="id" value={String(a.id)} /><input type="hidden" name="featured" value={String(a.featured)} /><button className="btn ghost">{a.featured ? 'إزالة من المميز' : 'تمييز'}</button></form>
                  <form action={deleteApp}><input type="hidden" name="id" value={String(a.id)} /><button className="btn ghost">حذف</button></form>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'categories' && (
        <>
          <form action={saveCategory} className="card" style={{ display: 'grid', gap: 6 }}>
            <input name="name" placeholder="اسم القسم" required />
            <input name="slug" placeholder="slug" dir="ltr" required />
            <input name="sort" placeholder="الترتيب" dir="ltr" defaultValue="0" />
            <button className="btn" type="submit">إضافة قسم</button>
          </form>
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            {rows.map((c) => (
              <div className="card" key={String(c.id)}>
                <form action={saveCategory} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input type="hidden" name="id" value={String(c.id)} />
                  <input name="name" defaultValue={String(c.name)} aria-label="الاسم" />
                  <input name="slug" defaultValue={String(c.slug)} dir="ltr" aria-label="slug" />
                  <label className="meta"><input type="checkbox" name="enabled" defaultChecked={Boolean(c.enabled)} /> مفعّل</label>
                  <button className="btn" type="submit">حفظ</button>
                </form>
                <form action={deleteCategory}><input type="hidden" name="id" value={String(c.id)} /><button className="btn ghost">حذف</button></form>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'requests' && (
        <div style={{ display: 'grid', gap: 8 }}>
          {rows.length === 0 && <div className="msg ok">لا توجد طلبات.</div>}
          {rows.map((r) => (
            <div className="card" key={String(r.id)}>
              <h3>{String(r.app_name)}</h3>
              <span className="meta" dir="ltr">{String(r.play_url || r.file_path || '—')}</span>
              <span className="meta">الحالة: {String(r.status)}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <form action={setRequestStatus}><input type="hidden" name="id" value={String(r.id)} /><input type="hidden" name="status" value="accepted" /><button className="btn">قبول</button></form>
                <form action={setRequestStatus}><input type="hidden" name="id" value={String(r.id)} /><input type="hidden" name="status" value="rejected" /><button className="btn ghost">رفض</button></form>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'subscribers' && (
        <div style={{ display: 'grid', gap: 8 }}>
          {rows.length === 0 && <div className="msg ok">لا يوجد مشتركون.</div>}
          {rows.map((s) => (
            <div className="card" key={String(s.id)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <span dir="ltr">{String(s.email)}</span>
              <form action={deleteSubscriber}><input type="hidden" name="id" value={String(s.id)} /><button className="btn ghost">حذف</button></form>
            </div>
          ))}
        </div>
      )}

      {tab === 'admins' && (
        <>
          <form action={addAdmin} className="card" style={{ display: 'flex', gap: 6 }}>
            <input name="email" type="email" placeholder="بريد المستخدم" dir="ltr" required />
            <button className="btn" type="submit">إضافة أدمن</button>
          </form>
          <p className="note">الإضافة بتشتغل للمستخدمين اللي عندهم حساب بالفعل على الموقع.</p>
          <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
            {rows.map((a) => (
              <div className="card" key={String(a.user_id)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <span dir="ltr" className="meta">{String(a.user_id)}</span>
                <form action={removeAdmin}><input type="hidden" name="user_id" value={String(a.user_id)} /><button className="btn ghost">إزالة</button></form>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'settings' && (
        <div style={{ display: 'grid', gap: 8 }}>
          {rows.map((s) => (
            <form action={saveSetting} className="card" key={String(s.key)} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="hidden" name="key" value={String(s.key)} />
              <span dir="ltr" className="meta" style={{ minWidth: 120 }}>{String(s.key)}</span>
              <input name="value" defaultValue={String(s.value)} aria-label="القيمة" />
              <button className="btn" type="submit">حفظ</button>
            </form>
          ))}
          <form action={saveSetting} className="card" style={{ display: 'flex', gap: 6 }}>
            <input name="key" placeholder="مفتاح جديد" dir="ltr" required />
            <input name="value" placeholder="القيمة" />
            <button className="btn ghost" type="submit">إضافة</button>
          </form>
        </div>
      )}
    </main>
  );
}
