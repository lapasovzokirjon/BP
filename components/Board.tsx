'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from './api';
import { STAGES, showPhone, som, CATEGORIES, fmtDateTime } from '@/lib/util';

type Lead = any;

export default function Board() {
  const sp = useSearchParams(), router = useRouter();
  const today = sp.get('today') === '1';
  const [me, setMe] = useState<any>(null), [users, setUsers] = useState<any[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]), [loading, setLoading] = useState(true), [err, setErr] = useState('');
  const [q, setQ] = useState(''), [who, setWho] = useState(''), [add, setAdd] = useState(false);
  const [drag, setDrag] = useState<number | null>(null), [over, setOver] = useState(''), [mst, setMst] = useState('new');
  const tm = useRef<any>(null);

  const load = async (qs = q) => {
    try {
      const p = new URLSearchParams();
      if (qs.trim()) p.set('q', qs.trim());
      if (who === 'me') p.set('mine', '1'); else if (who) p.set('assignee', who);
      if (today) p.set('today', '1');
      const j = await api('/api/leads?' + p); setLeads(j.leads); setErr('');
    } catch (x: any) { setErr(x.message); }
    setLoading(false);
  };
  useEffect(() => { api('/api/me').then(j => { setMe(j.me); setUsers(j.users); }).catch(() => {}); }, []);
  useEffect(() => { load(); const i = setInterval(() => load(), 30000); return () => clearInterval(i); }, [who, today]);
  const onQ = (v: string) => { setQ(v); clearTimeout(tm.current); tm.current = setTimeout(() => load(v), 350); };

  const cols = useMemo(() => STAGES.map(s => ({ ...s, items: leads.filter(l => l.stage === s.id) })), [leads]);

  const move = async (id: number, stage: string) => {
    const l = leads.find(x => x.id === id); if (!l || l.stage === stage) return;
    setLeads(ls => ls.map(x => x.id === id ? { ...x, stage } : x));
    try { await api('/api/leads/' + id, { method: 'PATCH', body: { stage } }); } catch (x: any) { setErr(x.message); load(); }
  };

  const card = (l: Lead, dnd = false) => (
    <Link key={l.id} href={'/leads/' + l.id} draggable={dnd} onDragStart={dnd ? () => setDrag(l.id) : undefined} onDragEnd={dnd ? () => setDrag(null) : undefined}
      style={{ display: 'block', background: '#fff', borderRadius: 10, padding: 10, marginBottom: 8, color: 'inherit', border: '1px solid var(--line)', opacity: drag === l.id ? .5 : 1 }}>
      <div style={{ fontWeight: 700 }}>{l.first_name} {l.last_name}</div>
      <div className="mut">{showPhone(l.phone)}{l.city ? ' · ' + l.city : ''}</div>
      <div className="row" style={{ gap: 4, marginTop: 6 }}>
        {l.category && <span className="pill">{l.category}</span>}
        {l.paid > 0 && <span className="pill ok">{som(l.paid)}</span>}
        {l.next_action_at && <span className={'pill ' + (new Date(l.next_action_at) < new Date() ? 'bad' : 'warn')}>⏰ {fmtDateTime(l.next_action_at)}</span>}
      </div>
      <div className="mut" style={{ marginTop: 4 }}>{l.assignee || 'Biriktirilmagan'}{l.utm_campaign ? ' · ' + l.utm_campaign : ''}</div>
    </Link>
  );

  return (
    <div className="wrap" style={{ maxWidth: 'none' }}>
      <div className="row" style={{ marginBottom: 12 }}>
        <h1 style={{ margin: 0, marginRight: 'auto' }}>{today ? 'Bugungi ishlar' : 'Voronka'}</h1>
        <button className="pri" onClick={() => setAdd(true)}>+ Yangi lead</button>
      </div>
      <div className="row" style={{ marginBottom: 12 }}>
        <input placeholder="Ism, telefon, shahar yoki kampaniya" value={q} onChange={e => onQ(e.target.value)} style={{ flex: '1 1 240px', width: 'auto' }} />
        <select value={who} onChange={e => setWho(e.target.value)} style={{ flex: '0 1 200px', width: 'auto' }}>
          <option value="">Barcha xodimlar</option><option value="me">Faqat meniki</option>
          {users.filter(u => u.active).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        {today && <button onClick={() => router.push('/')}>Butun voronka</button>}
      </div>
      {err && <p className="err">{err}</p>}
      {!loading && <div className="mob">
        <div className="chips">{cols.map(c => <button key={c.id} className="sm" onClick={() => setMst(c.id)}
          style={mst === c.id ? { background: c.color, borderColor: c.color, color: '#fff' } : {}}>{c.name} · {c.items.length}</button>)}</div>
        {(cols.find(c => c.id === mst)?.items || []).map((l: Lead) => card(l))}
        {!(cols.find(c => c.id === mst)?.items.length) && <p className="mut">Bu bosqichda lead yo'q</p>}
      </div>}
      {loading ? <p className="mut">Yuklanmoqda…</p> :
        <div className="desk" style={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(260px,1fr)', gap: 10, overflowX: 'auto', paddingBottom: 12, scrollSnapType: 'x mandatory' }}>
          {cols.map(c => {
            const sum = c.items.reduce((a: number, l: Lead) => a + (l.paid || 0), 0);
            return (
              <section key={c.id}
                onDragOver={e => { e.preventDefault(); setOver(c.id); }} onDragLeave={() => setOver('')}
                onDrop={e => { e.preventDefault(); setOver(''); if (drag) move(drag, c.id); setDrag(null); }}
                style={{ background: over === c.id ? '#e6edf8' : '#e9edf2', borderRadius: 12, padding: 8, scrollSnapAlign: 'start', minHeight: 200 }}>
                <div style={{ borderTop: `4px solid ${c.color}`, borderRadius: 4, padding: '6px 4px 8px' }}>
                  <b>{c.name}</b> <span className="pill">{c.items.length}</span>
                  {sum > 0 && <div className="mut">{som(sum)}</div>}
                </div>
                {c.items.map((l: Lead) => card(l, true))}
              </section>
            );
          })}
        </div>}
      {add && <NewLead users={users} me={me} onClose={() => setAdd(false)} onDone={(id: number) => router.push('/leads/' + id)} />}
    </div>
  );
}

function NewLead({ users, me, onClose, onDone }: any) {
  const [f, setF] = useState<any>({ first_name: '', last_name: '', phone: '', city: '', category: 'B', note: '', assignee_id: me?.id || '' });
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [dupe, setDupe] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const j = await api('/api/leads', { body: { ...f, assignee_id: Number(f.assignee_id) || null, force: dupe } }); onDone(j.id); }
    catch (x: any) { setErr(x.message); if (x.message.includes('lead bor')) setDupe(true); setBusy(false); }
  };
  return (
    <div className="modal" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="card" onSubmit={save}>
        <h2>Yangi lead</h2>
        <div className="grid2">
          <div><label>Ism *</label><input value={f.first_name} onChange={set('first_name')} autoFocus /></div>
          <div><label>Familiya</label><input value={f.last_name} onChange={set('last_name')} /></div>
          <div><label>Telefon *</label><input type="tel" inputMode="tel" placeholder="90 123 45 67" value={f.phone} onChange={set('phone')} /></div>
          <div><label>Shahar / tuman</label><input value={f.city} onChange={set('city')} /></div>
          <div><label>Toifa</label><select value={f.category} onChange={set('category')}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
          <div><label>Mas'ul</label><select value={f.assignee_id} onChange={set('assignee_id')}><option value="">—</option>{users.filter((u: any) => u.active).map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
        </div>
        <label>Izoh</label><textarea value={f.note} onChange={set('note')} />
        <p className="err">{err}</p>
        <div className="row"><button className="pri" disabled={busy}>{dupe ? 'Baribir qo\'shish' : 'Saqlash'}</button><button type="button" onClick={onClose}>Bekor qilish</button></div>
      </form>
    </div>
  );
}
