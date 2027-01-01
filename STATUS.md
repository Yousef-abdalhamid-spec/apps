# حالة المشروع — المرحلة 1 + كود المرحلة 2

آخر تحديث: 2026-01-01 04:35

## إلزامي قبل أي إطلاق حقيقي
- [ ] حذف البيانات التجريبية من جدول apps (واتساب، تيليجرام — slugs: whatsapp, telegram) قبل النشر النهائي.

## شغال ومتحقق
- `next build` يمرّ (9 مسارات) — تم التحقق الآن.
- لينك تجريبي: https://matjar-v2-preview.pages.dev (نسخة static من الواجهة).
- صفحات: الرئيسية، الدخول، الخطوتين — عربية RTL، بدون أخطاء كونسول.

## كود جاهز لم يُختبر بعد (محتاج قاعدة + مفاتيح R2)
- `app/app/[slug]` صفحة التطبيق + JSON-LD + meta.
- `app/upload` رفع تطبيق (APK + أيقونة + رابط بلاي) عبر روابط موقّعة.
- `app/api/upload` إنشاء رابط رفع موقّع (يتطلب تسجيل دخول، حد 500 ميجا، أنواع محددة).
- `app/api/download/[id]` رابط تحميل موقّع 5 دقائق + عدّاد تحميلات.
- `app/api/requests` استقبال طلب إضافة (اسم + بلاي أو ملف، تحقق من رابط بلاي).
- `app/admin` مراجعة الطلبات + `app/api/admin/requests/[id]` قبول/رفض (يتحقق من جدول admins).
- `lib/r2.ts` توقيع SigV4 بـWeb Crypto بدون أي مكتبة خارجية.

## ترقية Next 15 — تمت
- Next 15.5.4 + React 19 + wrangler 4.177 مثبتين عبر pnpm، و`next build` يمرّ.
- `createClient()` أصبحت async مع `await cookies()`، وكل مسارات `[id]/[slug]` تستخدم `params` كـPromise.
- المتبقي: `npx opennextjs-cloudflare build` (خطوة التحزيم تتجاوز سقف 120 ثانية في هذه البيئة) ثم `npx wrangler deploy`.

بديل بدون npm لو استمر القطع: تنزيل الحزم يدويًا
```
curl -o /tmp/next.tgz https://registry.npmjs.org/next/-/next-15.5.4.tgz
tar -xzf /tmp/next.tgz -C node_modules/next --strip-components=1
npm i @next/swc-linux-x64-gnu@15.5.4
```

## متعطل على الحساب
- إنشاء مشروع Supabase: التوكن الحالي project-scoped → 403.
  مطلوب: PAT جديد (vault) → إنشاء مشروع matjar-v2 → تشغيل schema.sql ثم rls.sql
  → اختبار السياسات بثلاث حالات (زائر / مستخدم / مدير) بالأرقام.
- GitHub: لا توجد أي بيانات اعتماد في البيئة. الفرع v2 جاهز محليًا (commits) وينتظر توكن أو deploy key.
