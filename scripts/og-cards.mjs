#!/usr/bin/env node
/**
 * مولّد كروت المشاركة (og:image) للتطبيقات: PNG 600×315.
 * بياخد بيانات التطبيق من Supabase، يرسم كارت HTML بالعربي RTL، ويصوّره بـChrome headless.
 *
 * الاستخدام:
 *   SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node scripts/og-cards.mjs --ids 5,27509 --out /workspace/og-out
 *   ... --limit 1000 --order updated_at.desc
 */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const args = process.argv.slice(2);
const arg = (k, d) => {
  const i = args.indexOf('--' + k);
  return i > -1 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : d;
};
const URL = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_KEY;
const OUT = arg('out', '/workspace/og-out');
const IDS = arg('ids', '');
const LIMIT = Number(arg('limit', 5));
const ORDER = arg('order', 'updated_at.desc');
const ORIGIN = arg('origin', 'https://apps.matjaryousef.workers.dev');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const FROM_FILE = arg('from-file', '');
const UPLOAD = !!arg('upload', false);
const SKIP_EXISTING = !!arg('skip-existing', false);
const CF_TOKEN = process.env.CLOUDFLARE_API_TOKEN || '';
const CF_ACC = process.env.CLOUDFLARE_ACCOUNT_ID || '';
const BUCKET = process.env.R2_BUCKET || 'matjar-apk';
const OPTIMIZE = !!arg('optimize', false);
const WORKERS = Number(arg('workers', 4));
const START = Number(arg('start', 0));

if (!FROM_FILE && (!URL || !KEY)) { console.error('لازم SUPABASE_URL و SUPABASE_SERVICE_KEY أو --from-file'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });

const H = { apikey: KEY, authorization: 'Bearer ' + KEY };

