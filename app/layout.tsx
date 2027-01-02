import type { Metadata } from 'next';
import './globals.css';
import { siteBase } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const base = await siteBase();
  return {
    metadataBase: new URL(base),
    title: 'متجر التطبيقات',
    description: 'تحميل التطبيقات والألعاب — مباشر من الموقع ورابط جوجل بلاي.',
    openGraph: { type: 'website', locale: 'ar_EG', siteName: 'متجر التطبيقات', url: base },
    alternates: { canonical: '/' }
  };
}

import { getContent } from '@/lib/content';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const c = await getContent();
  const brandCss = `:root{--green:${c.color_green};--accent:${c.color_coral};--bg:${c.color_bg}}`;
  return (
    <html lang="ar" dir="rtl">
      <head>
        <style dangerouslySetInnerHTML={{ __html: brandCss }} />
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}" }} />
      </head>
      <body>
        <header className="site">
          <div className="wrap">
            <a className="brand" href="/">متجر التطبيقات</a>
            <nav className="nav">
              <a href="/new">الأحدث</a>
              <a href="/developer">المطورون</a>
              <a href="/guides">شروحات</a>
              <a href="/request">اطلب تطبيق</a>
              <a href="/upload">أضف تطبيقك</a>
              <a href="/login">حسابي</a>
            </nav>
            <form className="topsearch" action="/search" method="get" role="search">
              <input type="search" name="q" placeholder="ابحث عن تطبيق أو مطور..." aria-label="بحث" />
              <button className="btn" type="submit">بحث</button>
            </form>
          </div>
        </header>
        {children}
        <nav className="bottomnav" aria-label="التنقل السفلي">
          <a href="/" className="on"><i>⌂</i>الرئيسية</a>
          <a href="/new"><i>▤</i>التطبيقات</a>
          <a href="/#cats"><i>▦</i>الأقسام</a>
          <a href="/search"><i>⌕</i>البحث</a>
          <a href="/login"><i>☺</i>حسابي</a>
        </nav>
        <footer className="site">
          <div className="wrap footer-links">
            <a href="/new">أحدث التطبيقات</a>
            <a href="/developer">المطورون</a>
            <a href="/upload">أضف تطبيقك</a>
            <a href="/privacy">الخصوصية</a>
            <a href="/terms">الشروط</a>
            <a href="/guides">شروحات بالصور</a>
            <a href="/request">اطلب تطبيقًا</a>
            <a href="/support">الدعم</a>
            <a href="/support">أبلغ عن مشكلة</a>
            <span>© {new Date().getFullYear()} متجر التطبيقات — كل الحقوق محفوظة.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
