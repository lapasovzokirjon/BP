'use client';
import { useEffect, useState } from 'react';
import { api } from '@/components/api';
import { som, todayTZ, STAGES, fmtDate } from '@/lib/util';

const shift = (ymd: string, days: number) => { const d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

export default function Reports() {
  const t = todayTZ();
  const presets: [string, string, string][] = [
    ['Bu oy', t.slice(0, 8) + '01', t],
    ["O'tgan oy", shift(t.slice(0, 8) + '01', -1).slice(0, 8) + '01', shift(t.slice(0, 8) + '01', -1)],
    ['7 kun', shift(t, -6), t], ['30 kun', shift(t, -29), t], ['90 kun', shift(t, -89), t],
  ];
  const [from, setFrom] = useState(presets[0][1]), [to, setTo] = useState(t);
  const [r, setR] = useState<any>(null), [err, setErr] = useState('');
  useEffect(() => { setR(null); api(`/api/reports?from=${from}&to=${to}`).then(setR).catch(x => setErr(x.message)); }, [from, to]);
  const maxRev = r ? Math.max(1, ...r.byDay.map((d: any) => d.revenue)) : 1;
  const maxLeads = r ? Math.max(1, ...r.byDay.map((d: any) => d.leads)) : 1;
  const conv = r && r.leads ? Math.round(r.buyersFromLeads / r.leads * 1000) / 10 : 0;

  return (
    <div className="wrap">
      <h1>Hisobot</h1>
      <div className="row" style={{ marginBottom: 12 }}>
        {presets.map(p => <button key={p[0]} className="sm" onClick={() => { setFrom(p[1]); setTo(p[2]); }} style={from === p[1] && to === p[2] ? { background: '#16202c', color: '#fff' } : {}}>{p[0]}</button>)}
        <input type="date" value={from} onChange={e => setFrom(e.target.value)} style={{ width: 'auto' }} />
        <span>—</span>
        <input type="date" value={to} onChange={e => setTo(e.target.value)} style={{ width: 'auto' }} />
      </div>
      {err && <p className="err">{err}</p>}
      {!r ? <p className="mut">Hisoblanmoqda…</p> : <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, marginBottom: 12 }}>
          <div className="card" style={{ background: '#ffd84a', border: 0 }}><div className="mut" style={{ color: '#4a4020' }}>Tushum</div><b style={{ fontSize: 24 }}>{som(r.revenue)}</b><div className="mut" style={{ color: '#4a4020' }}>{r.payments} ta to'lov</div></div>
          <div className="card"><div className="mut">Yangi leadlar</div><b style={{ fontSize: 24 }}>{r.leads}</b></div>
          <div className="card"><div className="mut">Sotib olganlar (shu leadlardan)</div><b style={{ fontSize: 24 }}>{r.buyersFromLeads}</b><div className="mut">Konversiya {conv}%</div></div>
          <div className="card"><div className="mut">O'rtacha chek</div><b style={{ fontSize: 24 }}>{som(r.buyers ? r.revenue / r.buyers : 0)}</b></div>
          <a href="/students" className="card" style={{ background: '#fdeceb', borderColor: '#f3c1bd', color: 'inherit' }}><div className="mut" style={{ color: '#8a1f1a' }}>Jami qarz (hozir)</div><b style={{ fontSize: 24, color: '#d9362f' }}>{som(r.debt.total)}</b><div className="mut" style={{ color: '#8a1f1a' }}>{r.debt.debtors} ta qarzdor →</div></a>
        </div>
        {r.byCourse.length > 0 && <div className="card scroll" style={{ marginBottom: 12 }}><h2>Kurslar (shu davrda boshlaganlar)</h2><table>
          <thead><tr><th>Kurs</th><th className="n">O'quvchi</th><th className="n">Shartnoma</th><th className="n">To'langan</th><th className="n">Qarz</th></tr></thead>
          <tbody>{r.byCourse.map((c: any) => <tr key={c.name}><td>{c.name}</td><td className="n">{c.students}</td><td className="n">{som(c.contract)}</td><td className="n">{som(c.paid)}</td><td className="n" style={{ color: c.contract - c.paid > 0 ? 'var(--bad)' : 'inherit' }}>{som(Math.max(0, c.contract - c.paid))}</td></tr>)}</tbody>
        </table></div>}

        <div className="card" style={{ marginBottom: 12 }}>
          <h2>Kunlar kesimida</h2>
          <div className="mut" style={{ marginBottom: 6 }}><span style={{ display: 'inline-block', width: 10, height: 10, background: '#12a150', borderRadius: 2 }} /> tushum &nbsp; <span style={{ display: 'inline-block', width: 10, height: 10, background: '#9bbcff', borderRadius: 2 }} /> leadlar</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 160, overflowX: 'auto' }}>
            {r.byDay.map((d: any) => <div key={d.day} title={`${fmtDate(d.day)}: ${d.leads} lead, ${som(d.revenue)}`} style={{ flex: '1 0 8px', display: 'flex', gap: 1, alignItems: 'flex-end', height: '100%' }}>
              <div style={{ flex: 1, background: '#12a150', height: `${d.revenue / maxRev * 100}%`, minHeight: d.revenue ? 2 : 0, borderRadius: '2px 2px 0 0' }} />
              <div style={{ flex: 1, background: '#9bbcff', height: `${d.leads / maxLeads * 100}%`, minHeight: d.leads ? 2 : 0, borderRadius: '2px 2px 0 0' }} />
            </div>)}
          </div>
          <div className="row mut" style={{ justifyContent: 'space-between' }}><span>{fmtDate(r.from)}</span><span>{fmtDate(r.to)}</span></div>
        </div>

        <SourceTabs r={r} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,420px),1fr))', gap: 12, marginBottom: 12 }}>
          <Table title="Xodimlar" rows={r.byMgr} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,300px),1fr))', gap: 12, marginBottom: 12 }}>
          <div className="card"><h2>Shu davr leadlari qayerda</h2>
            {STAGES.map(s => { const n = r.stages.find((x: any) => x.stage === s.id)?.n || 0; return <div key={s.id} style={{ marginBottom: 6 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}><span>{s.name}</span><b>{n}</b></div>
              <div style={{ height: 6, background: '#eef1f5', borderRadius: 3 }}><div style={{ height: 6, width: `${r.leads ? n / r.leads * 100 : 0}%`, background: s.color, borderRadius: 3 }} /></div>
            </div>; })}
          </div>
          <div className="card"><h2>Meta Purchase holati</h2>
            {r.meta.length === 0 && <p className="mut">Bu davrda to'lov yo'q</p>}
            {r.meta.map((m: any) => <div key={m.status} className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}><span>{({ sent: "Meta'ga ketdi", csv: 'CSV orqali yuklash kerak', error: 'Xato', skipped: 'Meta sozlanmagan', pending: 'Kutilmoqda' } as any)[m.status] || m.status}</span><b>{m.n}</b></div>)}
            <h2 style={{ marginTop: 16 }}>Yuklab olish</h2>
            <div style={{ display: 'grid', gap: 8 }}>
              <a href="/api/export?type=purchase"><button style={{ width: '100%' }}>Purchase CSV (Events Manager, 62 kun)</button></a>
              <a href="/api/export?type=audience"><button style={{ width: '100%' }}>Mijozlar ro'yxati (Custom Audience)</button></a>
              <a href="/api/export?type=all"><button style={{ width: '100%' }}>Barcha leadlar (Excel uchun)</button></a>
            </div>
          </div>
        </div>
      </>}
    </div>
  );
}