/* ---------- R2 عبر Cloudflare API ---------- */
async function r2Keys(prefix) {
  const keys = new Set();
  let cursor = '';
  for (;;) {
    const url = `https://api.cloudflare.com/client/v4/accounts/${CF_ACC}/r2/buckets/${BUCKET}/objects?prefix=${encodeURIComponent(prefix)}&per_page=1000${cursor ? '&cursor=' + encodeURIComponent(cursor) : ''}`;
    const r = await fetch(url, { headers: { authorization: 'Bearer ' + CF_TOKEN } });
    if (!r.ok) throw new Error('r2 list ' + r.status + ' ' + (await r.text()).slice(0, 150));
    const d = await r.json();
    for (const o of d.result || []) keys.add(o.key);
    const info = d.result_info || {};
    if (!info.is_truncated) break;
    cursor = info.cursor;
  }
  return keys;
}
async function r2Put(key, buf) {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACC}/r2/buckets/${BUCKET}/objects/${key}`, {
    method: 'PUT',
    headers: { authorization: 'Bearer ' + CF_TOKEN, 'content-type': 'image/png' },
    body: buf
  });
  if (!r.ok) throw new Error('r2 put ' + key + ' → ' + r.status + ' ' + (await r.text()).slice(0, 150));
}
async function loadFromFile(file, limit) {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rows = (Array.isArray(raw) ? raw : []).filter((r) => r.hidden !== true);
  rows.sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
  const sel = rows.slice(START, START + limit);
  return sel.map((r) => ({
    id: r.id,
    name: r.name,
    dev: r.dev,
    category: r.category,
    images: (Array.isArray(r.images) ? r.images : []).map((u) => (u && u.startsWith('/') ? ORIGIN + u : u)),
    size_mb: r.size_mb,
    rating: r.rating
  }));
}
async function loadAppsFiltered(done, limit) {
  const out = [];
  const sel = 'id,name,dev,category,images,size_mb,rating';
  for (let off = 0; off < 60000 && out.length < limit; off += 1000) {
    const r = await fetch(`${URL}/rest/v1/apps?select=${sel}&hidden=eq.false&order=updated_at.desc&limit=1000&offset=${off}`, { headers: H });
    if (!r.ok) throw new Error('apps: ' + r.status + ' ' + (await r.text()).slice(0, 150));
    const page = await r.json();
    if (!page.length) break;
    for (const a of page) {
      if (!done.has('og/' + a.id + '.png')) out.push(a);
      if (out.length >= limit) break;
    }
  }
  return out;
}
async function loadApps() {
  const sel = 'id,name,dev,category,images,size_mb,rating';
  if (IDS) {
    const list = String(IDS).split(',').map((s) => s.trim()).filter(Boolean);
    const r = await fetch(`${URL}/rest/v1/apps?select=${sel}&id=in.(${list.join(',')})`, { headers: H });
    if (!r.ok) throw new Error('apps: ' + r.status + ' ' + (await r.text()).slice(0, 200));
    return await r.json();
  }
  const r = await fetch(`${URL}/rest/v1/apps?select=${sel}&hidden=eq.false&order=${ORDER}&limit=${LIMIT}`, { headers: H });
  if (!r.ok) throw new Error('apps: ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return await r.json();
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = (n) => Number(n || 0).toLocaleString('en-US');

function html(a, iconOverride) {
  const icon = iconOverride || (Array.isArray(a.images) && a.images[0] ? a.images[0] : '');
  const initial = (a.name || '?').trim().charAt(0);
  const cat = a.category ? `<span class="pill">${esc(a.category)}</span>` : '';
  const bits = [];
  if (a.size_mb) bits.push(`${Number(a.size_mb)} ميجا`);
  if (Number(a.rating) > 0) bits.push(`${a.rating} ★`);
  bits.push('مجاني');
  const meta = bits.join(' · ');
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:600px;height:315px;overflow:hidden}
body{font-family:'Noto Sans Arabic','Noto Naskh Arabic',system-ui,sans-serif;background:#FAF6EF;color:#10231C}
.card{position:relative;width:600px;height:315px;padding:26px 30px;display:flex;flex-direction:column;background:radial-gradient(120% 140% at 100% 0%,#E7F4EC 0%,#FAF6EF 55%,#F3ECDD 100%);overflow:hidden}
.blob{position:absolute;width:300px;height:300px;border-radius:50%;background:#0E7A5F;opacity:.055;top:-120px;left:-90px}
.blob2{position:absolute;width:200px;height:200px;border-radius:50%;background:#F0562B;opacity:.06;bottom:-110px;right:-50px}
.top{display:flex;align-items:center;gap:8px;font-weight:800;font-size:15px;color:#0E7A5F;position:relative;z-index:2}
.top .dot{width:24px;height:24px;border-radius:7px;background:#0E7A5F;color:#fff;display:grid;place-items:center;font-size:13px;font-weight:800}
.mid{flex:1;display:flex;align-items:center;gap:24px;position:relative;z-index:2;padding:4px 0}
.ic{width:118px;height:118px;border-radius:28px;background:linear-gradient(140deg,#0E7A5F,#1F7A5C);color:#fff;display:grid;place-items:center;font-size:48px;font-weight:700;box-shadow:0 14px 30px rgba(16,35,28,.2);overflow:hidden;flex:none;border:3px solid rgba(255,255,255,.85)}
.ic img{width:100%;height:100%;object-fit:cover}
.tx{flex:1;min-width:0}
h1{font-size:33px;line-height:1.24;font-weight:800;letter-spacing:-.3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;unicode-bidi:plaintext;text-align:right}
.dev{font-size:16px;color:#5B6B63;margin-top:7px;font-weight:600;unicode-bidi:plaintext;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill{display:inline-block;background:#E7F4EC;color:#0E7A5F;font-size:13px;font-weight:700;padding:4px 11px;border-radius:999px;margin-top:10px}
.foot{display:flex;align-items:center;justify-content:space-between;position:relative;z-index:2;border-top:1px solid rgba(16,35,28,.08);padding-top:10px}
.meta{font-size:13.5px;color:#5B6B63;font-weight:700}
.host{font-size:12px;color:#8A968F;font-weight:600;direction:ltr;unicode-bidi:isolate}
</style></head><body><div class="card">
<div class="blob"></div><div class="blob2"></div>
<div class="top"><span class="dot">م</span>متجر التطبيقات</div>
<div class="mid">
  <div class="ic">${icon ? `<img src="${esc(icon)}" alt="">` : esc(initial)}</div>
  <div class="tx"><h1>${esc(a.name)}</h1><div class="dev">${esc(a.dev || 'متجر التطبيقات')}</div>${cat}</div>
</div>
<div class="foot"><div class="meta">${esc(meta)}</div><div class="host">apps.matjaryousef.workers.dev</div></div>
</div></body></html>`;
}

