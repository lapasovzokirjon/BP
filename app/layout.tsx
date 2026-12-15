import './globals.css';
import { Suspense } from 'react';
import { getSession } from '@/lib/http';
import Nav from '@/components/Nav';
import StackLabels from '@/components/StackLabels';

export const metadata = { title: 'Bekzod Prava CRM' };
export const viewport = { width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  return (
    <html lang="uz">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        {s ? <div className="shell">
          <Suspense fallback={null}><Nav name={s.name} role={s.role} /></Suspense>
          <main className="main">{children}</main>
        </div> : children}
        <StackLabels />
      </body>
    </html>
  );
}
