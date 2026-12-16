'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from './api';
import { STAGES, showPhone, som, CATEGORIES, fmtDateTime, fmtDate } from '@/lib/util';
import { SourceBadge } from './SourceBadge';

type Lead = any;
const NEXT: Record<string, string> = { new: 'contact', contact: 'thinking', thinking: 'paid', paid: 'studying', studying: 'graduated' };

export default function Board() {
  const sp = useSearchParams(), router = useRouter();
  const today = sp.get('today') === '1';
  const [me, setMe] = useState<any>(null), [users, setUsers] = useState<any[]>([]), [sources, setSources] = useState<string[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]), [loading, setLoading] = useState(true), [err, setErr] = useState('');
  const [q, setQ] = useState(sp.get('q') || ''), [who, setWho] = useState(''), [src, setSrc] = useState(''), [add, setAdd] = useState<string | false>(false);
  const [drag, setDrag] = useState<number | null>(null), [over, setOver] = useState(''), [view, setView] = useState<'kanban' | 'list'>('kanban');
  const tm = useRef<any>(null);

  const load = async (qs = q) => {
    try {
      const p = new URLSearchParams();
      if (qs.trim()) p.set('q', qs.trim());
      if (who === 'me') p.set('mine', '1'); else if (who) p.set('assignee', who);
      if (src) p.set('source', src);
      if (today) p.set('today', '1');
      const j = await api('/api/leads?' + p); setLeads(j.leads); setErr('');
    } catch (x: any) { setErr(x.message); }
    setLoading(false);
  };
  useEffect(() => { api('/api/me').then(j => { setMe(j.me); setUsers(j.users); setSources(j.sources || []); if (j.me.role !== 'admin') setWho('me'); }).catch(() => {}); }, []);
  useEffect(() => { load(); const i = setInterval(() => load(), 30000); return () => clearInterval(i); }, [who, src, today]);
  useEffect(() => { const v = sp.get('q'); if (v != null && v !== q) { setQ(v); load(v); } }, [sp]);
  const onQ = (v: string) => { setQ(v); clearTimeout(tm.current); tm.current = setTimeout(() => load(v), 350); };

  const cols = useMemo(() => STAGES.map(s => ({ ...s, items: leads.filter(l => l.stage === s.id) })), [leads]);

  const move = async (id: number, stage: string) => {
    const l = leads.find(x => x.id === id); if (!l || l.stage === stage) return;
    setLeads(ls => ls.map(x => x.id === id ? { ...x, stage } : x));
    try { await api('/api/leads/' + id, { method: 'PATCH', body: { stage } }); } catch (x: any) { setErr(x.message); load(); }
  };

  const MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
  const short = (d: any) => { const x = new Date(d); return `${x.getDate()} ${MON[x.getMonth()]}`; };
  const ini = (n: string) => (n || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const amount = (l: Lead) => l.course_price != null ? l.course_price : l.paid || 0;

  const card = (l: Lead, dnd = false) => {
    const debt = l.course_price != null ? l.course_price - l.paid : 0;
    const late = l.next_action_at && new Date(l.next_action_at) < new Date();
    const nx = NEXT[l.stage];
    return (
      <div key={l.id} className="kc" draggable={dnd} onDragStart={dnd ? () => setDrag(l.id) : undefined} onDragEnd={dnd ? () => setDrag(null) : undefined}
        style={{ opacity: drag === l.id ? .5 : 1 }}>
        <Link href={'/leads/' + l.id} className="t">{l.first_name} {l.last_name}</Link>
        <div className="amt">{som(amount(l))}</div>
        <a href={'tel:+' + l.phone} className="who">{showPhone(l.phone)}</a>
        <div className="dt">{fmtDate(l.created_at)}{l.city ? ' · ' + l.city : ''}</div>
        <div className="tags">
          <SourceBadge l={l} />
          {l.course && <span className="pill">{l.course}</span>}
          {l.paid > 0 && debt <= 0 && <span className="pill ok">to'langan</span>}
          {debt > 0 && <span className="pill bad">qarz {som(debt)}</span>}
        </div>
        {(l.utm_content || l.utm_term) && <div className="dt" style={{ fontSize: 12, marginTop: 6 }}>📣 {[l.utm_content, l.utm_term].filter(Boolean).join(' · ')}</div>}
        {l.last_note && <div className="dt" style={{ fontSize: 12, color: '#535c69', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>💬 {l.last_note}</div>}
        <div className="ic">
          <span className={'ctr' + (late ? '' : ' z')} title={late ? 'Qayta aloqa kechikdi' : 'Kechikkan ish yo\'q'}>{late ? 1 : 0}</span>
          <a href={'tel:+' + l.phone} title="Qo'ng'iroq" aria-label="Qo'ng'iroq"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2" /></svg></a>
          <a href={`https://t.me/+${l.phone}`} target="_blank" rel="noopener" title="Telegram" aria-label="Telegram"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 4L3 11l6 2 2 6 3-4 5 4 2-15zM9 13l9-6" /></svg></a>
          <Link href={'/leads/' + l.id} title="Izohlar" aria-label="Izohlar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 5h16v11H9l-5 4V5z" /></svg></Link>
        </div>
        <div className="ft">
          <Link href={'/leads/' + l.id} className="add">+ Ish</Link>
          <span className={'when' + (late ? ' late' : '')}>{l.next_action_at ? short(l.next_action_at) : short(l.updated_at)}</span>
          <span className="av" title={l.assignee || 'Biriktirilmagan'}>{ini(l.assignee)}</span>
        </div>
        {nx && <button className="nx" onClick={() => move(l.id, nx)}>→ {STAGES.find(s => s.id === nx)!.name}</button>}
      </div>
    );
  };

  const filters = (
    <div className="row" style={{ marginBottom: 14 }}>
      <div className="vtabs">
        <button className={!today && view === 'kanban' ? 'on' : ''} onClick={() => { setView('kanban'); if (today) router.push('/'); }}>Kanban</button>
        <button className={!today && view === 'list' ? 'on' : ''} onClick={() => { setView('list'); if (today) router.push('/'); }}>Ro'yxat</button>
        <button className={today ? 'on' : ''} onClick={() => router.push('/?today=1')}>Bugungi ishlar</button>
      </div>
      <select className="pillsel" value={who} onChange={e => setWho(e.target.value)} style={{ flex: '0 1 190px', width: 'auto' }}>
        <option value="">Barcha xodimlar</option><option value="me">Faqat meniki</option>
        {users.filter(u => u.active).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
      </select>
      <select className="pillsel" value={src} onChange={e => setSrc(e.target.value)} style={{ flex: '0 1 170px', width: 'auto' }}>
        <option value="">Barcha kanallar</option>
        {sources.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    </div>
  );
  const header = (title: string) => (
    <div className="row" style={{ marginBottom: 14, gap: 12 }}>
      <h1 style={{ margin: 0, fontSize: 30 }}>{title}</h1>
      <button className="pri" onClick={() => setAdd('new')}>+ Yaratish</button>
      <input className="srch" placeholder="Qidirish: ism, telefon, reklama…" value={q} onChange={e => onQ(e.target.value)} style={{ flex: '1 1 260px', width: 'auto', maxWidth: 620 }} />
    </div>
  );

  // Bugungi ishlar: vaqti kelgan qayta aloqalar ro'yxati, eng kech qolgani tepada
  if (today) {
    const list = [...leads].sort((a, b) => +new Date(a.next_action_at) - +new Date(b.next_action_at));
    const late = list.filter(l => new Date(l.next_action_at) < new Date());
    return (
      <div className="wrap" style={{ maxWidth: 'none' }}>
        {header('Bugungi ishlar')}
        {filters}
        {err && <p className="err">{err}</p>}
        {loading ? <p className="mut">Yuklanmoqda…</p> : <>
          <p className="mut">{list.length} ta qayta aloqa{late.length ? ` · ${late.length} tasi kechikkan` : ''}</p>
          {list.length === 0 && <div className="card"><b>Bugun uchun qayta aloqa yo'q 👍</b><p className="mut" style={{ margin: '6px 0 0' }}>Lead kartasida "Qayta aloqa" tugmalari bilan keyingi qo'ng'iroq vaqtini belgilasangiz, u shu yerda chiqadi.</p></div>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,300px),1fr))', gap: 12 }}>{list.map(l => card(l))}</div>
        </>}
        {add && <NewLead users={users} me={me} stage="new" onClose={() => setAdd(false)} onDone={(id: number) => router.push('/leads/' + id)} />}
      </div>
    );
  }

  return (
    <div className="wrap" style={{ maxWidth: 'none' }}>
      {header('Sotuvlar')}
      {filters}
      {err && <p className="err">{err}</p>}
      {loading ? <p className="mut">Yuklanmoqda…</p> : view === 'list' ? (
        <div className="scroll"><table className="ltable stack">
          <thead><tr><th>Mijoz</th><th>Telefon</th><th>Bosqich</th><th>Kanal / reklama</th><th className="n">Summa</th><th className="n">Qarz</th><th>Qayta aloqa</th><th>Mas'ul</th></tr></thead>
          <tbody>{leads.map(l => { const st = STAGES.find(s => s.id === l.stage); const debt = l.course_price != null ? l.course_price - l.paid : 0; const late = l.next_action_at && new Date(l.next_action_at) < new Date();
            return <tr key={l.id} onClick={() => router.push('/leads/' + l.id)} style={{ cursor: 'pointer' }}>
              <td><b>{l.first_name} {l.last_name}</b></td><td>{showPhone(l.phone)}</td>
              <td><span className="pill" style={{ background: st?.color, color: '#fff' }}>{st?.name}</span></td>
              <td><SourceBadge l={l} /> <span className="mut">{l.utm_content || ''}</span></td>
              <td className="n">{som(amount(l))}</td><td className="n" style={{ color: debt > 0 ? 'var(--bad)' : 'inherit' }}>{debt > 0 ? som(debt) : '—'}</td>
              <td style={{ color: late ? 'var(--bad)' : 'inherit' }}>{l.next_action_at ? fmtDateTime(l.next_action_at) : '—'}</td><td>{l.assignee || '—'}</td></tr>; })}</tbody>
        </table></div>
      ) : (
        <div className="kb">
          {cols.map(c => {
            const sum = c.items.reduce((a: number, l: Lead) => a + amount(l), 0);
            return (
              <section key={c.id} className={'kcol' + (over === c.id ? ' over' : '')}
                onDragOver={e => { e.preventDefault(); setOver(c.id); }} onDragLeave={() => setOver('')}
                onDrop={e => { e.preventDefault(); setOver(''); if (drag) move(drag, c.id); setDrag(null); }}>
                <div className="khead" style={{ background: c.color }}>{c.name}<span className="cnt">{c.items.length}</span></div>
                <div className="ksum">{String(Math.round(sum)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} <small>so'm</small></div>
                <button className="kadd" onClick={() => setAdd(c.id)} aria-label="Lead qo'shish">+</button>
                {c.items.map((l: Lead) => card(l, true))}
              </section>
            );
          })}
        </div>
      )}
      {add && <NewLead users={users} me={me} stage={add === 'new' ? 'new' : add} onClose={() => setAdd(false)} onDone={(id: number) => router.push('/leads/' + id)} />}
    </div>
  );
}

function NewLead({ users, me, stage, onClose, onDone }: any) {
  const [f, setF] = useState<any>({ first_name: '', last_name: '', phone: '', city: '', category: 'B', note: '', source: 'qo\'ng\'iroq', assignee_id: me?.id || '' });
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [dupe, setDupe] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const j = await api('/api/leads', { body: { ...f, assignee_id: Number(f.assignee_id) || null, force: dupe } }); if (stage && stage !== 'new') await api('/api/leads/' + j.id, { method: 'PATCH', body: { stage } }); onDone(j.id); }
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
          <div><label>Qayerdan keldi</label><select value={f.source} onChange={set('source')}>{["qo'ng'iroq", 'instagram', 'facebook', 'telegram', 'tanish orqali', 'ofisga keldi', 'boshqa'].map(s => <option key={s}>{s}</option>)}</select></div>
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
