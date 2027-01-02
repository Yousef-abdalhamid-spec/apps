import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'شروحات بالصور | متجر التطبيقات',
  description: 'شرح مصور لتثبيت التطبيقات بأمان، تحديثها، وإنشاء حساب في متجر التطبيقات.',
};

const GUIDES = [
  {
    img: '/guides/guide-install.webp',
    alt: 'رسم توضيحي: تثبيت التطبيقات',
    title: 'تثبيت التطبيقات بأمان',
    body: 'نزّل ملف APK من صفحة التطبيق، وبعد ما يخلص التنزيل افتح الملف من الإشعار أو من مجلد التنزيلات. لو ظهرت رسالة «تثبيت التطبيقات من مصادر غير معروفة»، اسمح للمتصفح أو مدير الملفات بالتثبيت من الإعدادات، وبعد التثبيت ارجع اقفل الصلاحية تاني. المتجر بيعرض بصمة الملف (SHA-256) على صفحة كل تطبيق لو حبيت تتأكد إن الملف ما اتغيّرش.',
  },
  {
    img: '/guides/guide-update.webp',
    alt: 'رسم توضيحي: تحديث التطبيقات',
    title: 'تحديث التطبيقات',
    body: 'افتح صفحة التطبيق في المتجر وشوف رقم الإصدار. لو الإصدار أحدث من اللي عندك، نزّل الملف الجديد وثبّته فوق القديم — بياناتك بتفضل زي ما هي. متحتاجش تحذف التطبيق القديم الأول.',
  },
  {
    img: '/guides/guide-safe.webp',
    alt: 'رسم توضيحي: إنشاء حساب',
    title: 'إنشاء حساب جديد',
    body: 'اضغط «حساب جديد»، اكتب اسمك وبريدك وكلمة مرور ٨ أحرف على الأقل، وبعدها هيوصلك كود ٦ أرقام على بريدك. اكتب الكود في الصفحة والحساب هيتفعّل على طول. الحساب بيحفظ مفضلتك وتقييماتك على أي جهاز.',
  },
];

export default function GuidesPage() {
  return (
    <main className="wrap">
      <section className="section">
        <div className="sechead"><h2>شروحات بالصور</h2></div>
        <div style={{ display: 'grid', gap: 16 }}>
          {GUIDES.map((g) => (
            <article key={g.title} style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 20, overflow: 'hidden' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.img} alt={g.alt} loading="lazy" style={{ width: '100%', display: 'block', background: 'var(--green-soft)' }} />
              <div style={{ padding: 14 }}>
                <h3 style={{ margin: '0 0 8px', fontFamily: 'Cairo, sans-serif', fontSize: 17, color: 'var(--green)' }}>{g.title}</h3>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.9 }}>{g.body}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="note">
          عندك سؤال مش موجود هنا؟ <a href="/support" style={{ color: 'var(--green)', fontWeight: 700 }}>كلّمنا من صفحة الدعم</a>.
        </p>
      </section>
    </main>
  );
}
