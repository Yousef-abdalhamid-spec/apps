#!/usr/bin/env node
/**
 * تنظيف الأيقونات الفارغة: أي تطبيق أيقونته صورة صغيرة (أقل من 2.5 كيلو) بتتحول لـnull
 * عشان الواجهة تعرض حرف الاسم بدل مربع فاضي.
 * resumable: بيحفظ آخر id اتعالج في import_batches (source='icon-clean').
 */
const URL_SB = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_KEY;
const A = process.argv.slice(2);
const arg = (k, d) => { const i = A.indexOf('--' + k); return i > -1 ? (A[i + 1] && !A[i + 1].startsWith('--') ? A[i + 1] : true) : d; };
const BATCH = Number(arg('batch', 3000));
const MIN_BYTES = Number(arg('min-bytes', 2500)); // مهجور: الحجم مش مقياس للفراغ
const DRY = !!arg('dry-run', false);
const CONC = Number(arg('concurrency', 24));
const MODE = arg('mode', 'v2'); // v2: apps.icon_path | v1: apps.images[]
if (!URL_SB || !KEY) { console.error('لازم SUPABASE_URL و SUPABASE_SERVICE_KEY'); process.exit(2); }
const H = { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const sb = async (path, opts = {}) => {
  const r = await fetch(URL_SB + '/rest/v1/' + path, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(path + ' → ' + r.status + ' ' + t.slice(0, 120));
  return t ? JSON.parse(t) : null;
};

async function main() {
  const last = await sb(`import_batches?select=cursor_to&source=eq.icon-clean-${MODE}&status=eq.done&order=started_at.desc&limit=1`);
  const cursor = last && last[0] && last[0].cursor_to != null ? Number(last[0].cursor_to) : 0;
  log('نقطة الاستكمال:', cursor);

  const batch = DRY ? null : (await sb('import_batches', { method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify({ source: 'icon-clean-' + MODE, status: 'running', cursor_from: cursor }) }))[0];
  const batchId = batch ? batch.id : null;

  const sel = MODE === 'v1' ? 'id,name,images' : 'id,name,icon_path';
  const cond = MODE === 'v1' ? 'images=neq.{}' : 'icon_path=not.is.null';
  const rows = await sb(`apps?select=${sel}&id=gt.${cursor}&${cond}&order=id.asc&limit=${BATCH}`);
  log('هيتفحص:', rows.length);
  if (!rows.length) {
    if (batchId) await sb('import_batches?id=eq.' + batchId, { method: 'PATCH', body: JSON.stringify({ status: 'done', finished_at: new Date().toISOString(), inserted: 0, skipped: 0, failed: 0, cursor_to: cursor, note: 'لا مزيد' }) });
    return;
  }

  let small = [], big = 0, err = 0, idx = 0, maxId = cursor;
  const worker = async () => {
    while (idx < rows.length) {
      const r = rows[idx++];
      maxId = Math.max(maxId, r.id);
      try {
        const src = MODE === 'v1' ? (Array.isArray(r.images) ? r.images[0] : null) : r.icon_path;
        if (!src) { err++; continue; }
        const res = await fetch(src, { method: 'GET', headers: { range: 'bytes=0-0', 'user-agent': 'icon-check/1.0' } });
        const len = Number(res.headers.get('content-range')?.split('/')?.pop() || res.headers.get('content-length') || 0);
        await res.arrayBuffer().catch(() => {});
        if (!res.ok && res.status !== 206) { err++; continue; }
        if (len > 0 && len < MIN_BYTES) small.push(r.id);
        else big++;
      } catch { err++; }
    }
  };
  await Promise.all(Array.from({ length: CONC }, worker));

  let cleaned = 0;
  for (let i = 0; i < small.length; i += 200) {
    const chunk = small.slice(i, i + 200);
    if (DRY) { cleaned += chunk.length; continue; }
    const patch = MODE === 'v1' ? { images: [] } : { icon_path: null };
    await sb('apps?id=in.(' + chunk.join(',') + ')', { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify(patch) });
    cleaned += chunk.length;
  }

  if (batchId) await sb('import_batches?id=eq.' + batchId, { method: 'PATCH', body: JSON.stringify({ status: 'done', finished_at: new Date().toISOString(), inserted: cleaned, skipped: big, failed: err, cursor_to: maxId, note: `فحص ${rows.length}، أيقونات سليمة ${big}` }) });
  log('خلصت:', { scanned: rows.length, cleaned, ok: big, err, cursor_to: maxId, dry: DRY });
}
main().catch((e) => { console.error('وقف:', e.message); process.exit(1); });
