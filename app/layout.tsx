import './globals.css';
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
        <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        {s && <Nav name={s.name} role={s.role} />}
        {children}
        <StackLabels />
      </body>
    </html>
  );
}
