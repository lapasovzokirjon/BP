'use client';
import { useEffect, useState } from 'react';
import { api } from './api';
import { som, fmtDate, todayTZ, addPeriod, durationText, daysAgo } from '@/lib/util';

export default function StudyCard({ lead, paid, isAdmin, onChange }: { lead: any; paid: number; isAdmin: boolean; onChange: () => void }) {
  const [courses, setCourses] = useState<any[]>([]);
  const [f, setF] = useState<any>({}), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [force, setForce] = useState(false);
  useEffect(() => { api('/api/courses').then(j => setCourses(j.courses)).catch(() => {}); }, []);
  useEffect(() => {
    setF({ course_id: lead.course_id || '', course_price: lead.course_price != null ? fmt(lead.course_price) : '', study_start: lead.study_start || '', study_end: lead.study_end || '', exam_date: lead.exam_date || '' });
  }, [lead.course_id, lead.course_price, lead.study_start, lead.study_end, lead.exam_date]);

  const course = courses.find(c => c.id === Number(f.course_id));
  const price = lead.course_price != null ? Number(lead.course_price) : null;
  const debt = price != null ? price - paid : null;
  const pickCourse = (id: string) => {
    const c = courses.find(x => x.id === Number(id));
    const start = f.study_start || todayTZ();
    setF({ ...f, course_id: id, course_price: c ? fmt(c.price) : '', study_start: c ? start : f.study_start, study_end: c ? addPeriod(start, c.months, c.days) : f.study_end });
  };
  const setStart = (v: string) => setF({ ...f, study_start: v, study_end: course && v ? addPeriod(v, course.months, course.days) : f.study_end });
  const dirty = String(f.course_id || '') !== String(lead.course_id || '') || num(f.course_price) !== (lead.course_price != null ? Number(lead.course_price) : null)
    || (f.study_start || '') !== (lead.study_start || '') || (f.study_end || '') !== (lead.study_end || '') || (f.exam_date || '') !== (lead.exam_date || '');

  const save = async () => {
    setBusy(true); setErr('');
    try {
      await api('/api/leads/' + lead.id, { method: 'PATCH', body: { course_id: Number(f.course_id) || null, course_price: f.course_id ? num(f.course_price) : null, study_start: f.study_start || null, study_end: f.study_end || null, exam_date: f.exam_date || null } });
      onChange();
    } catch (x: any) { setErr(x.message); }
    setBusy(false);
  };
  const docs = async (give: boolean) => {
    setErr('');
    try { await api('/api/leads/' + lead.id, { method: 'PATCH', body: { docs_given: give, force: give && force } }); setForce(false); onChange(); } catch (x: any) { setErr(x.message); }
  };

  const left = lead.study_end ? -daysAgo(lead.study_end) : null;
  const examLeft = lead.exam_date ? -daysAgo(lead.exam_date) : null;

  return (
    <div className="card" style={{ borderColor: debt && debt > 0 ? '#d9362f' : 'var(--line)', borderWidth: debt && debt > 0 ? 2 : 1 }}>
      <h2>🎓 O'qish</h2>
      {lead.course_id && price != null && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8, marginBottom: 10 }}>
        <div><div className="mut">Kurs narxi</div><b>{som(price)}</b></div>
        <div><div className="mut">To'langan</div><b style={{ color: 'var(--ok)' }}>{som(paid)}</b></div>
        <div><div className="mut">{debt! > 0 ? 'Qarz' : debt! < 0 ? 'Ortiqcha' : 'Qarz'}</div><b style={{ color: debt! > 0 ? 'var(--bad)' : 'var(--ok)', fontSize: 18 }}>{debt! > 0 ? som(debt) : debt! < 0 ? som(-debt!) : "Yo'q ✓"}</b></div>
      </div>}
      {lead.course_id && <div className="row" style={{ gap: 6, marginBottom: 6 }}>
        {lead.study_start && <span className="pill">Boshlangan: {fmtDate(lead.study_start)}</span>}
        {lead.study_end && <span className={'pill ' + (left! < 0 ? 'ok' : left! <= 14 ? 'warn' : '')}>{left! < 0 ? `Tugagan: ${fmtDate(lead.study_end)}` : `Tugaydi: ${fmtDate(lead.study_end)} (${left} kun)`}</span>}
        {lead.exam_date && <span className={'pill ' + (examLeft! >= 0 && examLeft! <= 7 ? 'warn' : '')}>Imtihon: {fmtDate(lead.exam_date)}</span>}
        {lead.docs_given_at && <span className="pill ok">Hujjat berilgan: {fmtDate(lead.docs_given_at)}</span>}
      </div>}
      {lead.course_id && debt! > 0 && examLeft != null && examLeft >= 0 && examLeft <= 7 && <p className="pill bad" style={{ display: 'block', padding: 8, borderRadius: 8, whiteSpace: 'normal' }}>⚠️ {examLeft === 0 ? 'Bugun' : examLeft + ' kundan keyin'} imtihon, lekin {som(debt)} qarz bor.</p>}

      <label>Kurs</label>
      <select value={f.course_id || ''} onChange={e => pickCourse(e.target.value)}>
        <option value="">— tanlanmagan —</option>
        {courses.filter(c => c.active || c.id === lead.course_id).map(c => <option key={c.id} value={c.id}>{c.name} · {som(c.price)} · {durationText(c.months, c.days)}</option>)}
      </select>
      {f.course_id && <>
        <div className="grid2">
          <div><label>Kelishilgan narx</label><input inputMode="numeric" value={f.course_price} onChange={e => setF({ ...f, course_price: fmt(num(e.target.value)) })} /></div>
          <div><label>Imtihon sanasi</label><input type="date" value={f.exam_date || ''} onChange={e => setF({ ...f, exam_date: e.target.value })} /></div>
          <div><label>O'qish boshlanishi</label><input type="date" value={f.study_start || ''} onChange={e => setStart(e.target.value)} /></div>
          <div><label>O'qish tugashi {course && <span className="mut">({durationText(course.months, course.days)})</span>}</label><input type="date" value={f.study_end || ''} onChange={e => setF({ ...f, study_end: e.target.value })} /></div>
        </div>
      </>}
      {dirty && <button className="pri" style={{ width: '100%', marginTop: 10 }} disabled={busy} onClick={save}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>}
      {err && <p className="err">{err}</p>}

      {lead.course_id && !dirty && <div style={{ marginTop: 12, borderTop: '1px solid var(--line)', paddingTop: 10 }}>
        {lead.docs_given_at
          ? <div className="row"><span className="mut" style={{ marginRight: 'auto' }}>Hujjat {fmtDate(lead.docs_given_at)} da berilgan</span>{isAdmin && <button className="sm" onClick={() => docs(false)}>Bekor qilish</button>}</div>
          : debt! > 0
            ? <>
              <button style={{ width: '100%' }} disabled={!force} onClick={() => docs(true)}>🔒 Hujjat berish: avval {som(debt)} qarzni yoping</button>
              {isAdmin && <label style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--bad)' }}><input type="checkbox" checked={force} onChange={e => setForce(e.target.checked)} style={{ width: 18, minHeight: 18 }} /> Admin: qarz bilan berishga ruxsat beraman</label>}
            </>
            : <button className="ok" style={{ width: '100%' }} onClick={() => docs(true)}>📄 Hujjatni berish (qarz yo'q)</button>}
      </div>}
    </div>
  );
}
const num = (v: any) => { const n = Number(String(v ?? '').replace(/\D/g, '')); return String(v ?? '').trim() === '' ? null : n; };
const fmt = (n: any) => n == null || n === '' ? '' : String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
