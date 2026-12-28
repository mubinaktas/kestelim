import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { tr } from '@/messages/tr';
import './globals.css';

export const metadata: Metadata = {
  title: tr.appName,
  description: tr.appDescription,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#1a3f6a', colorScheme: 'light' };

/** The app's typeface, files unchanged (SIL OFL with a reserved name, K-189). */
const ptSans = localFont({
  src: [
    { path: '../fonts/pt_sans_regular.ttf', weight: '400' },
    { path: '../fonts/pt_sans_bold.ttf', weight: '700' },
  ],
  variable: '--font-pt-sans',
  display: 'swap',
});

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" className={ptSans.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
