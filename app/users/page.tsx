'use client';
import { useEffect, useState } from 'react';
import { api } from '@/components/api';

export default function Users() {
  const [me, setMe] = useState<any>(null), [users, setUsers] = useState<any[]>([]), [err, setErr] = useState(''), [msg, setMsg] = useState('');
  const [f, setF] = useState({ name: '', login: '', password: '', role: 'manager' });
  const [pw, setPw] = useState(''), [reset, setReset] = useState<Record<number, string>>({});
  const load = async () => {
    try { const m = await api('/api/me'); setMe(m.me); if (m.me.role === 'admin') setUsers((await api('/api/users')).users); } catch (x: any) { setErr(x.message); }
  };
  useEffect(() => { load(); }, []);
  const ok = (t: string) => { setMsg(t); setErr(''); setTimeout(() => setMsg(''), 3000); };
  const add = async (e: React.FormEvent) => { e.preventDefault(); try { await api('/api/users', { body: f }); setF({ name: '', login: '', password: '', role: 'manager' }); ok("Xodim qo'shildi"); load(); } catch (x: any) { setErr(x.message); } };
  const upd = async (id: number, b: any, t = 'Saqlandi') => { try { await api('/api/users/' + id, { method: 'PATCH', body: b }); ok(t); load(); } catch (x: any) { setErr(x.message); } };

  if (!me) return <div className="wrap">{err ? <p className="err">{err}</p> : <p className="mut">Yuklanmoqda…</p>}</div>;
  return (
    <div className="wrap" style={{ maxWidth: 900 }}>
      <h1>{me.role === 'admin' ? 'Xodimlar' : 'Profil'}</h1>
      {msg && <p className="pill ok" style={{ display: 'block', padding: 10, borderRadius: 10 }}>{msg}</p>}
      {err && <p className="err">{err}</p>}
      <div className="card" style={{ marginBottom: 12 }}>
        <h2>Mening parolim ({me.name})</h2>
        <div className="row"><input type="password" placeholder="Yangi parol (kamida 6 belgi)" value={pw} onChange={e => setPw(e.target.value)} style={{ flex: 1, width: 'auto' }} autoComplete="new-password" />
          <button className="pri" disabled={pw.length < 6} onClick={() => { upd(me.id, { password: pw }, 'Parol almashtirildi'); setPw(''); }}>Almashtirish</button></div>
      </div>
      {me.role === 'admin' && <>
        <form className="card" onSubmit={add} style={{ marginBottom: 12 }}>
          <h2>Yangi xodim</h2>
          <div className="grid2">
            <div><label>Ismi</label><input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
            <div><label>Login</label><input value={f.login} onChange={e => setF({ ...f, login: e.target.value })} autoCapitalize="none" /></div>
            <div><label>Parol</label><input value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete="new-password" /></div>
            <div><label>Roli</label><select value={f.role} onChange={e => setF({ ...f, role: e.target.value })}><option value="manager">Menejer (leadlar avtomatik tushadi)</option><option value="admin">Admin</option></select></div>
          </div>
          <button className="pri" style={{ marginTop: 12 }}>Qo'shish</button>
        </form>
        <div className="card scroll">
          <table><thead><tr><th>Ism</th><th>Login</th><th>Rol</th><th className="n">Ochiq lead</th><th>Amallar</th></tr></thead>
            <tbody>{users.map(u => <tr key={u.id} style={{ opacity: u.active ? 1 : .5 }}>
              <td>{u.name}{!u.active && ' (o\'chirilgan)'}</td><td>{u.login}</td>
              <td><select value={u.role} onChange={e => upd(u.id, { role: e.target.value })} style={{ minHeight: 32, padding: '2px 6px' }}><option value="manager">Menejer</option><option value="admin">Admin</option></select></td>
              <td className="n">{u.open_leads}</td>
              <td><div className="row" style={{ gap: 4 }}>
                <input placeholder="yangi parol" value={reset[u.id] || ''} onChange={e => setReset({ ...reset, [u.id]: e.target.value })} style={{ width: 120, minHeight: 32 }} />
                <button className="sm" disabled={(reset[u.id] || '').length < 6} onClick={() => { upd(u.id, { password: reset[u.id] }, 'Parol yangilandi'); setReset({ ...reset, [u.id]: '' }); }}>Parol</button>
                {u.id !== me.id && <button className={'sm ' + (u.active ? 'danger' : '')} onClick={() => upd(u.id, { active: !u.active })}>{u.active ? "O'chirish" : 'Yoqish'}</button>}
              </div></td></tr>)}</tbody></table>
        </div>
      </>}
    </div>
  );
}
