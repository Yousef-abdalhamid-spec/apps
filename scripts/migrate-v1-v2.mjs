#!/usr/bin/env node
/**
 * نقل تطبيقات v1 → v2 (مرة واحدة، resumable).
 * بيقرأ من مشروع v1 بـservice key وبيعمل insert في v2 بدفعات، مع slug فريد وربط القسم بالـid.
 */
const V1 = process.env.V1_URL, K1 = process.env.V1_KEY;
const V2 = process.env.V2_URL, K2 = process.env.V2_KEY;
const BATCH = Number(process.env.BATCH || 300);
const LIMIT = Number(process.env.LIMIT || 100000);
const START = Number(process.env.START || 0);
if (!V1 || !K1 || !V2 || !K2) { console.error('لازم V1_URL/V1_KEY/V2_URL/V2_KEY'); process.exit(2); }

const H1 = { apikey: K1, authorization: 'Bearer ' + K1 };
const H2 = { apikey: K2, authorization: 'Bearer ' + K2, 'content-type': 'application/json' };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const slugify = (s) => String(s || '').trim().toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'app';

async function cats() {
  const r = await fetch(`${V2}/rest/v1/categories?select=id,name&limit=1000`, { headers: H2 });
  const rows = await r.json();
  const byName = new Map();
  for (const c of rows) byName.set(c.name, c.id);
  return byName;
}

async function main() {
  const catMap = await cats();
  log('أقسام v2:', catMap.size);

  const seen = new Set();
  const r0 = await fetch(`${V2}/rest/v1/apps?select=slug&limit=100000`, { headers: H2 });
  for (const r of await r0.json()) seen.add(r.slug);
  log('موجود في v2:', seen.size);

  let inserted = 0, failed = 0, scanned = 0;
  for (let off = START; off < START + LIMIT; off += BATCH) {
    const r = await fetch(`${V1}/rest/v1/apps?select=id,name,dev,category,description,size_mb,version,download_url,images,rating,created_at,updated_at,hidden&hidden=eq.false&order=id.asc&limit=${BATCH}&offset=${off}`, { headers: H1 });
    if (!r.ok) throw new Error('v1 read ' + r.status + ' ' + (await r.text()).slice(0, 120));
    const rows = await r.json();
    if (!rows.length) break;
    scanned += rows.length;
    const payload = [];
    for (const a of rows) {
      const base = slugify(a.name);
      let slug = `${a.id}-${base}`;
      if (seen.has(slug)) continue;
      seen.add(slug);
      const play = String(a.download_url || '').match(/^https:\/\/play\.google\.com\/store\/apps\/details\?id=[a-zA-Z0-9_.]+/);
      const icon = Array.isArray(a.images) && a.images[0] && /^https:\/\//.test(a.images[0]) ? a.images[0] : null;
      payload.push({
        name: a.name || 'تطبيق',
        slug,
        developer: a.dev || null,
        category_id: catMap.get(a.category) ?? null,
        description: (a.description || '').slice(0, 4000),
        version: a.version || null,
        size_mb: a.size_mb || null,
        icon_path: icon,
        play_url: play ? play[0] : null,
        official_url: !play && /^https:\/\//.test(String(a.download_url || '')) ? String(a.download_url).slice(0, 400) : null,
        status: 'published',
        rating: Number(a.rating) || 0,
        created_at: a.created_at || new Date().toISOString()
      });
    }
    if (payload.length) {
      const ir = await fetch(`${V2}/rest/v1/apps`, { method: 'POST', headers: { ...H2, prefer: 'return=minimal' }, body: JSON.stringify(payload) });
      if (!ir.ok) {
        const t = await ir.text();
        failed += payload.length;
        log('دفعة فشلت', ir.status, t.slice(0, 150));
      } else inserted += payload.length;
    }
    if (scanned % 1500 === 0) log('تقدّم: مقروء', scanned, 'مدخل', inserted, 'فشل', failed);
  }
  log('خلصت:', { scanned, inserted, failed });
}
main().catch((e) => { console.error('وقف:', e.message); process.exit(1); });
