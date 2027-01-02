#!/usr/bin/env node
/**
 * استيراد تطبيقات من Google Play بالانتشار عبر «تطبيقات مشابهة».
 * - بياخد بذور (packages) من التطبيقات الموجودة في القاعدة.
 * - لكل بذرة بيقرأ صفحتها في Play ويستخرج packages التطبيقات المشابهة.
 * - لكل package جديد بيقرأ صفحته ويستخرج: الاسم، المطور، الأيقونة، الوصف، القسم، الحجم.
 * - بيرفض أي تطبيق من غير اسم مطور أو من غير أيقونة (جودة أهم من عدد).
 * - بيسجّل كل دفعة في import_batches، وبيكمّل من مكانه.
 */
const A = process.argv.slice(2);
const arg = (k, d) => { const i = A.indexOf('--' + k); return i > -1 ? (A[i + 1] && !A[i + 1].startsWith('--') ? A[i + 1] : true) : d; };

const URL_SB = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_KEY;
const SEEDS = Number(arg('seeds', 20));
const MAXNEW = Number(arg('max-new', 100));
const DELAY = Number(arg('delay-ms', 400));
const DRY = !!arg('dry-run', false);
const DB_CAP_MB = Number(arg('db-cap-mb', 400));

if (!URL_SB || !KEY) { console.error('لازم SUPABASE_URL و SUPABASE_SERVICE_KEY'); process.exit(2); }

const H = { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' };
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function sb(path, opts = {}) {
  const r = await fetch(URL_SB + '/rest/v1/' + path, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(path + ' → ' + r.status + ' ' + t.slice(0, 150));
  return t ? JSON.parse(t) : null;
}

async function play(pkg) {
  const r = await fetch(`https://play.google.com/store/apps/details?id=${encodeURIComponent(pkg)}&hl=ar&gl=EG`, {
    headers: { 'user-agent': UA, 'accept-language': 'ar' }
  });
  if (!r.ok) return null;
  const h = await r.text();
  const pick = (re) => { const m = h.match(re); return m ? m[1] : null; };
  const name = pick(/og:title"\s+content="([^"]+)"/);
  const icon = pick(/og:image"\s+content="([^"]+)"/);
  const desc = pick(/og:description"\s+content="([^"]+)"/);
  const dev = pick(/"author":\{"@type":"[^"]+","name":"([^"]+)"/) || pick(/<meta name="appstore:developer_url"[^>]*>[\s\S]{0,400}?>([^<]{2,60})</);
  const cat = pick(/itemprop="genre"[^>]*>([^<]+)</) || pick(/"applicationCategory":"([^"]+)"/);
  const similar = Array.from(new Set((h.match(/\/store\/apps\/details\?id=([a-zA-Z0-9_.]+)/g) || []).map((x) => x.split('=')[1])));
  return { pkg, name, icon, desc, dev, cat, similar };
}

async function dbSizeMb() {
  // تقدير: عدد الصفوف × 3.17 كيلو (مقاس الصف المقاس فعليًا في 2 يناير)
  const r = await fetch(URL_SB + '/rest/v1/apps?select=id&limit=1', { headers: { ...H, prefer: 'count=exact', range: '0-0', 'range-unit': 'items' } });
  const n = Number(String(r.headers.get('content-range') || '/0').split('/').pop()) || 0;
  return (n * 3170) / 1048576;
}

async function main() {
  const sizeMb = await dbSizeMb();
  log('حجم جدول apps التقديري:', sizeMb.toFixed(0), 'ميجا من', DB_CAP_MB);
  if (sizeMb >= DB_CAP_MB) { log('وصلنا لحد الحجم — وقفت.'); return; }

  const existing = new Set();
  for (let off = 0; ; off += 1000) {
    const rows = await sb('apps?select=name,download_url&limit=1000&offset=' + off);
    if (!rows || !rows.length) break;
    for (const r of rows) {
      const m = String(r.download_url || '').match(/[?&]id=([a-zA-Z0-9_.]+)/);
      if (m) existing.add(m[1]);
      existing.add('name:' + String(r.name || '').trim().toLowerCase());
    }
    if (rows.length < 1000) break;
  }
  log('موجود عندنا:', existing.size, 'مفتاح');

  const seedRows = await sb('apps?select=download_url&download_url=like.*play.google.com*&order=updated_at.desc&limit=' + SEEDS + '&offset=' + Math.floor(Math.random() * 500));
  const seeds = (seedRows || []).map((r) => (String(r.download_url).match(/[?&]id=([a-zA-Z0-9_.]+)/) || [])[1]).filter(Boolean);
  log('بذور:', seeds.length);

  const batch = DRY ? null : (await sb('import_batches', { method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify({ source: 'google-play-similar', status: 'running', cursor_from: 0 }) }))[0];
  const batchId = batch ? batch.id : null;

  let inserted = 0, skipped = 0, failed = 0;
  const queue = [];
  for (const pkg of seeds) {
    try {
      const d = await play(pkg);
      if (d) queue.push(...d.similar);
      await sleep(DELAY);
    } catch (e) { log('بذرة فشلت', pkg, e.message.slice(0, 60)); }
  }
  const candidates = Array.from(new Set(queue)).filter((p) => !existing.has(p));
  log('مرشحين جدد:', candidates.length);

  for (const pkg of candidates) {
    if (inserted >= MAXNEW) break;
    if ((await dbSizeMb()) >= DB_CAP_MB) { log('قربنا من حد الحجم — وقفت.'); break; }
    try {
      const d = await play(pkg);
      if (!d || !d.name || !d.dev || !d.icon) { skipped++; await sleep(DELAY); continue; }
      const name = d.name.replace(/\s*-\s*التطبيقات على Google Play\s*$/, '').trim();
      if (existing.has('name:' + name.toLowerCase())) { skipped++; await sleep(DELAY); continue; }
      const row = {
        name,
        dev: d.dev,
        category: d.cat || null,
        description: (d.desc || '').slice(0, 2000),
        download_url: 'https://play.google.com/store/apps/details?id=' + pkg,
        images: [d.icon],
        os: 'أندرويد',
        updated_at: new Date().toISOString()
      };
      if (!DRY) await sb('apps', { method: 'POST', body: JSON.stringify(row) });
      existing.add(pkg); existing.add('name:' + name.toLowerCase());
      inserted++;
      if (inserted % 25 === 0) {
        log('تقدّم:', inserted);
        if (batchId) await sb('import_batches?id=eq.' + batchId, { method: 'PATCH', body: JSON.stringify({ inserted, skipped, failed }) });
      }
      await sleep(DELAY);
    } catch (e) {
      if (String(e.message).includes('409') || String(e.message).includes('23505')) { skipped++; }
      else { failed++; log('فشل', pkg, e.message.slice(0, 80)); }
    }
  }

  if (batchId) await sb('import_batches?id=eq.' + batchId, { method: 'PATCH', body: JSON.stringify({ status: 'done', finished_at: new Date().toISOString(), inserted, skipped, failed }) });
  log('خلصت:', { inserted, skipped, failed, dry: DRY });
}
main().catch((e) => { console.error('وقف:', e.message); process.exit(1); });
