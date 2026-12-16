'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from './api';
import { STAGES, showPhone, som, CATEGORIES, fmtDateTime } from '@/lib/util';
import { SourceBadge } from './SourceBadge';

type Lead = any;
const NEXT: Record<string, string> = { new: 'contact', contact: 'thinking', thinking: 'paid', paid: 'studying', studying: 'graduated' };

export default function Board() {
  const sp = useSearchParams(), router = useRouter();
  const today = sp.get('today') === '1';
  const [me, setMe] = useState<any>(null), [users, setUsers] = useState<any[]>([]), [sources, setSources] = useState<string[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]), [loading, setLoading] = useState(true), [err, setErr] = useState('');
  const [q, setQ] = useState(sp.get('q') || ''), [who, setWho] = useState(''), [src, setSrc] = useState(''), [add, setAdd] = useState<string | false>(false);
  const [drag, setDrag] = useState<number | null>(null), [over, setOver] = useState(''), [mst, setMst] = useState('new');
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
  // Telefonda: tanlangan bosqich bo'sh bo'lsa, leadi bor birinchi bosqichni ochadi
  const picked = useRef(false);
  useEffect(() => { document.querySelector('.mob .chips [data-on="1"]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [mst]);
  useEffect(() => { if (!picked.current && leads.length) { const c = cols.find(c => c.items.length); if (c) setMst(c.id); picked.current = true; } }, [cols]);

  const move = async (id: number, stage: string) => {
    const l = leads.find(x => x.id === id); if (!l || l.stage === stage) return;
    setLeads(ls => ls.map(x => x.id === id ? { ...x, stage } : x));
    try { await api('/api/leads/' + id, { method: 'PATCH', body: { stage } }); } catch (x: any) { setErr(x.message); load(); }
  };

  const card = (l: Lead, dnd = false) => {
    const debt = l.course_price != null ? l.course_price - l.paid : 0;
    const late = l.next_action_at && new Date(l.next_action_at) < new Date();
    const nx = NEXT[l.stage];
    return (
      <div key={l.id} className="kcard" draggable={dnd} onDragStart={dnd ? () => setDrag(l.id) : undefined} onDragEnd={dnd ? () => setDrag(null) : undefined}
        style={{ opacity: drag === l.id ? .5 : 1, borderLeftColor: STAGES.find(s => s.id === l.stage)?.color, cursor: dnd ? 'grab' : 'default' }}>
        <div className="row" style={{ gap: 6, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <Link href={'/leads/' + l.id} className="nm" style={{ flex: 1, minWidth: 0 }}>{l.first_name} {l.last_name}</Link>
          <a href={'tel:+' + l.phone} className="callbtn" title="Qo'ng'iroq" aria-label="Qo'ng'iroq qilish">📞</a>
        </div>
        <Link href={'/leads/' + l.id} style={{ color: 'inherit', display: 'block' }}>
          <div className="mut">{showPhone(l.phone)}{l.city ? ' · ' + l.city : ''}</div>
          <div className="row" style={{ gap: 4, marginTop: 6 }}>
            <SourceBadge l={l} />
            {l.course ? <span className="pill">{l.course}</span> : l.category && <span className="pill">{l.category}</span>}
            {l.paid > 0 && <span className="pill ok">{som(l.paid)}</span>}
            {debt > 0 && <span className="pill bad">qarz {som(debt)}</span>}
            {l.next_action_at && <span className={'pill ' + (late ? 'bad' : 'warn')}>⏰ {fmtDateTime(l.next_action_at)}</span>}
          </div>
          {(l.utm_content || l.utm_term) && <div className="mut" style={{ marginTop: 4, fontSize: 12 }}>📣 {[l.utm_content, l.utm_term].filter(Boolean).join(' · ')}</div>}
          {l.last_note && <div style={{ marginTop: 4, fontSize: 12, color: '#535c69', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>💬 {l.last_note}</div>}
          <div className="mut" style={{ marginTop: 4, fontSize: 12 }}>{l.assignee || 'Biriktirilmagan'}</div>
        </Link>
        {nx && <button className="sm nextbtn" onClick={() => move(l.id, nx)}>→ {STAGES.find(s => s.id === nx)!.name}</button>}
      </div>
    );
  };

  const filters = (
    <div className="row" style={{ marginBottom: 12 }}>
      <input placeholder="Ism, telefon, shahar yoki reklama nomi" value={q} onChange={e => onQ(e.target.value)} style={{ flex: '1 1 240px', width: 'auto' }} />
      <select value={who} onChange={e => setWho(e.target.value)} style={{ flex: '0 1 190px', width: 'auto' }}>
        <option value="">Barcha xodimlar</option><option value="me">Faqat meniki</option>
        {users.filter(u => u.active).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
      </select>
      <select value={src} onChange={e => setSrc(e.target.value)} style={{ flex: '0 1 170px', width: 'auto' }}>
        <option value="">Barcha kanallar</option>
        {sources.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    </div>
  );

  // Bugungi ishlar: vaqti kelgan qayta aloqalar ro'yxati, eng kech qolgani tepada
  if (today) {
    const list = [...leads].sort((a, b) => +new Date(a.next_action_at) - +new Date(b.next_action_at));
    const late = list.filter(l => new Date(l.next_action_at) < new Date());
    return (
      <div className="wrap">
        <div className="row" style={{ marginBottom: 12 }}>
          <h1 style={{ margin: 0, marginRight: 'auto' }}>Bugungi ishlar</h1>
          <button onClick={() => router.push('/')}>Voronkaga qaytish</button>
        </div>
        {filters}
        {err && <p className="err">{err}</p>}
        {loading ? <p className="mut">Yuklanmoqda…</p> : <>
          <p className="mut">{list.length} ta qayta aloqa{late.length ? ` · ${late.length} tasi kechikkan` : ''}</p>
          {list.length === 0 && <div className="card"><b>Bugun uchun qayta aloqa yo'q 👍</b><p className="mut" style={{ margin: '6px 0 0' }}>Lead kartasida "Qayta aloqa" tugmalari bilan keyingi qo'ng'iroq vaqtini belgilasangiz, u shu yerda chiqadi.</p></div>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,320px),1fr))', gap: 10 }}>{list.map(l => card(l))}</div>
        </>}
      </div>
    );
  }

  return (
    <div className="wrap" style={{ maxWidth: 'none' }}>
      <div className="row" style={{ marginBottom: 12 }}>
        <h1 style={{ margin: 0, marginRight: 'auto' }}>Sotuv voronkasi</h1>
        <button className="pri" onClick={() => setAdd('new')}>+ Yaratish</button>
      </div>
      {filters}
      {err && <p className="err">{err}</p>}
      {!loading && <div className="mob">
        <div className="chips">{cols.map(c => <button key={c.id} className="stg" data-on={mst === c.id ? '1' : '0'} onClick={() => { picked.current = true; setMst(c.id); }}
          style={{ background: c.color, opacity: mst === c.id ? 1 : .45, border: 0, minHeight: 34, marginBottom: 0 }}>{c.name}<span className="cnt">{c.items.length}</span></button>)}</div>
        {(cols.find(c => c.id === mst)?.items || []).map((l: Lead) => card(l))}
        {!(cols.find(c => c.id === mst)?.items.length) && <p className="mut">Bu bosqichda lead yo'q</p>}
      </div>}
      {loading ? <p className="mut">Yuklanmoqda…</p> :
        <div className="desk" style={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(270px,1fr)', gap: 10, overflowX: 'auto', paddingBottom: 12 }}>
          {cols.map(c => {
            const sum = c.items.reduce((a: number, l: Lead) => a + (l.paid || 0), 0);
            return (
              <section key={c.id}
                onDragOver={e => { e.preventDefault(); setOver(c.id); }} onDragLeave={() => setOver('')}
                onDrop={e => { e.preventDefault(); setOver(''); if (drag) move(drag, c.id); setDrag(null); }}
                style={{ background: over === c.id ? 'rgba(47,198,246,.15)' : 'transparent', outline: over === c.id ? '2px dashed #2fc6f6' : 'none', borderRadius: 4, padding: 2, minHeight: 300 }}>
                <div className="stg" style={{ background: c.color }}><span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</span><span className="cnt">{c.items.length}</span></div>
                <div className="stgsum">{sum > 0 ? som(sum) : <span className="mut">0 so'm</span>}</div>
                <button className="sm" style={{ width: '100%', marginBottom: 8, borderStyle: 'dashed', background: 'rgba(255,255,255,.6)' }} onClick={() => setAdd(c.id)}>+ Lead qo'shish</button>
                {c.items.map((l: Lead) => card(l, true))}
              </section>
            );
          })}
        </div>}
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
