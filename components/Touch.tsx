'use client';
import { useState } from 'react';
import { api } from './api';

// Qayta aloqa: bitta bosishda natija + keyingi qo'ng'iroq vaqti
const at = (h: number) => new Date(Date.now() + h * 36e5);
const tomorrowAt = (days: number, hour: number) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d; };
const RESULTS: { t: string; next: () => Date | null; stage?: string; cls?: string }[] = [
  { t: "Ko'tarmadi", next: () => at(2) },
  { t: "O'chiq / band", next: () => at(3) },
  { t: 'Qiziqdi, keyin gaplashamiz', next: () => tomorrowAt(1, 11) },
  { t: "O'ylab ko'radi", next: () => tomorrowAt(2, 11), stage: 'thinking' },
  { t: 'Ofisga keladi', next: () => tomorrowAt(1, 10), stage: 'thinking', cls: 'ok' },
  { t: 'Rad etdi', next: () => null, stage: 'lost', cls: 'danger' },
];
const toLocal = (d: Date | null) => { if (!d) return ''; const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

export default function Touch({ id, onDone, bare }: { id: string | number; onDone: (msg: string) => void; bare?: boolean }) {
  const [pick, setPick] = useState<number | null>(null), [when, setWhen] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const choose = (i: number) => { setPick(i); setWhen(toLocal(RESULTS[i].next())); setErr(''); };
  const save = async () => {
    if (pick == null && !note.trim()) return;
    setBusy(true); setErr('');
    try {
      const r = pick != null ? RESULTS[pick] : null;
      await api(`/api/leads/${id}/touch`, { body: { result: r?.t || '', note, next_action_at: when ? new Date(when).toISOString() : null, stage: r?.stage } });
      setPick(null); setNote(''); setWhen(''); onDone('Qayta aloqa saqlandi');
    } catch (x: any) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <div className={bare ? '' : 'card'} style={bare ? {} : { borderTop: '3px solid #2fc6f6' }}>
      {!bare && <h2>📞 Qayta aloqa natijasi</h2>}
      <div className="row touch" style={{ gap: 6 }}>
        {RESULTS.map((r, i) => <button key={r.t} type="button" className={'sm ' + (r.cls || '')} onClick={() => choose(i)}
          style={pick === i ? { background: '#2fc6f6', borderColor: '#2fc6f6', color: '#fff' } : {}}>{r.t}</button>)}
      </div>
      {(pick != null || note) && <>
        <div className="grid2">
          <div><label>Keyingi aloqa vaqti</label><input type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} /></div>
          <div><label>Izoh (ixtiyoriy)</label><input value={note} onChange={e => setNote(e.target.value)} placeholder="Nima deb kelishildi" /></div>
        </div>
        {pick != null && RESULTS[pick].stage === 'lost' && <p className="mut" style={{ color: 'var(--bad)' }}>Lead "Rad etdi" bosqichiga o'tadi.</p>}
        <button className="pri" style={{ width: '100%', marginTop: 10 }} disabled={busy} onClick={save}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
      </>}
      {pick == null && !note && <div className="row" style={{ marginTop: 8 }}><input placeholder="yoki shunchaki izoh yozing…" value={note} onChange={e => setNote(e.target.value)} style={{ flex: 1, width: 'auto' }} /></div>}
      {err && <p className="err">{err}</p>}
    </div>
  );
}
