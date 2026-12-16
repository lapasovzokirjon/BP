'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/components/api';
import StudyCard from '@/components/StudyCard';
import Touch from '@/components/Touch';
import { SourceBadge } from '@/components/SourceBadge';
import { STAGES, METHODS, CATEGORIES, showPhone, som, fmtDate, fmtDateTime, todayTZ, daysAgo } from '@/lib/util';

const META: Record<string, [string, string]> = {
  sent: ['ok', "Meta'ga ketdi"], csv: ['warn', 'CSV orqali yuklang'], error: ['bad', 'Meta xato'], skipped: ['warn', "Bot havolasi yo'q"], pending: ['', 'Kutilmoqda'],
};
const toLocalInput = (s: any) => { if (!s) return ''; const d = new Date(s); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

export default function LeadPage({ params }: { params: { id: string } }) {
  const id = params.id;
  const [d, setD] = useState<any>(null), [users, setUsers] = useState<any[]>([]), [me, setMe] = useState<any>(null);
  const [err, setErr] = useState(''), [msg, setMsg] = useState('');
  const [f, setF] = useState<any>({}), [edit, setEdit] = useState(false);
  const [pay, setPay] = useState({ amount: '', paid_at: todayTZ(), method: 'Naqd' }), [payBusy, setPayBusy] = useState(false);
  const [botLink, setBotLink] = useState(''), [comment, setComment] = useState(''), [lostAsk, setLostAsk] = useState(false), [lostReason, setLostReason] = useState('');

  const load = async () => {
    try { const j = await api('/api/leads/' + id); setD(j); setF(j.lead); setErr(''); } catch (x: any) { setErr(x.message); }
  };
  useEffect(() => { load(); api('/api/me').then(j => { setUsers(j.users); setMe(j.me); }).catch(() => {}); }, [id]);

  const patch = async (b: any, note?: string) => {
    try { await api('/api/leads/' + id, { method: 'PATCH', body: b }); if (note) flash(note); await load(); } catch (x: any) { setErr(x.message); }
  };
  const flash = (t: string) => { setMsg(t); setTimeout(() => setMsg(''), 3500); };

  if (!d) return <div className="wrap">{err ? <p className="err">{err}</p> : <p className="mut">Yuklanmoqda…</p>}</div>;
  const L = d.lead;
  const total = d.payments.reduce((a: number, p: any) => a + p.amount, 0);
  const setFld = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });

  const savePay = async (e: React.FormEvent) => {
    e.preventDefault(); setPayBusy(true); setErr('');
    try {
      const r = await api(`/api/leads/${id}/payments`, { body: pay });
      setPay({ amount: '', paid_at: todayTZ(), method: 'Naqd' });
      flash(r.meta.status === 'sent' ? "✅ To'lov saqlandi va Meta'ga yuborildi" : "To'lov saqlandi. " + (r.meta.error || ''));
      await load();
    } catch (x: any) { setErr(x.message); }
    setPayBusy(false);
  };
  const resend = async (pid: number) => {
    try { const r = await api(`/api/payments/${pid}`, { method: 'POST' }); flash(r.status === 'sent' ? "Meta'ga yuborildi" : r.error); await load(); } catch (x: any) { setErr(x.message); }
  };
  const delPay = async (pid: number) => { try { await api(`/api/payments/${pid}`, { method: 'DELETE' }); await load(); } catch (x: any) { setErr(x.message); } };
  const addComment = async (e: React.FormEvent) => {
    e.preventDefault(); if (!comment.trim()) return;
    try { await api(`/api/leads/${id}/comments`, { body: { text: comment } }); setComment(''); await load(); } catch (x: any) { setErr(x.message); }
  };
  const saveInfo = async () => { await patch({ first_name: f.first_name, last_name: f.last_name, phone: f.phone, city: f.city, license: f.license, category: f.category, note: f.note }, 'Saqlandi'); setEdit(false); };
  const setStage = (s: string) => { if (s === 'lost') { setLostAsk(true); return; } patch({ stage: s }); };
  const amt = Number(pay.amount.replace(/\D/g, '')) || 0;
  const payAge = daysAgo(pay.paid_at);

  return (
    <div className="wrap">
      <div className="row" style={{ marginBottom: 8 }}><Link href="/">← Voronka</Link><span className="mut">Lead #{L.id} · {fmtDateTime(L.created_at)}</span></div>
      <div className="row" style={{ alignItems: 'flex-end', marginBottom: 12 }}>
        <div style={{ marginRight: 'auto' }}>
          <h1 style={{ margin: 0 }}>{L.first_name} {L.last_name}</h1>
          <div style={{ fontSize: 17 }}><a href={'tel:+' + L.phone}>{showPhone(L.phone)}</a>{L.city ? ' · ' + L.city : ''}</div>
        </div>
        {total > 0 && <div className="card" style={{ background: '#ffd84a', border: 0, padding: '8px 14px' }}><div className="mut" style={{ color: '#4a4020' }}>To'langan</div><b style={{ fontSize: 20 }}>{som(total)}</b></div>}
        {L.course_price != null && Number(L.course_price) - total > 0 && <div className="card" style={{ background: '#fdeceb', borderColor: '#d9362f', padding: '8px 14px' }}><div className="mut" style={{ color: '#8a1f1a' }}>Qarz</div><b style={{ fontSize: 20, color: '#d9362f' }}>{som(Number(L.course_price) - total)}</b></div>}
      </div>
      {msg && <p className="pill ok" style={{ display: 'block', padding: 10, borderRadius: 10, marginBottom: 10 }}>{msg}</p>}
      {err && <p className="err">{err}</p>}

      <div style={{ display: 'flex', gap: 2, marginBottom: 14, overflowX: 'auto' }}>
        {STAGES.map((s, i) => { const cur = STAGES.findIndex(x => x.id === L.stage); const done = L.stage !== 'lost' && s.id !== 'lost' && i <= cur;
          return <button key={s.id} className="stg" onClick={() => setStage(s.id)} title={s.name}
            style={{ flex: '1 0 auto', border: 0, minHeight: 36, marginBottom: 0, background: L.stage === s.id || done ? s.color : '#dfe5ea', color: L.stage === s.id || done ? '#fff' : '#6a737f', fontWeight: L.stage === s.id ? 700 : 600 }}>{s.name}</button>; })}
      </div>
      {lostAsk && <div className="card" style={{ marginBottom: 12 }}>
        <label>Rad etish sababi</label>
        <select value={lostReason} onChange={e => setLostReason(e.target.value)}>
          <option value="">Tanlang</option>{['Qimmat', 'Boshqa avtomaktabga ketdi', 'Javob bermayapti', 'Keyinroq', "Raqam noto'g'ri", 'Boshqa'].map(r => <option key={r}>{r}</option>)}
        </select>
        <div className="row" style={{ marginTop: 8 }}><button className="danger" onClick={() => { patch({ stage: 'lost', lost_reason: lostReason }); setLostAsk(false); }}>Rad etdi deb belgilash</button><button onClick={() => setLostAsk(false)}>Bekor</button></div>
      </div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,340px),1fr))', gap: 12 }}>
        <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <Touch id={id} onDone={(m: string) => { flash(m); load(); }} />
          <StudyCard lead={L} paid={total} isAdmin={me?.role === 'admin'} onChange={load} />
          <form className="card" onSubmit={savePay} style={{ borderColor: '#12a150', borderWidth: 2 }}>
            <h2>💰 To'lov qo'shish</h2>
            {L.has_bot
              ? <p className="pill ok" style={{ display: 'block', padding: 8, whiteSpace: 'normal', marginTop: 0 }}>✓ Meta Purchase bot orqali ketadi (Telegramdagi "To'lov tushdi" tugmasi bilan bir xil). Telegramda tugmani qayta bosmang.</p>
              : <div style={{ background: 'var(--warnS)', padding: 10, borderRadius: 2, marginBottom: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--warn)' }}>Meta'ga ketishi uchun Telegramdagi "💰 To'lov tushdi" tugmasi havolasini shu yerga qo'ying</div>
                <div className="row" style={{ marginTop: 6 }}>
                  <input placeholder="https://bekzod-prava.vercel.app/purchase/..." value={botLink} onChange={e => setBotLink(e.target.value)} style={{ flex: 1, width: 'auto' }} />
                  <button type="button" className="sm blue" disabled={!botLink.trim()} onClick={async () => { await patch({ bot_link: botLink.trim() }, 'Havola ulandi'); setBotLink(''); }}>Ulash</button>
                </div>
              </div>}
            {L.course_price != null && Number(L.course_price) - total > 0 && <button type="button" className="sm" onClick={() => setPay({ ...pay, amount: String(Number(L.course_price) - total).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') })}>Qarzni to'liq yopish: {som(Number(L.course_price) - total)}</button>}
            <div className="grid2">
              <div><label>Summa (so'm)</label><input inputMode="numeric" placeholder="1 500 000" value={pay.amount}
                onChange={e => { const n = Number(e.target.value.replace(/\D/g, '')); setPay({ ...pay, amount: n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : '' }); }} /></div>
              <div><label>Sana</label><input type="date" max={todayTZ()} value={pay.paid_at} onChange={e => setPay({ ...pay, paid_at: e.target.value })} /></div>
            </div>
            <label>To'lov turi</label>
            <select value={pay.method} onChange={e => setPay({ ...pay, method: e.target.value })}>{METHODS.map(m => <option key={m}>{m}</option>)}</select>
            {payAge > 7 && <p className="pill warn" style={{ display: 'block', marginTop: 8, padding: 8, borderRadius: 8, whiteSpace: 'normal' }}>To'lov 7 kundan eski: Meta API qabul qilmaydi, u Hisobot → Purchase CSV fayliga tushadi.</p>}
            <button className="ok" style={{ width: '100%', marginTop: 12 }} disabled={payBusy || !amt}>{payBusy ? 'Saqlanmoqda…' : amt ? `To'lov tushdi: ${som(amt)}` : "To'lov tushdi"}</button>
          </form>

          {d.payments.length > 0 && <div className="card">
            <h2>To'lovlar</h2>
            {d.payments.map((p: any) => {
              const m = META[p.meta_status] || ['', p.meta_status];
              return <div key={p.id} style={{ borderBottom: '1px solid var(--line)', padding: '8px 0' }}>
                <div className="row"><b style={{ marginRight: 'auto' }}>{som(p.amount)}</b><span className={'pill ' + m[0]}>{m[1]}</span></div>
                <div className="mut">{fmtDate(p.paid_at)} · {p.method}{p.user ? ' · ' + p.user : ''}</div>
                {p.meta_error && p.meta_status !== 'sent' && <div className="mut" style={{ color: 'var(--bad)' }}>{p.meta_error}</div>}
                <div className="row" style={{ marginTop: 4 }}>
                  {['error', 'skipped'].includes(p.meta_status) && <button className="sm" onClick={() => resend(p.id)}>Meta'ga qayta yuborish</button>}
                  {me?.role === 'admin' && <DelBtn onYes={() => delPay(p.id)} />}
                </div>
              </div>;
            })}
          </div>}

          <div className="card">
            <h2>Keyingi qadam</h2>
            <label>Qachon qo'ng'iroq / uchrashuv</label>
            <div className="row">
              <input type="datetime-local" value={toLocalInput(L.next_action_at)} onChange={e => patch({ next_action_at: e.target.value ? new Date(e.target.value).toISOString() : null })} style={{ flex: 1, width: 'auto' }} />
              {L.next_action_at && <button className="sm" onClick={() => patch({ next_action_at: null })}>Tozalash</button>}
            </div>
            <label>Mas'ul xodim</label>
            <select value={L.assignee_id || ''} onChange={e => patch({ assignee_id: Number(e.target.value) || null })}>
              <option value="">—</option>{users.filter(u => u.active || u.id === L.assignee_id).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <div className="card">
            <div style={{ background: '#f5f7f8', borderRadius: 4, padding: 10, marginBottom: 12 }}>
              <div className="row" style={{ marginBottom: 6 }}><b style={{ marginRight: 'auto' }}>📣 Qayerdan keldi</b><SourceBadge l={L} /></div>
              <table><tbody>
                {[['Kanal', L.utm_source || L.source], ['Kampaniya', L.utm_campaign], ['Reklama', L.utm_content], ['Kreativ / auditoriya', L.utm_term], ['Kelgan vaqti', fmtDateTime(L.created_at)]]
                  .filter(r => r[1]).map(r => <tr key={r[0]}><th style={{ width: '40%', background: 'none' }}>{r[0]}</th><td>{r[1]}</td></tr>)}
              </tbody></table>
            </div>
            <div className="row"><h2 style={{ marginRight: 'auto' }}>Ma'lumotlar</h2>{!edit && <button className="sm" onClick={() => setEdit(true)}>Tahrirlash</button>}</div>
            {edit ? <>
              <div className="grid2">
                <div><label>Ism</label><input value={f.first_name} onChange={setFld('first_name')} /></div>
                <div><label>Familiya</label><input value={f.last_name} onChange={setFld('last_name')} /></div>
                <div><label>Telefon</label><input value={f.phone} onChange={setFld('phone')} /></div>
                <div><label>Shahar</label><input value={f.city} onChange={setFld('city')} /></div>
                <div><label>Guvohnoma</label><input value={f.license} onChange={setFld('license')} /></div>
                <div><label>Toifa</label><select value={f.category} onChange={setFld('category')}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
              </div>
              <label>Izoh</label><textarea value={f.note} onChange={setFld('note')} />
              <div className="row" style={{ marginTop: 10 }}><button className="pri" onClick={saveInfo}>Saqlash</button><button onClick={() => { setF(L); setEdit(false); }}>Bekor</button></div>
            </> : <table><tbody>
              {[['Toifa', L.category], ['Guvohnoma', L.license], ['Rad sababi', L.stage === 'lost' ? L.lost_reason : ''], ['Izoh', L.note]]
                .filter(r => r[1]).map(r => <tr key={r[0]}><th style={{ width: '40%' }}>{r[0]}</th><td style={{ whiteSpace: 'pre-wrap' }}>{r[1]}</td></tr>)}
              <tr><th>Meta moslik</th><td>{L.fbc || L.fbp ? <span className="pill ok">fbc/fbp bor</span> : <span className="pill">faqat telefon</span>}</td></tr>
            </tbody></table>}
          </div>

          <div className="card">
            <h2>Tarix va izohlar</h2>
            <form onSubmit={addComment} className="row" style={{ marginBottom: 10 }}>
              <input placeholder="Izoh yozing: qo'ng'iroq natijasi, kelishuv…" value={comment} onChange={e => setComment(e.target.value)} style={{ flex: 1, width: 'auto' }} />
              <button className="pri" disabled={!comment.trim()}>Qo'shish</button>
            </form>
            {d.events.map((e: any) => <div key={e.id} style={{ borderLeft: `3px solid ${e.kind === 'comment' || e.kind === 'touch' ? '#2fc6f6' : e.kind === 'payment' ? '#12a150' : '#c3ccd8'}`, padding: '4px 0 4px 10px', marginBottom: 8 }}>
              <div style={{ whiteSpace: 'pre-wrap' }}>{e.text}</div>
              <div className="mut">{e.user || 'Tizim'} · {fmtDateTime(e.created_at)}</div>
            </div>)}
          </div>
          {me?.role === 'admin' && <div className="row"><DelBtn label="Lead'ni o'chirish" onYes={async () => { await api('/api/leads/' + id, { method: 'DELETE' }); location.href = '/'; }} /></div>}
        </div>
      </div>
    </div>
  );
}

function DelBtn({ onYes, label = "O'chirish" }: { onYes: () => void; label?: string }) {
  const [arm, setArm] = useState(false);
  return <button className="sm danger" onClick={() => { if (arm) onYes(); else { setArm(true); setTimeout(() => setArm(false), 4000); } }}>{arm ? 'Rostdan? Yana bosing' : label}</button>;
}
