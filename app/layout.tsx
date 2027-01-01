import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'متجر التطبيقات',
  description: 'تحميل التطبيقات والألعاب — مباشر من الموقع ورابط جوجل بلاي.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  openGraph: { type: 'website', locale: 'ar_EG', siteName: 'متجر التطبيقات' }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <header className="site">
          <div className="wrap">
            <a className="brand" href="/">متجر التطبيقات</a>
            <nav className="nav">
              <a href="/">الرئيسية</a>
              <a href="/login">حسابي</a>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site">
          <div className="wrap">© {new Date().getFullYear()} متجر التطبيقات — كل الحقوق محفوظة.</div>
        </footer>
      </body>
    </html>
  );
}
