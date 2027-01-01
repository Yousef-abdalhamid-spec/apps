# متجر التطبيقات — النسخة الجديدة (Next.js + Supabase)

إعادة بناء موقع متجر التطبيقات على Next.js App Router مع Supabase (Postgres + Auth + RLS) ودعم التحقق بخطوتين (TOTP).

> الموقع القديم (apps.matjaryousef.workers.dev) لم يُلمس. هذا مشروع منفصل تمامًا.

## الهيكل

```
apps-v2/
├─ app/
│  ├─ app/[slug]/page.tsx     # صفحة التطبيق (SSR + JSON-LD)
│  ├─ upload/page.tsx         # رفع تطبيق (APK + أيقونة + رابط بلاي)
│  ├─ admin/page.tsx          # مراجعة الطلبات للمدراء
│  ├─ api/upload, api/download, api/requests, api/admin  # مسارات API
│  ├─ layout.tsx              # الهيكل العام، عربي RTL، الخطوط
│  ├─ globals.css             # التصميم (نفس هوية الموقع الحالي)
│  ├─ page.tsx                # الرئيسية — Server Component يقرأ التطبيقات من Supabase
│  ├─ login/page.tsx          # تسجيل الدخول / حساب جديد (Supabase Auth)
│  ├─ mfa/page.tsx            # تفعيل والتحقق بخطوتين (TOTP / Google Authenticator)
│  ├─ auth/callback/route.ts  # تبادل كود التأكيد بجلسة
│  └─ api/health/route.ts     # فحص الصحة + الاتصال بقاعدة البيانات
├─ lib/r2.ts                 # توقيع روابط R2 (SigV4) بدون مكتبات
├─ lib/supabase/
│  ├─ server.ts               # عميل Supabase للسيرفر (Server Components / Route Handlers)
│  └─ client.ts               # عميل Supabase للمتصفح
├─ middleware.ts              # تحديث الجلسة على كل طلب
├─ supabase/
│  ├─ schema.sql              # الجداول + الفهارس + الدوال + البيانات الأولية
│  └─ rls.sql                 # سياسات أمان الصفوف (RLS) لكل جدول
├─ public/fonts/              # خطوط عربية مستضافة محليًا (IBM Plex Sans Arabic + Cairo)
├─ .env.example               # كل متغيرات البيئة المطلوبة
└─ wrangler.jsonc             # إعداد النشر على Cloudflare Workers (اختياري)
```

## التشغيل محليًا

```bash
npm install
cp .env.example .env.local     # ثم املأ قيم Supabase
npm run dev                    # http://localhost:3000
```

بدون متغيرات البيئة يعمل الموقع ويظهر رسالة أن Supabase غير مربوط — مفيد للتأكد أن الواجهة سليمة.

## إعداد قاعدة البيانات

1. أنشئ مشروع Supabase جديد (مجاني).
2. من SQL Editor شغّل `supabase/schema.sql` ثم `supabase/rls.sql`.
3. من Authentication → Providers فعّل Email.
4. من Authentication → Multi-Factor Auth فعّل TOTP (مطلوب للحماية بخطوتين).
5. انسخ Project URL و anon key إلى `.env.local`.

## الحماية بخطوتين (2FA)

- التفعيل: صفحة `/mfa` تنشئ عامل TOTP وتعرض QR + المفتاح النصي.
- التحقق: بعد إدخال الكود يصبح مستوى الجلسة `aal2`.
- الدخول: بعد كلمة المرور، إذا كان الحساب مفعّلًا عليه 2FA يُحوَّل المستخدم إلى `/mfa`.

## أمان الصفوف (RLS)

كل الجداول مقفولة افتراضيًا في `rls.sql`:

| الجدول | القراءة | الكتابة |
| --- | --- | --- |
| profiles | صاحب الملف أو المدير | صاحب الملف |
| categories | العامة (المفعّلة) | المدير |
| apps | المنشورة فقط + صاحب التطبيق + المدير | صاحب التطبيق (بحالة pending) والمدير |
| favorites | صاحبها | صاحبها |
| reviews | الجميع | صاحب التقييم |
| requests | المدير | أي زائر (إنشاء فقط) |
| admins | المدير | لا يوجد (إدارة يدوية) |

تريجر `apps_guard` يمنع صاحب التطبيق من تغيير `status` أو `featured` أو `downloads` أو `rating`.

## الفحص

```bash
npm run build          # بناء إنتاجي
curl /api/health       # {"ok":true,"db":"ok"}
```

## النشر

- **الواجهة:** Vercel (خطة Hobby) — اربط الريبو، أضف متغيرات البيئة، نشر تلقائي.
- **بديل بدون حساب جديد:** Cloudflare Workers عبر OpenNext (يحتاج ترقية Next إلى 15 وwrangler 4 — انظر «المتبقي»).

## المتبقي قبل الإنتاج

- ترقية Next.js إلى 15 (نسخة مدعومة أمنيًا) وتحديث `cookies()` لتصبح غير متزامنة.
- نشر على لينك تجريبي (يحتاج توكن Vercel أو إتمام ترقية Cloudflare).
- بقية المراحل: R2 للملفات، Resend للإيميل، الدفع، التحليلات، Sentry، SEO.
