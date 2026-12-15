'use client';
import { useEffect, useState } from 'react';
import { api } from '@/components/api';

export default function Login() {
  const [setup, setSetup] = useState<boolean | null>(null);
  const [name, setName] = useState(''), [login, setLogin] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { api('/api/auth/setup').then(j => setSetup(j.needed)).catch(e => { setErr(e.message); setSetup(false); }); }, []);
  const go = () => { const n = new URLSearchParams(location.search).get('next'); location.href = n && n.startsWith('/') && !n.startsWith('//') ? n : '/'; };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      if (setup) await api('/api/auth/setup', { body: { name, login, password: pw } });
      else await api('/api/auth/login', { body: { login, password: pw } });
      go();
    } catch (x: any) { setErr(x.message); setBusy(false); }
  };
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16, background: 'linear-gradient(160deg,#1b3a57 0,#22577a 46%,#2a7b9b 100%)' }}>
      <form className="card" onSubmit={submit} style={{ width: '100%', maxWidth: 400 }}>
        <h1><span style={{ background: '#2fc6f6', color: '#fff', borderRadius: '50%', width: 34, height: 34, display: 'inline-grid', placeItems: 'center', fontSize: 13, fontWeight: 700, marginRight: 10, verticalAlign: 'middle' }}>BP</span>Bekzod Prava CRM</h1>
        {setup === null ? <p className="mut">Yuklanmoqda…</p> : <>
          {setup && <p className="pill warn" style={{ display: 'block', padding: 10, borderRadius: 10, whiteSpace: 'normal' }}>Birinchi ishga tushirish: admin hisobini yarating. Login va parolni eslab qoling.</p>}
          {setup && <><label htmlFor="n">Ismingiz</label><input id="n" value={name} onChange={e => setName(e.target.value)} /></>}
          <label htmlFor="l">Login</label><input id="l" value={login} onChange={e => setLogin(e.target.value)} autoComplete="username" autoCapitalize="none" />
          <label htmlFor="p">Parol{setup ? ' (kamida 8 belgi)' : ''}</label><input id="p" type="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete={setup ? 'new-password' : 'current-password'} />
          <p className="err">{err}</p>
          <button className="pri" style={{ width: '100%', marginTop: 8 }} disabled={busy}>{busy ? 'Kutilmoqda…' : setup ? 'Admin yaratish va kirish' : 'Kirish'}</button>
        </>}
      </form>
    </main>
  );
}
