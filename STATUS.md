# حالة المرحلة 1 — ما تم وما تبقى

آخر تحديث: 2026-01-01 04:15

## تم
- كود كامل: Next.js App Router، Server Components، API route، Supabase Auth + TOTP 2FA.
- supabase/schema.sql و supabase/rls.sql جاهزين للتشغيل.
- `next build` ينجح، والموقع يشتغل محليًا RTL عربي (صور محفوظة).
- git محلي، commit أول: 4daa7c1.

## متعطل (بيئة التنفيذ)
- ترقية Next إلى 15 وwrangler إلى 4: كل محاولة `npm install` تُقتل عند سقف 120 ثانية
  في هذه البيئة (السجل نفسه سريع — تنزيل 30 ميجا في 0.17 ثانية، فالمشكلة في طور الحل).
  المطلوب في الجلسة القادمة: تنفيذ الترقية في محاولة واحدة بلا سقف، أو تركيب الحزم يدويًا:
    curl -o /tmp/next.tgz https://registry.npmjs.org/next/-/next-15.5.4.tgz
    tar -xzf /tmp/next.tgz -C node_modules/next --strip-components=1
    npm i @next/swc-linux-x64-gnu@15.5.4 react@19 react-dom@19
- بعد الترقية: تعديل `lib/supabase/server.ts` إلى `const store = await cookies()` (Next 15).
- ثم: `npx opennextjs-cloudflare build` و`npx wrangler deploy` (worker name: matjar-v2).

## متعطل (صلاحيات)
- إنشاء مشروع Supabase جديد: التوكن الحالي project-scoped ويرجع 403.
  المطلوب من يوسف: إنشاء مشروع مجاني من https://supabase.com/dashboard/new وإرسال:
  project ref + كلمة مرور قاعدة البيانات (أو Personal Access Token جديد بصلاحية account).
  بعدها أشغّل schema.sql و rls.sql وأختبر السياسات فعليًا (زائر / مستخدم / مدير).
