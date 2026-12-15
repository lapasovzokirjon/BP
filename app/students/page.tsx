'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api } from '@/components/api';
import { som, fmtDate, showPhone, daysAgo } from '@/lib/util';

const FILTERS: [string, string][] = [
  ['studying', "O'qiyotganlar"], ['debt', 'Qarzdorlar'], ['ending', 'Tugashiga 14 kun qolgan'],
  ['exam', 'Imtihon 7 kun ichida'], ['finished', 'Tugagan, hujjat berilmagan'], ['docs', 'Hujjat berilgan'], ['all', 'Hammasi'],
];

export default function Students() {
  const [rows, setRows] = useState<any[] | null>(null), [err, setErr] = useState('');
  const [flt, setFlt] = useState('studying'), [course, setCourse] = useState(''), [q, setQ] = useState('');
  useEffect(() => { api('/api/students').then(j => setRows(j.students)).catch(x => setErr(x.message)); }, []);

  const all = useMemo(() => (rows || []).map(r => {
    const debt = r.price != null ? r.price - r.paid : 0;
    const left = r.study_end ? -daysAgo(r.study_end) : null;
    const exam = r.exam_date ? -daysAgo(r.exam_date) : null;
    return { ...r, debt, left, exam, finished: left != null && left < 0 };
  }), [rows]);
  const courses = useMemo(() => Array.from(new Set(all.map(r => r.course).filter(Boolean))), [all]);
  const test = (r: any) => {
    if (flt === 'studying') return !r.docs_given_at && !r.finished && r.stage !== 'lost';
    if (flt === 'debt') return r.debt > 0;
    if (flt === 'ending') return !r.docs_given_at && r.left != null && r.left >= 0 && r.left <= 14;
    if (flt === 'exam') return r.exam != null && r.exam >= 0 && r.exam <= 7;
    if (flt === 'finished') return r.finished && !r.docs_given_at;
    if (flt === 'docs') return !!r.docs_given_at;
    return true;
  };
  const list = all.filter(r => test(r) && (!course || r.course === course) &&
    (!q.trim() || `${r.first_name} ${r.last_name} ${r.phone} ${r.city}`.toLowerCase().includes(q.trim().toLowerCase().replace(/^\+/, ''))));
  const totalDebt = all.reduce((a, r) => a + Math.max(0, r.debt), 0);
  const debtors = all.filter(r => r.debt > 0).length;
  const listDebt = list.reduce((a, r) => a + Math.max(0, r.debt), 0);

  return (
    <div className="wrap">
      <h1>O'quvchilar</h1>
      {err && <p className="err">{err}</p>}
      {!rows ? <p className="mut">Yuklanmoqda…</p> : <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, marginBottom: 12 }}>
          <div className="card" style={{ background: '#fdeceb', borderColor: '#f3c1bd' }}><div className="mut" style={{ color: '#8a1f1a' }}>Jami qarz</div><b style={{ fontSize: 22, color: '#d9362f' }}>{som(totalDebt)}</b><div className="mut" style={{ color: '#8a1f1a' }}>{debtors} ta qarzdor</div></div>
          <div className="card"><div className="mut">O'qiyapti</div><b style={{ fontSize: 22 }}>{all.filter(r => !r.docs_given_at && !r.finished && r.stage !== 'lost').length}</b></div>
          <div className="card"><div className="mut">14 kunda tugaydi</div><b style={{ fontSize: 22 }}>{all.filter(r => !r.docs_given_at && r.left != null && r.left >= 0 && r.left <= 14).length}</b></div>
          <div className="card"><div className="mut">Tugagan, hujjat kutmoqda</div><b style={{ fontSize: 22 }}>{all.filter(r => r.finished && !r.docs_given_at).length}</b></div>
        </div>
        <div className="chips">{FILTERS.map(([k, t]) => <button key={k} className="sm" onClick={() => setFlt(k)} style={flt === k ? { background: '#16202c', color: '#fff' } : {}}>{t}</button>)}</div>
        <div className="row" style={{ marginBottom: 10 }}>
          <input placeholder="Ism yoki telefon" value={q} onChange={e => setQ(e.target.value)} style={{ flex: '1 1 200px', width: 'auto' }} />
          <select value={course} onChange={e => setCourse(e.target.value)} style={{ flex: '0 1 260px', width: 'auto' }}><option value="">Barcha kurslar</option>{courses.map(c => <option key={c}>{c}</option>)}</select>
        </div>
        <p className="mut">{list.length} ta{listDebt > 0 ? ` · qarz ${som(listDebt)}` : ''}</p>
        {list.length === 0 ? <p className="mut">Bu ro'yxatda o'quvchi yo'q. O'quvchini lead kartasidagi "O'qish" bo'limida kursga yozing.</p> :
          <div className="card scroll" style={{ padding: 0 }}>
            <table className="stack">
              <thead><tr><th>O'quvchi</th><th>Kurs</th><th>Boshlanish</th><th>Tugash</th><th>Imtihon</th><th className="n">Narx</th><th className="n">To'langan</th><th className="n">Qarz</th><th>Hujjat</th></tr></thead>
              <tbody>{list.map(r => <tr key={r.id}>
                <td><Link href={'/leads/' + r.id}><b>{r.first_name} {r.last_name}</b></Link><div className="mut">{showPhone(r.phone)}</div></td>
                <td>{r.course}</td>
                <td>{fmtDate(r.study_start)}</td>
                <td>{r.study_end ? <span className={'pill ' + (r.finished ? 'ok' : r.left <= 14 ? 'warn' : '')}>{fmtDate(r.study_end)}{!r.finished ? ` · ${r.left} kun` : ''}</span> : '—'}</td>
                <td>{r.exam_date ? <span className={'pill ' + (r.exam >= 0 && r.exam <= 7 ? 'warn' : '')}>{fmtDate(r.exam_date)}</span> : '—'}</td>
                <td className="n">{r.price != null ? som(r.price) : '—'}</td>
                <td className="n">{som(r.paid)}</td>
                <td className="n" style={{ color: r.debt > 0 ? 'var(--bad)' : 'var(--ok)', fontWeight: 700 }}>{r.debt > 0 ? som(r.debt) : '✓'}</td>
                <td>{r.docs_given_at ? <span className="pill ok">{fmtDate(r.docs_given_at)}</span> : r.debt > 0 ? <span className="pill bad">qarz bor</span> : <span className="pill">berilmagan</span>}</td>
              </tr>)}</tbody>
            </table>
          </div>}
      </>}
    </div>
  );
}
