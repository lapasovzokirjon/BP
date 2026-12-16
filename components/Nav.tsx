'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { api } from './api';

const I: Record<string, JSX.Element> = {
  funnel: <path d="M3 4h18l-7 8v6l-4 2v-8L3 4z" />,
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><path d="M16 5.5a3 3 0 010 5.6M18 14c2 .8 3 2.6 3 5" /></>,
  today: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="M9 14.5l2 2 4-4" /></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  upload: <><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5" /><path d="M4 15v4a1 1 0 001 1h14a1 1 0 001-1v-4" /></>,
  team: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.8 3.1-6.5 7-6.5s7 2.7 7 6.5" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4L5.3 5.3" /></>,
  out: <><path d="M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 16l4-4-4-4M14 12H4" /></>,
};
const Icon = ({ n }: { n: string }) => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[n]}</svg>;

export default function Nav({ name, role }: { name: string; role: string }) {
  const p = usePathname(), sp = useSearchParams();
  const [open, setOpen] = useState(false), [cnt, setCnt] = useState<any>(null);
  useEffect(() => {
    const f = () => api('/api/me').then(j => setCnt(j.counts)).catch(() => {});
    f(); const i = setInterval(f, 60000); return () => clearInterval(i);
  }, [p]);
  useEffect(() => { setOpen(false); }, [p, sp]);
  const today = p === '/' && sp.get('today') === '1';
  const items: [string, string, string, boolean][] = [
    ['/', 'Voronka (CRM)', 'funnel', p === '/' && !today],
    ['/students', "O'quvchilar", 'users', p.startsWith('/students')],
    ['/?today=1', 'Bugungi ishlar', 'today', today],
    ['/reports', 'Hisobot', 'chart', p.startsWith('/reports')],
    ['/import', 'Daftardan import', 'upload', p.startsWith('/import')],
    ['/users', role === 'admin' ? 'Xodimlar' : 'Profil', 'team', p.startsWith('/users')],
    ...(role === 'admin' ? [['/settings', 'Sozlamalar', 'gear', p.startsWith('/settings')] as [string, string, string, boolean]] : []),
  ];
  const logout = async () => { await api('/api/auth/logout', { method: 'POST' }).catch(() => {}); location.href = '/login'; };
  const initials = name.split(/\s+/).map(s => s[0]).join('').slice(0, 2).toUpperCase();
  return (
    <>
      <header className="topbar">
        <button className="burger" aria-label="Menyu" onClick={() => setOpen(!open)}><span /><span /><span /></button>
        <Link href="/" className="brand"><b>BP</b><span>Bekzod Prava</span><i>CRM</i></Link>
        <form className="tsearch" action="/" method="get"><input name="q" placeholder="Qidirish: ism, telefon…" aria-label="Qidirish" /></form>
        <span className="me"><span className="ava">{initials}</span><span className="nm">{name}</span></span>
      </header>
      <aside className={'side' + (open ? ' open' : '')}>
        <nav>
          {items.map(([h, t, ic, on]) => <Link key={h} href={h} className={on ? 'on' : ''}><Icon n={ic} /><span>{t}</span>{h === '/?today=1' && cnt?.due > 0 && <span className="badge" title={`${cnt.overdue} tasi kechikkan`}>{cnt.due}</span>}{h === '/' && cnt?.fresh > 0 && <span className="badge" style={{ background: '#2fc6f6' }} title="Yangi leadlar">{cnt.fresh}</span>}</Link>)}
        </nav>
        <button className="logout" onClick={logout}><Icon n="out" /><span>Chiqish</span></button>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
    </>
  );
}
