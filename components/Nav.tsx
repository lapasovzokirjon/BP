'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { api } from './api';

export default function Nav({ name, role }: { name: string; role: string }) {
  const p = usePathname();
  const items = [
    ['/', 'Voronka'], ['/students', "O'quvchilar"], ['/?today=1', 'Bugungi ishlar'], ['/reports', 'Hisobot'], ['/import', 'Daftardan import'],
    ['/users', role === 'admin' ? 'Xodimlar' : 'Profil'],
    ...(role === 'admin' ? [['/settings', 'Sozlamalar']] : []),
  ];
  const logout = async () => { await api('/api/auth/logout', { method: 'POST' }).catch(() => {}); location.href = '/login'; };
  return (
    <nav className="top">
      <span className="logo"><b>BP</b>CRM</span>
      {items.map(([h, t]) => <Link key={h} href={h} className={(h === '/' ? p === '/' : p.startsWith(h.split('?')[0]) && h !== '/?today=1') ? 'on' : ''}>{t}</Link>)}
      <span className="sp" />
      <span className="mut" style={{ color: '#8fa0b5', whiteSpace: 'nowrap' }}>{name}</span>
      <button onClick={logout}>Chiqish</button>
    </nav>
  );
}