async function main() {
  let apps;
  if (SKIP_EXISTING) {
    if (!CF_TOKEN || !CF_ACC) throw new Error('--skip-existing محتاج CLOUDFLARE_API_TOKEN وCLOUDFLARE_ACCOUNT_ID');
    const done = await r2Keys('og/');
    console.error('موجود على R2 بالفعل:', done.size);
    apps = FROM_FILE ? (await loadFromFile(FROM_FILE, 1e9)).filter((a) => !done.has('og/' + a.id + '.png')).slice(0, LIMIT) : await loadAppsFiltered(done, LIMIT);
  } else {
    apps = FROM_FILE ? await loadFromFile(FROM_FILE, LIMIT) : await loadApps();
  }
  console.error('هيتولد:', apps.length);
  if (!apps.length) throw new Error('مفيش تطبيقات');
  // تحميل الأيقونات مرة واحدة في Node وتحويلها data URI — أسرع بكتير من انتظار الشبكة جوه كل صفحة
  const iconMap = new Map();
  {
    let idx = 0;
    const grab = async () => {
      while (idx < apps.length) {
        const a = apps[idx++];
        const u = Array.isArray(a.images) && a.images[0];
        if (!u) continue;
        try {
          const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
          if (!r.ok) continue;
          const buf = Buffer.from(await r.arrayBuffer());
          iconMap.set(a.id, 'data:' + (r.headers.get('content-type') || 'image/png') + ';base64,' + buf.toString('base64'));
        } catch {}
      }
    };
    await Promise.all(Array.from({ length: 16 }, grab));
  }
  console.error('icons prefetched:', iconMap.size, '/', apps.length);
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--force-color-profile=srgb'] });
  let ok = 0, fail = 0;
  const made = [];
  const queue = apps.slice();
  const worker = async () => {
   while (queue.length) {
    const a = queue.shift();
    if (!a) break;
    let page;
    try {
      page = await browser.newPage();
      await page.setViewport({ width: 600, height: 315, deviceScaleFactor: 1 });
      await page.setContent(html(a, iconMap.get(a.id)), { waitUntil: 'domcontentloaded', timeout: 15000 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.race([
          Promise.all(Array.from(document.images).map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; })))),
          new Promise((r) => setTimeout(r, 4000))
        ]);
      });
      if (process.env.OG_DEBUG) console.error('DBG len', await page.evaluate(() => document.body.innerHTML.length), await page.evaluate(() => document.querySelector('.card') ? document.querySelector('.card').getBoundingClientRect().height : 'no-card'));
      await new Promise((r) => setTimeout(r, 150));
      const file = path.join(OUT, `${a.id}.png`);
      await page.screenshot({ path: file, type: 'png', fullPage: false });
      if (OPTIMIZE) {
        try {
          const { execFileSync } = await import('node:child_process');
          execFileSync(process.env.CONVERT_BIN || 'convert', [file, '-strip', '-colors', '96', file], { stdio: 'ignore' });
        } catch (e) {
          console.error('تحسين فشل (هنرفع الخام):', a.id, e.message.slice(0, 80));
        }
      }
      if (UPLOAD) await r2Put('og/' + a.id + '.png', fs.readFileSync(file));
      ok++;
      made.push(file);
    } catch (e) {
      fail++;
      console.error('فشل', a.id, a.name, e.message.slice(0, 120));
    } finally {
      if (page) await page.close().catch(() => {});
    }
   }
  };
  await Promise.all(Array.from({ length: Math.max(1, WORKERS) }, worker));
  await browser.close();
  console.log(JSON.stringify({ ok, fail, out: OUT, files: made }, null, 1));
}
main().catch((e) => { console.error('وقف:', e.message); process.exit(1); });
