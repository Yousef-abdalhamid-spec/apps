/* Service worker لمتجر التطبيقات
   الهدف: يفتح الموقع بسرعة لو الشبكة ضعيفة، ويوري آخر نسخة محفوظة لو النت قطع.
   لا يخزّن أي طلب لـ Supabase أو أي دومين آخر. */
const CACHE = 'ystore-v1';
const CORE = ['./', './index.html', './app.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {}))))
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;   // Supabase والخطوط وأي خدمة خارجية: زي ما هي

  // صفحات: الشبكة أولاً، ولو فشلت نعرض المحفوظ
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp).catch(() => {})); return r; })
        .catch(() => caches.match(req).then(m => m || caches.match('./index.html')))
    );
    return;
  }

  // ملفات ثابتة: المحفوظ أولاً
  e.respondWith(
    caches.match(req).then(m => m || fetch(req).then(r => {
      if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp).catch(() => {})); }
      return r;
    }))
  );
});
