'use client';
import { useState } from 'react';
import { api } from '@/components/api';

export default function Login() {
  const [login, setLogin] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      await api('/api/auth/login', { body: { login, password: pw } });
      const n = new URLSearchParams(location.search).get('next');
      location.href = n && n.startsWith('/') && !n.startsWith('//') ? n : '/';
    } catch (x: any) { setErr(x.message); setBusy(false); }
  };
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16, background: '#16202c' }}>
      <form className="card" onSubmit={submit} style={{ width: '100%', maxWidth: 380 }}>
        <h1><span style={{ background: '#ffd84a', borderRadius: 8, padding: '0 8px', marginRight: 8 }}>BP</span>Bekzod Prava CRM</h1>
        <label htmlFor="l">Login</label><input id="l" value={login} onChange={e => setLogin(e.target.value)} autoComplete="username" autoCapitalize="none" />
        <label htmlFor="p">Parol</label><input id="p" type="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete="current-password" />
        <p className="err">{err}</p>
        <button className="pri" style={{ width: '100%', marginTop: 8 }} disabled={busy}>{busy ? 'Kirilmoqda…' : 'Kirish'}</button>
      </form>
    </main>
  );
}
