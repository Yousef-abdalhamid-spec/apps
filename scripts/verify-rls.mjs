#!/usr/bin/env node
/**
 * اختبار سياسات RLS بثلاث حالات: زائر / مستخدم مسجل / مدير.
 * التشغيل: SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/verify-rls.mjs
 * ينشئ مستخدمين تجريبيين ويحذفهم في النهاية.
 */
const URL_ = process.env.SUPABASE_URL;
const ANON = process.env.SUPABASE_ANON_KEY;
const SVC = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_ || !ANON || !SVC) { console.error('missing env'); process.exit(1); }

const svc = (path, init = {}) => fetch(URL_ + path, {
  ...init,
  headers: { apikey: SVC, authorization: `Bearer ${SVC}`, 'content-type': 'application/json', ...(init.headers || {}) }
});
const asUser = (token, path, init = {}) => fetch(URL_ + path, {
  ...init,
  headers: { apikey: ANON, authorization: `Bearer ${token}`, 'content-type': 'application/json', ...(init.headers || {}) }
});
const anon = (path, init = {}) => fetch(URL_ + path, {
  ...init,
  headers: { apikey: ANON, 'content-type': 'application/json', ...(init.headers || {}) }
});

const results = [];
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  results.push({ name, expected, actual, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
};

async function makeUser(tag) {
  const email = `rlstest_${tag}_${Date.now()}@example.com`;
  const password = 'Test1234!Test1234!';
  const r = await svc('/auth/v1/admin/users', { method: 'POST', body: JSON.stringify({ email, password, email_confirm: true }) });
  const u = await r.json();
  const s = await fetch(URL_ + '/auth/v1/token?grant_type=password', {
    method: 'POST', headers: { apikey: ANON, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password })
  }).then((x) => x.json());
  return { id: u.id, email, token: s.access_token };
}

const main = async () => {
  const cat = await svc('/rest/v1/categories?select=id&limit=1').then((r) => r.json());
  const categoryId = cat?.[0]?.id ?? null;

  const user = await makeUser('user');
  const admin = await makeUser('admin');
  await svc('/rest/v1/admins', { method: 'POST', body: JSON.stringify({ user_id: admin.id }) });

  // تطبيق منشور من المدير، وتطبيق pending من المستخدم
  const pub = await svc('/rest/v1/apps', {
    method: 'POST', headers: { prefer: 'return=representation' },
    body: JSON.stringify({ name: 'RLS Published', slug: `rls-pub-${Date.now()}`, status: 'published', category_id: categoryId, play_url: 'https://play.google.com/store/apps/details?id=com.rls.test' })
  }).then((r) => r.json());

  const pend = await asUser(user.token, '/rest/v1/apps', {
    method: 'POST', headers: { prefer: 'return=representation' },
    body: JSON.stringify({ name: 'RLS Pending', slug: `rls-pend-${Date.now()}`, status: 'pending', owner_id: user.id, play_url: 'https://play.google.com/store/apps/details?id=com.rls.pending' })
  }).then((r) => r.json());

  // 1) الزائر يقرأ المنشور فقط
  const anonAll = await anon(`/rest/v1/apps?select=slug&slug=in.(rls-pub-placeholder)`).then((r) => r.status);
  const anonPending = await anon(`/rest/v1/apps?select=id&id=eq.${pend?.[0]?.id ?? 0}`).then((r) => r.json());
  check('anon cannot see pending app', anonPending.length, 0);

  // 2) المستخدم يرى تطبيقه المعلق
  const own = await asUser(user.token, `/rest/v1/apps?select=id&id=eq.${pend?.[0]?.id ?? 0}`).then((r) => r.json());
  check('owner sees own pending app', own.length, 1);

  // 3) المستخدم لا يرى تطبيق غيره المعلق (تطبيق مدير pending)
  const adminPend = await svc('/rest/v1/apps', {
    method: 'POST', headers: { prefer: 'return=representation' },
    body: JSON.stringify({ name: 'RLS Admin Pending', slug: `rls-admin-${Date.now()}`, status: 'pending', owner_id: admin.id })
  }).then((r) => r.json());
  const hidden = await asUser(user.token, `/rest/v1/apps?select=id&id=eq.${adminPend?.[0]?.id ?? 0}`).then((r) => r.json());
  check('user cannot see another owner pending app', hidden.length, 0);

  // 4) المستخدم لا يستطيع نشر تطبيقه بنفسه (تريجر الحماية)
  await asUser(user.token, `/rest/v1/apps?id=eq.${pend?.[0]?.id ?? 0}`, {
    method: 'PATCH', body: JSON.stringify({ status: 'published' })
  });
  const afterPatch = await svc(`/rest/v1/apps?select=status&id=eq.${pend?.[0]?.id ?? 0}`).then((r) => r.json());
  check('owner cannot self-publish', afterPatch?.[0]?.status, 'pending');

  // 5) الزائر لا يستطيع الإضافة
  const anonInsert = await anon('/rest/v1/apps', {
    method: 'POST', body: JSON.stringify({ name: 'Anon', slug: `anon-${Date.now()}`, status: 'pending' })
  }).then((r) => r.status);
  check('anon cannot insert app', anonInsert >= 400, true);

  // 6) الزائر يقرأ التقييمات والتصنيفات المفعّلة
  const cats = await anon('/rest/v1/categories?select=id').then((r) => r.json());
  check('anon reads enabled categories', Array.isArray(cats) && cats.length > 0, true);

  // 7) المستخدم لا يقرأ بروفايل غيره
  const prof = await asUser(user.token, `/rest/v1/profiles?select=id&id=eq.${admin.id}`).then((r) => r.json());
  check('user cannot read other profile', prof.length, 0);

  // 8) المدير يرى كل الطلبات
  const reqInsert = await anon('/rest/v1/requests', {
    method: 'POST', body: JSON.stringify({ app_name: 'RLS Request', play_url: 'https://play.google.com/store/apps/details?id=com.rls.req' })
  }).then((r) => r.status);
  check('anon can create request', reqInsert < 300, true);
  const userReqs = await asUser(user.token, '/rest/v1/requests?select=id').then((r) => r.json());
  check('regular user cannot read requests', userReqs.length, 0);
  const adminReqs = await asUser(admin.token, '/rest/v1/requests?select=id').then((r) => r.json());
  check('admin can read requests', adminReqs.length > 0, true);

  // تنظيف
  await svc(`/rest/v1/requests?app_name=eq.RLS Request`, { method: 'DELETE' });
  await svc(`/rest/v1/apps?id=in.(${[pub?.[0]?.id, pend?.[0]?.id, adminPend?.[0]?.id].filter(Boolean).join(',')})`, { method: 'DELETE' });
  await svc(`/auth/v1/admin/users/${user.id}`, { method: 'DELETE' });
  await svc(`/auth/v1/admin/users/${admin.id}`, { method: 'DELETE' });

  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
};

main().catch((e) => { console.error('fatal', e); process.exit(1); });
