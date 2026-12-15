'use client';
import { useEffect, useState } from 'react';
import { api } from '@/components/api';
import CoursesEditor from '@/components/CoursesEditor';

export default function Settings() {
  const [s, setS] = useState<any>(null), [f, setF] = useState<any>({}), [err, setErr] = useState(''), [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(''), [regen, setRegen] = useState(false);
  const load = async () => { try { const j = await api('/api/settings'); setS(j); setF({ meta_pixel_id: j.meta_pixel_id, meta_event_source_url: j.meta_event_source_url, meta_action_source: j.meta_action_source || 'website', telegram_chat_id: j.telegram_chat_id, app_url: j.app_url }); } catch (x: any) { setErr(x.message); } };
  useEffect(() => { load(); }, []);
  const save = async (b: any) => { try { await api('/api/settings', { body: b }); setMsg('Saqlandi ✓'); setErr(''); setTimeout(() => setMsg(''), 3000); load(); } catch (x: any) { setErr(x.message); } };
  const copy = async (t: string, k: string) => { try { await navigator.clipboard.writeText(t); setCopied(k); setTimeout(() => setCopied(''), 2000); } catch { } };
  if (!s) return <div className="wrap">{err ? <p className="err">{err}</p> : <p className="mut">Yuklanmoqda…</p>}</div>;
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const base = s.app_url || s.origin;
  const Secret = ({ k, label, ph }: { k: string; label: string; ph: string }) => {
    const [v, setV] = useState('');
    return <div><label>{label} {s[k + '_set'] ? <span className="pill ok">kiritilgan</span> : <span className="pill">yo'q</span>}{s.env[k] && <span className="pill warn">Vercel'dan</span>}</label>
      <div className="row"><input type="password" autoComplete="off" placeholder={s[k + '_set'] ? 'Almashtirish uchun yangisini kiriting' : ph} value={v} onChange={e => setV(e.target.value)} style={{ flex: 1, width: 'auto' }} />
        <button className="sm" disabled={!v} onClick={() => { save({ [k]: v }); setV(''); }}>Saqlash</button>
        {s[k + '_set'] && !s.env[k] && <button className="sm danger" onClick={() => save({ [k]: '' })}>O'chirish</button>}</div></div>;
  };
  return (
    <div className="wrap" style={{ maxWidth: 860 }}>
      <h1>Sozlamalar</h1>
      {msg && <p className="pill ok" style={{ display: 'block', padding: 10, borderRadius: 10 }}>{msg}</p>}
      {err && <p className="err">{err}</p>}

      <CoursesEditor />

      <div className="card" style={{ marginBottom: 12 }}>
        <h2>Meta (Purchase)</h2>
        <p className="mut" style={{ marginTop: 0 }}>Botingizda ishlatilayotgan Pixel ID va Conversions API token. To'lov kiritilganda Purchase shu pixelga ketadi.</p>
        <label>Pixel (Dataset) ID</label>
        <div className="row"><input value={f.meta_pixel_id || ''} onChange={set('meta_pixel_id')} inputMode="numeric" style={{ flex: 1, width: 'auto' }} /><button className="sm" onClick={() => save({ meta_pixel_id: f.meta_pixel_id || '' })}>Saqlash</button></div>
        <Secret k="meta_access_token" label="Conversions API access token" ph="EAAB..." />
        <Secret k="meta_test_event_code" label="Test event code (faqat sinov paytida)" ph="TEST12345" />
        <label>Sayt manzili (event_source_url)</label>
        <div className="row"><input value={f.meta_event_source_url || ''} onChange={set('meta_event_source_url')} placeholder="https://bekzod-prava.vercel.app" style={{ flex: 1, width: 'auto' }} /><button className="sm" onClick={() => save({ meta_event_source_url: f.meta_event_source_url || '' })}>Saqlash</button></div>
      </div>

      <div className="card" style={{ marginBottom: 12 }}>
        <h2>Telegram bot ulanishi</h2>
        <p className="mut" style={{ marginTop: 0 }}>Bot har bir yangi lead'ni shu manzilga yuboradi (batafsil README'da).</p>
        <label>Manzil</label>
        <div className="row"><code style={{ flex: 1, background: '#f3f5f8', padding: 10, borderRadius: 8, overflowWrap: 'anywhere' }}>POST {base}/api/bot/lead</code><button className="sm" onClick={() => copy(base + '/api/bot/lead', 'u')}>{copied === 'u' ? '✓' : 'Nusxa'}</button></div>
        <label>Header: x-api-key</label>
        <div className="row"><code style={{ flex: 1, background: '#f3f5f8', padding: 10, borderRadius: 8, overflowWrap: 'anywhere' }}>{s.bot_api_key}</code><button className="sm" onClick={() => copy(s.bot_api_key, 'k')}>{copied === 'k' ? '✓' : 'Nusxa'}</button></div>
        {!s.env.bot_api_key && <div className="row" style={{ marginTop: 8 }}><button className="sm danger" onClick={() => { if (regen) { save({ regen_bot_key: true }); setRegen(false); } else { setRegen(true); setTimeout(() => setRegen(false), 4000); } }}>{regen ? 'Eski kalit ishlamay qoladi. Yana bosing' : 'Yangi kalit yaratish'}</button></div>}
        <h2 style={{ marginTop: 18 }}>To'lov xabari guruhga</h2>
        <Secret k="telegram_bot_token" label="Bot token" ph="123456:ABC..." />
        <label>Guruh chat ID</label>
        <div className="row"><input value={f.telegram_chat_id || ''} onChange={set('telegram_chat_id')} placeholder="-1001234567890" style={{ flex: 1, width: 'auto' }} /><button className="sm" onClick={() => save({ telegram_chat_id: f.telegram_chat_id || '' })}>Saqlash</button></div>
      </div>

      <div className="card">
        <h2>CRM manzili</h2>
        <p className="mut" style={{ marginTop: 0 }}>Bo'sh qolsa, hozirgi manzil ishlatiladi: {s.origin}</p>
        <div className="row"><input value={f.app_url || ''} onChange={set('app_url')} placeholder={s.origin} style={{ flex: 1, width: 'auto' }} /><button className="sm" onClick={() => save({ app_url: f.app_url || '' })}>Saqlash</button></div>
      </div>
    </div>
  );
}
