'use client';
import { useState } from 'react';
import { api } from '@/components/api';
import { normPhone, showPhone, som, todayTZ, fmtDate } from '@/lib/util';

// Qator: Ism Familiya ; Telefon ; Shahar ; Summa ; Sana (15.12.2026) ; To'lov turi
function parse(text: string) {
  return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map((line, i) => {
    const c = line.split(/\t|;/).map(s => s.trim());
    const [name = '', phone = '', city = '', amount = '', date = '', method = ''] = c;
    const [first_name, ...rest] = name.split(/\s+/);
    let paid_at = '';
    const m = date.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
    if (m) paid_at = `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    else if (/^\d{4}-\d{2}-\d{2}$/.test(date)) paid_at = date;
    const p = normPhone(phone), a = Number(amount.replace(/\D/g, ''));
    const problems = [p.length !== 12 && 'telefon', !a && 'summa', (!paid_at || paid_at > todayTZ()) && 'sana'].filter(Boolean);
    return { i, first_name: first_name || '', last_name: rest.join(' '), phone: p, city, amount: a, paid_at, method: method || 'Naqd', problems };
  });
}

export default function Import() {
  const [text, setText] = useState(''), [res, setRes] = useState<any[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const rows = parse(text), good = rows.filter(r => !r.problems.length);
  const send = async () => {
    setBusy(true); setErr('');
    try { const j = await api('/api/import', { body: { rows: good } }); setRes(j.results); setText(''); } catch (x: any) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <div className="wrap">
      <h1>Daftardan import</h1>
      <div className="card" style={{ marginBottom: 12 }}>
        <p style={{ marginTop: 0 }}>Har bir o'quvchi alohida qatorda, ustunlar <b>;</b> bilan ajratiladi (Excel'dan nusxalasangiz ham bo'ladi):</p>
        <pre style={{ background: '#f3f5f8', padding: 10, borderRadius: 8, overflowX: 'auto', fontSize: 13 }}>Ism Familiya ; Telefon ; Shahar ; Summa ; Sana ; To'lov turi{'\n'}Mirjahon Jumanazarov ; 90 230 67 29 ; Jizzax ; 1500000 ; 12.12.2026 ; Naqd</pre>
        <p className="mut">Lead bo'lmasa yaratiladi, bor bo'lsa to'lov unga qo'shiladi. 7 kungacha bo'lgan to'lovlar Meta'ga avtomatik ketadi, 8–62 kunliklari Hisobot → Purchase CSV'ga tushadi.</p>
        <textarea value={text} onChange={e => { setText(e.target.value); setRes(null); }} style={{ minHeight: 180, fontFamily: 'ui-monospace,monospace', fontSize: 14 }} placeholder="Shu yerga yozing yoki joylashtiring" />
      </div>
      {rows.length > 0 && <div className="card" style={{ marginBottom: 12 }}>
        <div className="row" style={{ marginBottom: 8 }}><h2 style={{ margin: 0, marginRight: 'auto' }}>Tekshiruv: {good.length} / {rows.length} tayyor</h2>
          <button className="pri" disabled={busy || !good.length} onClick={send}>{busy ? 'Yuklanmoqda…' : `${good.length} tasini qo'shish`}</button></div>
        <div className="scroll"><table><thead><tr><th>Ism</th><th>Telefon</th><th>Shahar</th><th className="n">Summa</th><th>Sana</th><th></th></tr></thead>
          <tbody>{rows.map(r => <tr key={r.i}><td>{r.first_name} {r.last_name}</td><td>{showPhone(r.phone)}</td><td>{r.city}</td><td className="n">{r.amount ? som(r.amount) : ''}</td><td>{r.paid_at ? fmtDate(r.paid_at) : ''}</td>
            <td>{r.problems.length ? <span className="pill bad">xato: {r.problems.join(', ')}</span> : <span className="pill ok">tayyor</span>}</td></tr>)}</tbody></table></div>
      </div>}
      {err && <p className="err">{err}</p>}
      {res && <div className="card"><h2>Natija</h2>
        <p>{res.filter(r => r.ok).length} ta qo'shildi · Meta'ga ketdi: {res.filter(r => r.meta === 'sent').length} · CSV kerak: {res.filter(r => r.meta === 'csv').length}</p>
        {res.filter(r => !r.ok).map((r, i) => <div key={i} className="mut">{showPhone(normPhone(r.phone))}: {r.error}</div>)}
      </div>}
    </div>
  );
}
