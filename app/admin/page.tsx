import { redirect } from 'next/navigation';
import { createClient, isConfigured } from '@/lib/supabase/server';
import {
  setAppStatus, toggleFeatured, deleteApp, saveApp,
  saveCategory, deleteCategory, setRequestStatus,
  deleteSubscriber, addAdmin, removeAdmin, saveSetting, savePayments, setReviewStatus, saveContent, addContent, setUserBan
} from './actions';

export const dynamic = 'force-dynamic';

const TABS = [
  ['apps', 'التطبيقات'],
  ['categories', 'الأقسام'],
  ['requests', 'الطلبات'],
  ['subscribers', 'المشتركون'],
  ['admins', 'الأدمنة'],
  ['reviews', 'التقييمات'],
  ['content', 'المحتوى والألوان'],
  ['mine', 'تطبيقاتي'],
  ['accounts', 'الحسابات'],
  ['stats', 'الإحصائيات'],
  ['activity', 'سجل التعديلات'],
  ['payments', 'المدفوعات'],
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
  let purchases: Record<string, unknown>[] = [];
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
  } else if (tab === 'mine') {
    const { data: mine } = await supabase.from('apps').select('id,name,slug,status,downloads,rating,created_at').eq('owner_id', user.id).order('created_at', { ascending: false }).limit(100);
    rows = (mine as Record<string, unknown>[]) ?? [];
  } else if (tab === 'accounts') {
    let rq = supabase.from('profiles').select('id,display_name,email,banned,created_at').order('created_at', { ascending: false }).limit(100);
    if (q) rq = rq.or(`email.ilike.%${q}%,display_name.ilike.%${q}%`);
    rows = (await rq).data ?? [];
  } else if (tab === 'stats') {
    const since = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
    const { data: dl } = await supabase.from('download_daily').select('day,count,apps(name)').gte('day', since).limit(5000);
    rows = (dl as Record<string, unknown>[]) ?? [];
  } else if (tab === 'activity') {
    rows = (await supabase.from('admin_activity').select('id,actor,action,target,created_at').order('created_at', { ascending: false }).limit(100)).data ?? [];
  } else if (tab === 'content') {
    rows = (await supabase.from('site_content').select('id,page,key,label,kind,value,sort').order('page').order('sort')).data ?? [];
  } else if (tab === 'reviews') {
    rows = (await supabase.from('reviews').select('id,app_id,rating,body,status,created_at,apps(name,slug)').order('created_at', { ascending: false }).limit(60)).data ?? [];
  } else if (tab === 'payments') {
    rows = (await supabase.from('settings').select('key,value').in('key', ['payments_enabled', 'gumroad_url', 'support_price'])).data ?? [];
    const { data: pur } = await supabase.from('purchases').select('sale_id,product_name,email,price_cents,currency,refunded,created_at').order('created_at', { ascending: false }).limit(50);
    purchases = (pur as Record<string, unknown>[]) ?? [];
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

      {tab === 'mine' && (() => {
        const total = rows.reduce((s, r) => s + Number(r.downloads || 0), 0);
        const published = rows.filter((r) => String(r.status) === 'published').length;
        return (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="devstats" style={{ gap: 10 }}>
              <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 14, flex: 1, textAlign: 'center' }}>
                <strong style={{ display: 'block', fontSize: 20, color: 'var(--green)' }}>{rows.length}</strong><span className="note">تطبيق</span>
              </div>
              <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 14, flex: 1, textAlign: 'center' }}>
                <strong style={{ display: 'block', fontSize: 20, color: 'var(--green)' }}>{published}</strong><span className="note">منشور</span>
              </div>
              <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 14, flex: 1, textAlign: 'center' }}>
                <strong style={{ display: 'block', fontSize: 20, color: 'var(--green)' }}>{total}</strong><span className="note">تنزيل</span>
              </div>
            </div>
            {rows.length === 0 && <div className="msg ok">لسه مضفتش تطبيقات. <a href="/upload" style={{ fontWeight: 700 }}>أضف تطبيقك</a></div>}
            {rows.map((r) => (
              <div key={String(r.id)} style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                  <a href={`/app/${String(r.slug)}`} style={{ fontWeight: 700 }}>{String(r.name)}</a>
                  <div className="note">الحالة: {String(r.status)} · تنزيلات: {String(r.downloads)} · تقييم: {String(r.rating)}</div>
                </div>
                <a className="btn ghost" style={{ width: 'auto' }} href={`/admin?tab=apps&q=${encodeURIComponent(String(r.slug))}`}>إدارة</a>
              </div>
            ))}
          </div>
        );
      })()}

      {tab === 'accounts' && (
        <div style={{ display: 'grid', gap: 8 }}>
          <form method="get" action="/admin" style={{ display: 'flex', gap: 6 }}>
            <input type="hidden" name="tab" value="accounts" />
            <input name="q" defaultValue={q} placeholder="ابحث بالبريد أو الاسم" style={{ flex: '1 1 200px', padding: 10, border: '1px solid var(--line)', borderRadius: 10, font: 'inherit' }} />
            <button className="btn">بحث</button>
          </form>
          {rows.length === 0 && <div className="msg ok">لا توجد حسابات.</div>}
          {rows.map((r) => (
            <div key={String(r.id)} style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>{String(r.display_name || '—')} {r.banned ? <span className="badge" style={{ background: '#fde8e6', color: '#b3261e' }}>محظور</span> : null}</div>
                <div className="meta" dir="ltr">{String(r.email || r.id)}</div>
                <div className="note">عضو من {String(r.created_at).slice(0, 10)}</div>
              </div>
              <form action={setUserBan}>
                <input type="hidden" name="id" value={String(r.id)} />
                <input type="hidden" name="banned" value={r.banned ? 'false' : 'true'} />
                <button className="btn ghost" style={{ width: 'auto' }}>{r.banned ? 'فك الحظر' : 'حظر'}</button>
              </form>
            </div>
          ))}
        </div>
      )}

      {tab === 'stats' && (() => {
        const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
        const counts: Record<string, number> = {};
        const byApp: Record<string, number> = {};
        for (const r of rows) {
          const d = String(r.day).slice(0, 10);
          counts[d] = (counts[d] || 0) + Number(r.count || 0);
          const nm = ((r.apps as { name?: string } | null)?.name) || '—';
          byApp[nm] = (byApp[nm] || 0) + Number(r.count || 0);
        }
        const days: { iso: string; label: string; n: number }[] = [];
        for (let i = 6; i >= 0; i--) {
          const dt = new Date(Date.now() - i * 86400000);
          const iso = dt.toISOString().slice(0, 10);
          days.push({ iso, label: DAY_NAMES[dt.getUTCDay()], n: counts[iso] || 0 });
        }
        const total = days.reduce((s, d) => s + d.n, 0);
        const peak = Math.max(1, ...days.map((d) => d.n));
        const top = Object.entries(byApp).sort((a, b) => b[1] - a[1]).slice(0, 10);
        return (
          <div style={{ display: 'grid', gap: 14 }}>
            <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <h3 style={{ margin: 0 }}>تنزيلات آخر ٧ أيام: {total}</h3>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <a className="btn ghost" style={{ width: 'auto' }} href="/api/admin/export?type=downloads&days=30">تصدير التنزيلات CSV</a>
                  <a className="btn ghost" style={{ width: 'auto' }} href="/api/admin/export?type=apps">تصدير التطبيقات CSV</a>
                  <a className="btn ghost" style={{ width: 'auto' }} href="/api/admin/export?type=reviews">تصدير التقييمات CSV</a>
                </div>
              </div>

              <div style={{ marginTop: 18, position: 'relative' }}>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', pointerEvents: 'none' }}>
                  {[peak, Math.round(peak / 2), 0].map((v, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 11, color: 'var(--muted)', width: 26, textAlign: 'left' }}>{v}</span>
                      <span style={{ flex: 1, borderTop: '1px dashed var(--line)' }} />
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 170, paddingInlineStart: 34, position: 'relative' }}>
                  {days.map((d) => (
                    <div key={d.iso} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                      <span style={{ fontSize: 12, fontWeight: 800, color: d.n ? 'var(--green)' : 'var(--muted)', marginBottom: 4 }}>{d.n}</span>
                      <div title={`${d.label} ${d.iso}: ${d.n}`}
                           style={{ width: '70%', maxWidth: 46, height: `${Math.max(3, (d.n / peak) * 130)}px`, background: d.n ? 'var(--green)' : '#e7e0d2', borderRadius: '8px 8px 0 0' }} />
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, paddingInlineStart: 34, marginTop: 6, borderTop: '1px solid var(--line)', paddingTop: 6 }}>
                  {days.map((d) => (
                    <div key={d.iso} style={{ flex: 1, textAlign: 'center' }}>
                      <div style={{ fontSize: 12, fontWeight: 700 }}>{d.label}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--muted)' }} dir="ltr">{d.iso.slice(5)}</div>
                    </div>
                  ))}
                </div>
              </div>
              {total === 0 && <p className="note">مفيش تنزيلات مسجّلة في آخر ٧ أيام — الرسم بيبان فاضي لحد أول تحميل.</p>}
            </div>

            <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 14 }}>
              <h3 style={{ marginTop: 0 }}>أكثر التطبيقات تنزيلًا (٧ أيام)</h3>
              {top.length === 0 ? <p className="note">لا يوجد.</p> : (
                <div style={{ display: 'grid', gap: 8 }}>
                  {top.map(([name, n]) => (
                    <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ flex: '0 0 40%', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                      <span style={{ flex: 1, height: 10, background: '#eef1ec', borderRadius: 6 }}>
                        <span style={{ display: 'block', height: '100%', width: `${(n / top[0][1]) * 100}%`, background: 'var(--accent)', borderRadius: 6 }} />
                      </span>
                      <strong style={{ fontSize: 13, minWidth: 24, textAlign: 'left' }}>{n}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {tab === 'activity' && (
        <div style={{ display: 'grid', gap: 6 }}>
          {rows.length === 0 && <div className="msg ok">السجل فاضي لحد دلوقتي.</div>}
          {rows.map((r) => (
            <div key={String(r.id)} style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: 10, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <strong style={{ fontSize: 13 }}>{String(r.action)}</strong>
              <span className="meta" dir="ltr" style={{ flex: 1 }}>{String(r.target || '')}</span>
              <span className="note">{String(r.actor || '')} · {String(r.created_at).slice(0, 16).replace('T', ' ')}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'content' && (
        <>
          <div className="msg ok" style={{ marginBottom: 10 }}>أي تعديل هنا بيظهر على الموقع فورًا بعد الحفظ.</div>
          <div style={{ display: 'grid', gap: 8 }}>
            {rows.map((r) => (
              <form key={String(r.key)} action={saveContent}
                    style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 12, display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'right' }}>
                <input type="hidden" name="key" value={String(r.key)} />
                <span className="meta">{String(r.label || r.key)} <code dir="ltr" style={{ opacity: .6 }}>{String(r.key)}</code></span>
                {String(r.kind) === 'color' ? (
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <input type="color" name="value" defaultValue={String(r.value || '#000000')}
                           style={{ width: 56, height: 40, padding: 2, border: '1px solid var(--line)', borderRadius: 10, background: '#fff' }} />
                    <span className="meta" dir="ltr">{String(r.value)}</span>
                    <button className="btn" style={{ width: 'auto', flex: 'none', marginInlineStart: 'auto' }}>حفظ</button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input name="value" defaultValue={String(r.value || '')}
                           style={{ flex: '1 1 auto', width: 'auto', minWidth: 0, padding: 10, border: '1px solid var(--line)', borderRadius: 10, font: 'inherit', background: '#fff', textAlign: 'right' }} />
                    <button className="btn" style={{ width: 'auto', flex: 'none' }}>حفظ</button>
                  </div>
                )}
              </form>
            ))}
          </div>
          <form action={addContent} style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 12, marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'right' }}>
            <h3 style={{ margin: 0 }}>إضافة نص جديد</h3>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <input name="key" placeholder="المفتاح (إنجليزي)" dir="ltr" required style={{ flex: '1 1 160px', padding: 10, border: '1px solid var(--line)', borderRadius: 10, font: 'inherit' }} />
              <input name="label" placeholder="الوصف بالعربي" style={{ flex: '1 1 160px', padding: 10, border: '1px solid var(--line)', borderRadius: 10, font: 'inherit' }} />
              <select name="kind" style={{ padding: 10, border: '1px solid var(--line)', borderRadius: 10, font: 'inherit' }}>
                <option value="text">نص</option>
                <option value="color">لون</option>
              </select>
              <button className="btn" style={{ width: 'auto', flex: 'none' }}>إضافة</button>
            </div>
          </form>
        </>
      )}

      {tab === 'reviews' && (
        <div style={{ display: 'grid', gap: 8 }}>
          {rows.length === 0 && <div className="msg ok">لا توجد تقييمات.</div>}
          {rows.map((r) => {
            const app = r.apps as { name?: string; slug?: string } | null;
            return (
              <div className="card" key={String(r.id)}>
                <h3>{app?.name || 'تطبيق #' + String(r.app_id)} · {String(r.rating)}/5</h3>
                {r.body ? <span className="meta">{String(r.body).slice(0, 400)}</span> : null}
                <span className="meta">الحالة: {String(r.status)} · {String(r.created_at).slice(0, 10)}</span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <form action={setReviewStatus}><input type="hidden" name="id" value={String(r.id)} /><input type="hidden" name="status" value="published" /><button className="btn">نشر</button></form>
                  <form action={setReviewStatus}><input type="hidden" name="id" value={String(r.id)} /><input type="hidden" name="status" value="rejected" /><button className="btn ghost">رفض</button></form>
                  <form action={setReviewStatus}><input type="hidden" name="id" value={String(r.id)} /><input type="hidden" name="status" value="pending" /><button className="btn ghost">تعليق</button></form>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'payments' && (() => {
        const map = new Map(rows.map((r) => [String(r.key), String(r.value)]));
        const enabled = map.get('payments_enabled') === 'true';
        return (
          <>
            <form action={savePayments} className="card" style={{ display: 'grid', gap: 10 }}>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="checkbox" name="payments_enabled" defaultChecked={enabled} />
                <span>تفعيل المدفوعات (زرار «ادعم المطور»)</span>
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="meta">لينك منتج Gumroad</span>
                <input name="gumroad_url" dir="ltr" defaultValue={map.get('gumroad_url') || ''} placeholder="https://username.gumroad.com/l/support" />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="meta">السعر المعروض (اختياري)</span>
                <input name="support_price" dir="ltr" defaultValue={map.get('support_price') || ''} placeholder="مثال: 50 EGP" />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="meta">سر الـwebhook (اتركه فاضي عشان مايتغيرش)</span>
                <input name="gumroad_webhook_secret" dir="ltr" placeholder="••••••" />
              </label>
              <div><button className="btn" type="submit">حفظ إعدادات المدفوعات</button></div>
              <p className="note">
                لينك الـwebhook اللي تحطه في Gumroad:
                <code dir="ltr"> /api/gumroad/webhook?secret=السر </code>
              </p>
            </form>

            <h2 style={{ marginTop: 18 }}>آخر المشتريات</h2>
            {purchases.length === 0 ? (
              <p className="note">لا توجد مشتريات مسجّلة بعد.</p>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {purchases.map((p) => (
                  <div className="card" key={String(p.sale_id)} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                    <span dir="ltr" className="meta">{String(p.sale_id)}</span>
                    <span dir="ltr" className="meta">{String(p.email || '')}</span>
                    <span className="meta">{Number(p.price_cents || 0) / 100} {String(p.currency || 'usd').toUpperCase()}</span>
                    <span className="meta">{p.refunded ? 'مسترد' : 'مدفوع'}</span>
                    <span className="meta" dir="ltr">{String(p.created_at || '').slice(0, 16).replace('T', ' ')}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        );
      })()}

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
