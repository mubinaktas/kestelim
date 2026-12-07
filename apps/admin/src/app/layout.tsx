import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { tr } from '@/messages/tr';
import './globals.css';

export const metadata: Metadata = {
  title: tr.appName,
  description: tr.appDescription,
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
