'use client';
import { useEffect, useState } from 'react';
import { api } from './api';
import { som, durationText } from '@/lib/util';

const fmt = (n: any) => (n === '' || n == null ? '' : String(Math.round(Number(String(n).replace(/\D/g, '')) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '));

export default function CoursesEditor() {
  const [list, setList] = useState<any[]>([]), [err, setErr] = useState(''), [edit, setEdit] = useState<any>(null);
  const [nw, setNw] = useState({ name: '', price: '', months: '0', days: '0' });
  const load = () => api('/api/courses').then(j => setList(j.courses)).catch(x => setErr(x.message));
  useEffect(() => { load(); }, []);
  const add = async () => { try { await api('/api/courses', { body: nw }); setNw({ name: '', price: '', months: '0', days: '0' }); setErr(''); load(); } catch (x: any) { setErr(x.message); } };
  const save = async (id: number, b: any) => { try { await api('/api/courses/' + id, { method: 'PATCH', body: b }); setEdit(null); setErr(''); load(); } catch (x: any) { setErr(x.message); } };
  return (
    <div className="card" style={{ marginBottom: 12 }}>
      <h2>Kurslar va narxlar</h2>
      <p className="mut" style={{ marginTop: 0 }}>O'quvchini kursga yozganda narx va tugash sanasi shu yerdan avtomatik olinadi. Narx o'zgarsa, eski o'quvchilarning kelishilgan narxi o'zgarmaydi.</p>
      {err && <p className="err">{err}</p>}
      {list.map(c => edit?.id === c.id ? (
        <div key={c.id} style={{ borderBottom: '1px solid var(--line)', padding: '8px 0' }}>
          <div className="grid2">
            <div><label>Nomi</label><input value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} /></div>
            <div><label>Narxi (so'm)</label><input inputMode="numeric" value={edit.price} onChange={e => setEdit({ ...edit, price: fmt(e.target.value) })} /></div>
            <div><label>Davomiyligi: oy</label><input type="number" min={0} value={edit.months} onChange={e => setEdit({ ...edit, months: e.target.value })} /></div>
            <div><label>+ kun</label><input type="number" min={0} value={edit.days} onChange={e => setEdit({ ...edit, days: e.target.value })} /></div>
          </div>
          <div className="row" style={{ marginTop: 8 }}><button className="pri sm" onClick={() => save(c.id, edit)}>Saqlash</button><button className="sm" onClick={() => setEdit(null)}>Bekor</button></div>
        </div>
      ) : (
        <div key={c.id} className="row" style={{ borderBottom: '1px solid var(--line)', padding: '8px 0', opacity: c.active ? 1 : .5 }}>
          <div style={{ marginRight: 'auto' }}><b>{c.name}</b><div className="mut">{som(c.price)} · {durationText(c.months, c.days)} · {c.students} o'quvchi{!c.active ? ' · yopilgan' : ''}</div></div>
          <button className="sm" onClick={() => setEdit({ id: c.id, name: c.name, price: fmt(c.price), months: String(c.months), days: String(c.days) })}>Tahrirlash</button>
          <button className="sm" onClick={() => save(c.id, { active: !c.active })}>{c.active ? 'Yopish' : 'Ochish'}</button>
        </div>
      ))}
      <h2 style={{ marginTop: 14, fontSize: 15 }}>Yangi kurs</h2>
      <div className="grid2">
        <div><label>Nomi</label><input value={nw.name} onChange={e => setNw({ ...nw, name: e.target.value })} placeholder="Masalan: C toifa" /></div>
        <div><label>Narxi (so'm)</label><input inputMode="numeric" value={nw.price} onChange={e => setNw({ ...nw, price: fmt(e.target.value) })} /></div>
        <div><label>Davomiyligi: oy</label><input type="number" min={0} value={nw.months} onChange={e => setNw({ ...nw, months: e.target.value })} /></div>
        <div><label>+ kun</label><input type="number" min={0} value={nw.days} onChange={e => setNw({ ...nw, days: e.target.value })} /></div>
      </div>
      <button className="pri" style={{ marginTop: 10 }} disabled={!nw.name.trim()} onClick={add}>Kurs qo'shish</button>
    </div>
  );
}