function Table({ title, rows }: { title: string; rows: any[] }) {
  return <div className="card"><h2>{title}</h2><div className="scroll"><table>
    <thead><tr><th>Nomi</th><th className="n">Lead</th><th className="n">Sotuv</th><th className="n">Konv.</th><th className="n">Tushum</th></tr></thead>
    <tbody>{rows.length === 0 ? <tr><td colSpan={5} className="mut">Ma'lumot yo'q</td></tr> : rows.map(x => <tr key={x.name}>
      <td>{x.name}</td><td className="n">{x.leads}</td><td className="n">{x.buyers}</td>
      <td className="n">{x.leads ? Math.round(x.buyers / x.leads * 100) : 0}%</td><td className="n">{som(x.revenue)}</td></tr>)}</tbody>
  </table></div></div>;
}

function SourceTabs({ r }: { r: any }) {
  const tabs: [string, string, any[]][] = [['ch', 'Kanal', r.byChannel], ['camp', 'Kampaniya', r.byCamp], ['ad', 'Reklama', r.byAd], ['cr', 'Kreativ / auditoriya', r.byCreative]];
  const [t, setT] = useState('ch');
  const rows = tabs.find(x => x[0] === t)![2] || [];
  return <div className="card scroll" style={{ marginBottom: 12 }}>
    <div className="row" style={{ marginBottom: 10 }}><h2 style={{ margin: 0, marginRight: 'auto' }}>Qaysi reklamadan keldi</h2>
      {tabs.map(([k, n]) => <button key={k} className="sm" onClick={() => setT(k)} style={t === k ? { background: '#2fc6f6', borderColor: '#2fc6f6', color: '#fff' } : {}}>{n}</button>)}</div>
    <table className="stack">
      <thead><tr><th>Nomi</th><th className="n">Lead</th><th className="n">Sotuv</th><th className="n">Konversiya</th><th className="n">Tushum</th><th className="n">Qarz</th></tr></thead>
      <tbody>{rows.length === 0 ? <tr><td colSpan={6} className="mut">Ma'lumot yo'q</td></tr> : rows.map((x: any) => <tr key={x.name}>
        <td>{x.name}</td><td className="n">{x.leads}</td><td className="n">{x.buyers}</td>
        <td className="n">{x.leads ? Math.round(x.buyers / x.leads * 100) : 0}%</td><td className="n">{som(x.revenue)}</td>
        <td className="n" style={{ color: x.debt > 0 ? 'var(--bad)' : 'inherit' }}>{x.debt != null ? som(x.debt) : '—'}</td></tr>)}</tbody>
    </table>
  </div>;
}
