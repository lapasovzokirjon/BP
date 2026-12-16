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
const EV: Record<string, [string, string]> = {
  comment: ['💬', '#2fc6f6'], touch: ['📞', '#2fc6f6'], payment: ['💰', '#1fb954'], stage: ['➜', '#7c4dff'],
  course: ['🎓', '#0b7285'], assign: ['👤', '#868e96'], system: ['⚙', '#adb5bd'],
};
const fmt = (n: any) => { const v = Number(String(n ?? '').replace(/\D/g, '')); return v ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : ''; };

export default function LeadPage({ params }: { params: { id: string } }) {
  const id = params.id;
  const [d, setD] = useState<any>(null), [users, setUsers] = useState<any[]>([]), [me, setMe] = useState<any>(null);
  const [err, setErr] = useState(''), [msg, setMsg] = useState('');
  const [f, setF] = useState<any>({}), [edit, setEdit] = useState(false);
  const [tab, setTab] = useState<'main' | 'study' | 'hist'>('main'), [ctab, setCtab] = useState<'note' | 'touch' | 'pay'>('touch');
  const [pay, setPay] = useState({ amount: '', paid_at: todayTZ(), method: 'Naqd' }), [payBusy, setPayBusy] = useState(false);
  const [botLink, setBotLink] = useState(''), [comment, setComment] = useState(''), [lostAsk, setLostAsk] = useState(false), [lostReason, setLostReason] = useState('');

  const load = async () => {
    try { const j = await api('/api/leads/' + id); setD(j); setF(j.lead); setErr(''); } catch (x: any) { setErr(x.message); }
  };
  useEffect(() => { load(); api('/api/me').then(j => { setUsers(j.users); setMe(j.me); }).catch(() => {}); }, [id]);
  const flash = (t: string) => { setMsg(t); setTimeout(() => setMsg(''), 3500); };
  const patch = async (b: any, note?: string) => {
    try { await api('/api/leads/' + id, { method: 'PATCH', body: b }); if (note) flash(note); await load(); } catch (x: any) { setErr(x.message); }
  };

  if (!d) return <div className="wrap">{err ? <p className="err">{err}</p> : <p className="mut">Yuklanmoqda…</p>}</div>;
  const L = d.lead;
  const total = d.payments.reduce((a: number, p: any) => a + p.amount, 0);
  const price = L.course_price != null ? Number(L.course_price) : null;
  const debt = price != null ? price - total : 0;
  const setFld = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const curIdx = STAGES.findIndex(x => x.id === L.stage);
  const late = L.next_action_at && new Date(L.next_action_at) < new Date();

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
  const resend = async (pid: number) => { try { const r = await api(`/api/payments/${pid}`, { method: 'POST' }); flash(r.status === 'sent' ? "Meta'ga yuborildi" : r.error); await load(); } catch (x: any) { setErr(x.message); } };
  const delPay = async (pid: number) => { try { await api(`/api/payments/${pid}`, { method: 'DELETE' }); await load(); } catch (x: any) { setErr(x.message); } };
  const addComment = async (e: React.FormEvent) => {
    e.preventDefault(); if (!comment.trim()) return;
    try { await api(`/api/leads/${id}/comments`, { body: { text: comment } }); setComment(''); await load(); } catch (x: any) { setErr(x.message); }
  };
  const doneTask = async () => { try { await api(`/api/leads/${id}/touch`, { body: { result: 'Ish bajarildi', next_action_at: null } }); flash('Bajarildi'); await load(); } catch (x: any) { setErr(x.message); } };
  const saveInfo = async () => { await patch({ first_name: f.first_name, last_name: f.last_name, phone: f.phone, city: f.city, license: f.license, category: f.category, note: f.note }, 'Saqlandi'); setEdit(false); };
  const setStage = (s: string) => { if (s === 'lost') { setLostAsk(true); return; } patch({ stage: s }); };
  const amt = Number(pay.amount.replace(/\D/g, '')) || 0;

  const Field = ({ k, v }: { k: string; v: any }) => v ? <div className="dfield"><div className="dk">{k}</div><div className="dv">{v}</div></div> : null;

  const payForm = (
    <form onSubmit={savePay}>
      {L.has_bot
        ? <p className="pill ok" style={{ display: 'block', padding: 8, whiteSpace: 'normal', marginTop: 0 }}>✓ Meta Purchase bot orqali ketadi. Telegramda tugmani qayta bosmang.</p>
        : <div style={{ background: 'var(--warnS)', padding: 10, borderRadius: 6, marginBottom: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--warn)' }}>Meta'ga ketishi uchun Telegramdagi "💰 To'lov tushdi" havolasini qo'ying</div>
          <div className="row" style={{ marginTop: 6 }}>
            <input placeholder="https://bekzod-prava.vercel.app/purchase/..." value={botLink} onChange={e => setBotLink(e.target.value)} style={{ flex: 1, width: 'auto' }} />
            <button type="button" className="sm blue" disabled={!botLink.trim()} onClick={async () => { await patch({ bot_link: botLink.trim() }, 'Havola ulandi'); setBotLink(''); }}>Ulash</button>
          </div>
        </div>}
      {debt > 0 && <button type="button" className="sm" onClick={() => setPay({ ...pay, amount: fmt(debt) })}>Qarzni to'liq yopish: {som(debt)}</button>}
      <div className="grid3">
        <div><label>Summa (so'm)</label><input inputMode="numeric" placeholder="1 500 000" value={pay.amount} onChange={e => setPay({ ...pay, amount: fmt(e.target.value) })} /></div>
        <div><label>Sana</label><input type="date" max={todayTZ()} value={pay.paid_at} onChange={e => setPay({ ...pay, paid_at: e.target.value })} /></div>
        <div><label>To'lov turi</label><select value={pay.method} onChange={e => setPay({ ...pay, method: e.target.value })}>{METHODS.map(m => <option key={m}>{m}</option>)}</select></div>
      </div>
      {daysAgo(pay.paid_at) > 7 && <p className="pill warn" style={{ display: 'block', marginTop: 8, padding: 8, whiteSpace: 'normal' }}>To'lov 7 kundan eski: Hisobot → Purchase CSV orqali yuklanadi.</p>}
      <button className="pri" style={{ marginTop: 12 }} disabled={payBusy || !amt}>{payBusy ? 'Saqlanmoqda…' : amt ? `To'lov tushdi: ${som(amt)}` : "To'lov tushdi"}</button>
    </form>
  );

  const history = (all: boolean) => (
    <div className="tl">
      {(all ? d.events : d.events.slice(0, 30)).map((e: any) => { const [ic, c] = EV[e.kind] || EV.system;
        return <div key={e.id} className="tli"><span className="tlic" style={{ background: c }}>{ic}</span>
          <div className="tlb"><div className="tlh"><b>{({ comment: 'Izoh', touch: 'Qayta aloqa', payment: "To'lov", stage: 'Bosqich', course: "O'qish", assign: "Mas'ul", system: 'Tizim' } as any)[e.kind] || 'Voqea'}</b><span>{fmtDateTime(e.created_at)}</span></div>
            <div style={{ whiteSpace: 'pre-wrap' }}>{e.text}</div><div className="mut" style={{ fontSize: 12, marginTop: 2 }}>{e.user || 'Tizim'}</div></div></div>; })}
      {d.events.length === 0 && <p className="mut">Hali voqealar yo'q</p>}
    </div>
  );

  return (
    <div className="slide">
      <div className="shead">
        <div className="row" style={{ gap: 10, flex: '1 1 auto' }}>
          <Link href="/" className="sback" aria-label="Voronkaga qaytish">✕</Link>
          <h1 className="sname">{L.first_name} {L.last_name}</h1>
          <button className="ibtn" title="Tahrirlash" onClick={() => { setTab('main'); setEdit(true); }}>✎</button>
          <span className="mut">Sotuv voronkasi · #{L.id}</span>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <a className="ibtn" href={'tel:+' + L.phone} title="Qo'ng'iroq">📞</a>
          <a className="ibtn" href={`https://t.me/+${L.phone}`} target="_blank" rel="noopener" title="Telegram">✈</a>
          <button className="blue" onClick={() => { setTab('main'); setCtab('pay'); }}>💰 To'lov</button>
        </div>
      </div>

      <div className="sbar">
        {STAGES.map((s, i) => { const on = L.stage === s.id || (L.stage !== 'lost' && s.id !== 'lost' && i <= curIdx);
          return <button key={s.id} onClick={() => setStage(s.id)} title={s.name}
            style={{ background: on ? s.color : '#eef2f4', color: on ? '#fff' : '#525c69', borderBottomColor: s.color, fontWeight: L.stage === s.id ? 700 : 500 }}>{s.name}</button>; })}
      </div>
      {lostAsk && <div className="dsec" style={{ marginBottom: 12 }}>
        <label>Rad etish sababi</label>
        <select value={lostReason} onChange={e => setLostReason(e.target.value)}>
          <option value="">Tanlang</option>{['Qimmat', 'Boshqa avtomaktabga ketdi', 'Javob bermayapti', 'Keyinroq', "Raqam noto'g'ri", 'Boshqa'].map(r => <option key={r}>{r}</option>)}
        </select>
        <div className="row" style={{ marginTop: 8 }}><button className="danger" onClick={() => { patch({ stage: 'lost', lost_reason: lostReason }); setLostAsk(false); }}>Rad etdi deb belgilash</button><button onClick={() => setLostAsk(false)}>Bekor</button></div>
      </div>}

      <div className="stabs">
        {([['main', 'Umumiy'], ['study', "O'qish va to'lovlar"], ['hist', 'Tarix']] as const).map(([k, t]) =>
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}{k === 'study' && debt > 0 ? <span className="badge" style={{ marginLeft: 6 }}>qarz</span> : null}</button>)}
      </div>
      {msg && <p className="pill ok" style={{ display: 'block', padding: 10, marginBottom: 10 }}>{msg}</p>}
      {err && <p className="err" style={{ color: 'var(--bad)' }}>{err}</p>}

      {tab === 'main' && <div className="sgrid">
        <div className="scol">
          <div className="dsec">
            <div className="dsh"><b>ASOSIY</b>{!edit && <button className="lnk" onClick={() => setEdit(true)}>o'zgartirish</button>}</div>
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
            </> : <>
              <Field k="Telefon" v={<a href={'tel:+' + L.phone}>{showPhone(L.phone)}</a>} />
              <Field k="Shahar / tuman" v={L.city} />
              <Field k="Toifa" v={L.category} />
              <Field k="Guvohnoma" v={L.license} />
              <Field k="Yaratilgan" v={fmtDateTime(L.created_at)} />
              <Field k="Rad sababi" v={L.stage === 'lost' ? L.lost_reason : ''} />
              <Field k="Izoh" v={L.note} />
            </>}
            <div className="dfield"><div className="dk">Mas'ul</div>
              <div className="resp"><span className="av">{(users.find(u => u.id === L.assignee_id)?.name || '?').slice(0, 2).toUpperCase()}</span>
                <select value={L.assignee_id || ''} onChange={e => patch({ assignee_id: Number(e.target.value) || null })} style={{ border: 0, background: 'none', color: 'var(--acc)', fontSize: 16, padding: 0, minHeight: 32 }}>
                  <option value="">Biriktirilmagan</option>{users.filter(u => u.active || u.id === L.assignee_id).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select></div></div>
          </div>

          <div className="dsec">
            <div className="dsh"><b>PUL</b><button className="lnk" onClick={() => setTab('study')}>batafsil</button></div>
            <div className="grid3" style={{ gap: 8 }}>
              <div><div className="dk">Kurs narxi</div><div className="dv">{price != null ? som(price) : '—'}</div></div>
              <div><div className="dk">To'langan</div><div className="dv" style={{ color: '#1fb954' }}>{som(total)}</div></div>
              <div><div className="dk">Qarz</div><div className="dv" style={{ color: debt > 0 ? 'var(--bad)' : '#1fb954', fontWeight: 700 }}>{price == null ? '—' : debt > 0 ? som(debt) : "yo'q ✓"}</div></div>
            </div>
            {L.course && <div className="mut" style={{ marginTop: 6 }}>🎓 {L.course}{L.study_start ? ` · ${fmtDate(L.study_start)} – ${fmtDate(L.study_end)}` : ''}</div>}
          </div>

          <div className="dsec">
            <div className="dsh"><b>QAYERDAN KELDI</b><SourceBadge l={L} /></div>
            <Field k="Kanal" v={L.utm_source || L.source} />
            <Field k="Kampaniya" v={L.utm_campaign} />
            <Field k="Reklama" v={L.utm_content} />
            <Field k="Kreativ / auditoriya" v={L.utm_term} />
            {!L.utm_source && !L.utm_campaign && <div className="dv mut">UTM-belgilar yo'q</div>}
            <Field k="Meta moslik" v={L.fbc || L.fbp ? 'fbc/fbp bor' : 'faqat telefon'} />
          </div>
          {me?.role === 'admin' && <div className="row"><DelBtn label="Lead'ni o'chirish" onYes={async () => { await api('/api/leads/' + id, { method: 'DELETE' }); location.href = '/'; }} /></div>}
        </div>

        <div className="scol">
          <div className="tl">
            <div className="tli"><span className="tlic" style={{ background: '#2fc6f6' }}>✎</span>
              <div className="tlb composer">
                <div className="ctabs">
                  {([['touch', 'Qayta aloqa'], ['note', 'Izoh'], ['pay', "To'lov"]] as const).map(([k, t]) => <button key={k} className={ctab === k ? 'on' : ''} onClick={() => setCtab(k)}>{t}</button>)}
                </div>
                {ctab === 'touch' && <Touch bare id={id} onDone={(m: string) => { flash(m); load(); }} />}
                {ctab === 'note' && <form onSubmit={addComment}>
                  <textarea placeholder="Izoh yozing: qo'ng'iroq natijasi, kelishuv…" value={comment} onChange={e => setComment(e.target.value)} style={{ minHeight: 90 }} />
                  <div className="row" style={{ marginTop: 8 }}><button className="pri" disabled={!comment.trim()}>Yuborish</button><button type="button" onClick={() => setComment('')}>Bekor qilish</button></div>
                </form>}
                {ctab === 'pay' && payForm}
              </div></div>
          </div>
          <div style={{ textAlign: 'center', margin: '4px 0 10px' }}><span className="todo">Nima qilish kerak</span></div>
          <div className="tl">
            {L.next_action_at ? <div className="tli"><span className="tlic" style={{ background: late ? '#ff5752' : '#f5a623' }}>⏰</span>
              <div className="tlb task">
                <div className="row" style={{ gap: 10 }}>
                  <input type="checkbox" onChange={doneTask} title="Bajarildi" style={{ width: 20, minHeight: 20 }} />
                  <b>Mijoz bilan bog'lanish</b>
                  <span className={late ? '' : 'mut'} style={late ? { color: 'var(--bad)', fontWeight: 700 } : {}}>{late ? 'Kechikdi · ' : 'Muddat: '}{fmtDateTime(L.next_action_at)}</span>
                </div>
                {d.events.find((e: any) => e.kind === 'touch') && <div className="mut" style={{ marginTop: 6 }}>{d.events.find((e: any) => e.kind === 'touch').text}</div>}
              </div></div>
              : <div className="tli"><span className="tlic" style={{ background: '#adb5bd' }}>✓</span><div className="tlb"><span className="mut">Rejalashtirilgan ish yo'q. "Qayta aloqa" orqali keyingi qo'ng'iroqni belgilang.</span></div></div>}
          </div>
          <div style={{ textAlign: 'center', margin: '4px 0 10px' }}><span className="todo" style={{ background: '#a8b3bd' }}>Tarix</span></div>
          {history(false)}
        </div>
      </div>}

      {tab === 'study' && <div className="sgrid">
        <div className="scol"><StudyCard lead={L} paid={total} isAdmin={me?.role === 'admin'} onChange={load} /></div>
        <div className="scol">
          <div className="dsec"><div className="dsh"><b>TO'LOV QO'SHISH</b></div>{payForm}</div>
          <div className="dsec">
            <div className="dsh"><b>TO'LOVLAR</b><span className="mut">{som(total)}</span></div>
            {d.payments.length === 0 && <p className="mut">Hali to'lov yo'q</p>}
            {d.payments.map((p: any) => { const m = META[p.meta_status] || ['', p.meta_status];
              return <div key={p.id} style={{ borderBottom: '1px solid var(--line)', padding: '8px 0' }}>
                <div className="row"><b style={{ marginRight: 'auto' }}>{som(p.amount)}</b><span className={'pill ' + m[0]}>{m[1]}</span></div>
                <div className="mut">{fmtDate(p.paid_at)} · {p.method}{p.user ? ' · ' + p.user : ''}</div>
                {p.meta_error && p.meta_status !== 'sent' && <div className="mut" style={{ color: 'var(--bad)' }}>{p.meta_error}</div>}
                <div className="row" style={{ marginTop: 4 }}>
                  {['error', 'skipped'].includes(p.meta_status) && <button className="sm" onClick={() => resend(p.id)}>Meta'ga qayta yuborish</button>}
                  {me?.role === 'admin' && <DelBtn onYes={() => delPay(p.id)} />}
                </div>
              </div>; })}
          </div>
        </div>
      </div>}

      {tab === 'hist' && <div style={{ maxWidth: 820 }}>{history(true)}</div>}
    </div>
  );
}

function DelBtn({ onYes, label = "O'chirish" }: { onYes: () => void; label?: string }) {
  const [arm, setArm] = useState(false);
  return <button className="sm danger" onClick={() => { if (arm) onYes(); else { setArm(true); setTimeout(() => setArm(false), 4000); } }}>{arm ? 'Rostdan? Yana bosing' : label}</button>;
}
